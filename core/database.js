"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function getDatabaseSync() {
  const { DatabaseSync } = require("node:sqlite");
  return DatabaseSync;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function makeDbError(message, { status = 500, exitCode = 1, code = "DATABASE_ERROR", details } = {}) {
  const err = new Error(message);
  err.status = status;
  err.exitCode = exitCode;
  err.code = code;
  if (details !== undefined) err.details = details;
  return err;
}

function hashRowsDigest(recordsRows, specialsRows, versionsRows) {
  const hash = crypto.createHash("sha256");
  const feed = (tableName, rows) => {
    hash.update(`T:${tableName}\n`);
    const sorted = [...rows].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    for (const row of sorted) {
      const key = String(row.key ?? "");
      const payload = String(row.payload ?? "");
      hash.update(`K:${Buffer.byteLength(key, "utf8")}:${key}\n`);
      hash.update(`P:${Buffer.byteLength(payload, "utf8")}:${payload}\n`);
    }
  };
  feed("records", recordsRows);
  feed("specials", specialsRows);
  feed("versions", versionsRows);
  return `rev_${hash.digest("hex").slice(0, 24)}`;
}

const EMPTY_REVISION = hashRowsDigest([], [], []);

function readRawTable(db, table, keyField) {
  const tableExists = db
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(table);
  if (!tableExists) return [];
  return db
    .prepare(`SELECT ${keyField} AS key, payload FROM ${table} ORDER BY rowid ASC`)
    .all()
    .map((row) => ({ key: String(row.key), payload: String(row.payload) }));
}

function computeRevisionFromConnection(db) {
  const recRaw = readRawTable(db, "records", "id");
  const spRaw = readRawTable(db, "specials", "name");
  const verRaw = readRawTable(db, "versions", "id");
  return hashRowsDigest(recRaw, spRaw, verRaw);
}

function readSnapshotFromConnection(db, dbPath, attachmentsDir) {
  const recRaw = readRawTable(db, "records", "id");
  const spRaw = readRawTable(db, "specials", "name");
  const verRaw = readRawTable(db, "versions", "id");
  const parseRaw = (rows, table) =>
    rows.map((r) => {
      try {
        return JSON.parse(r.payload);
      } catch (err) {
        throw makeDbError(`数据库表 ${table} 中记录 ${r.key} JSON 损坏：${err.message}`, {
          status: 500,
          exitCode: 1,
          code: "DATA_READ_FAILED",
        });
      }
    });

  let initialized = false;
  const metaExists = db
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'app_meta'")
    .get();
  if (metaExists) {
    const row = db.prepare("SELECT value FROM app_meta WHERE key = ?").get("local_initialized");
    initialized = Boolean(row && row.value === "1");
  }

  return {
    records: parseRaw(recRaw, "records"),
    specials: parseRaw(spRaw, "specials"),
    versions: parseRaw(verRaw, "versions"),
    initialized,
    revision: hashRowsDigest(recRaw, spRaw, verRaw),
    dbPath,
    attachmentsDir,
  };
}

function fileFingerprint(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const stat = fs.statSync(filePath);
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return {
    size: stat.size,
    mtimeMs: stat.mtimeMs,
    sha256: hash.digest("hex"),
  };
}

function sameFingerprint(a, b) {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  return a.size === b.size && a.mtimeMs === b.mtimeMs && a.sha256 === b.sha256;
}

function withReadOnlyDbSnapshot(sourceDbPath, fn, options = {}) {
  const resolvedDbPath = path.resolve(sourceDbPath);
  const walPath = `${resolvedDbPath}-wal`;
  const journalPath = `${resolvedDbPath}-journal`;

  const checkHotJournal = () => {
    if (fs.existsSync(journalPath)) {
      const st = fs.statSync(journalPath);
      if (st.size > 0) {
        throw makeDbError("数据库存在未提交的热回滚日志（journal），快照读取已中止，请稍后重试。", {
          status: 503,
          exitCode: 1,
          code: "SNAPSHOT_BUSY",
        });
      }
    }
  };

  checkHotJournal();
  if (!fs.existsSync(resolvedDbPath)) {
    return null;
  }

  const beforeDb = fileFingerprint(resolvedDbPath);
  const beforeWal = fileFingerprint(walPath);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kd-ro-snap-"));
  const copyDbPath = path.join(tmpDir, "corestudio.db");
  const copyWalPath = `${copyDbPath}-wal`;

  try {
    fs.copyFileSync(resolvedDbPath, copyDbPath);
    if (beforeWal !== null) {
      fs.copyFileSync(walPath, copyWalPath);
    }

    if (typeof options.afterCopyHook === "function") {
      options.afterCopyHook();
    }

    checkHotJournal();
    const afterDb = fileFingerprint(resolvedDbPath);
    const afterWal = fileFingerprint(walPath);

    if (!sameFingerprint(beforeDb, afterDb) || !sameFingerprint(beforeWal, afterWal)) {
      throw makeDbError("只读快照复制期间源数据库发生变化，已拒绝使用不稳定快照，请重试。", {
        status: 503,
        exitCode: 1,
        code: "SNAPSHOT_BUSY",
      });
    }

    let db;
    try {
      const DatabaseSync = getDatabaseSync();
      db = new DatabaseSync(copyDbPath, { readOnly: true });
    } catch (err) {
      throw makeDbError(`无法读取数据库快照：${err.message}`, {
        status: 500,
        exitCode: 1,
        code: "DATA_READ_FAILED",
      });
    }
    try {
      return fn(db);
    } catch (err) {
      if (err && (err.code === "SNAPSHOT_BUSY" || err.code === "DATA_READ_FAILED")) throw err;
      throw makeDbError(`读取数据库快照失败：${err && err.message ? err.message : String(err)}`, {
        status: 500,
        exitCode: 1,
        code: "DATA_READ_FAILED",
      });
    } finally {
      db.close();
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function readCoreStudioSnapshot(appDataPath, options = {}) {
  const dataDir = path.join(appDataPath, "data");
  const attachmentsDir = path.join(appDataPath, "attachments");
  const dbPath = path.join(dataDir, "corestudio.db");

  if (!fs.existsSync(dbPath)) {
    return {
      records: [],
      specials: [],
      versions: [],
      initialized: false,
      dbExists: false,
      revision: EMPTY_REVISION,
      dbPath,
      attachmentsDir,
    };
  }

  const snap = withReadOnlyDbSnapshot(
    dbPath,
    (db) => {
      db.exec("BEGIN");
      try {
        const res = readSnapshotFromConnection(db, dbPath, attachmentsDir);
        db.exec("COMMIT");
        return res;
      } catch (err) {
        try {
          db.exec("ROLLBACK");
        } catch {
          // ignore rollback errors on read tx
        }
        throw err;
      }
    },
    options
  );

  return {
    ...snap,
    dbExists: true,
  };
}

function runInTransaction(db, action) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = action();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback error
    }
    throw error;
  }
}

function openCoreStudioDatabase(appDataPath) {
  const dataDir = path.join(appDataPath, "data");
  const attachmentsDir = path.join(appDataPath, "attachments");
  ensureDir(dataDir);
  ensureDir(attachmentsDir);

  const dbPath = path.join(dataDir, "corestudio.db");
  const DatabaseSync = getDatabaseSync();
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS specials (
      name TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS versions (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS payload_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_name TEXT NOT NULL,
      record_key TEXT NOT NULL,
      payload TEXT NOT NULL,
      saved_at TEXT NOT NULL
    );
  `);

  const computeCurrentRevision = () => {
    const recRaw = readRawTable(db, "records", "id");
    const spRaw = readRawTable(db, "specials", "name");
    const verRaw = readRawTable(db, "versions", "id");
    return hashRowsDigest(recRaw, spRaw, verRaw);
  };

  const replaceRows = (table, keyField, rows, deletedKeys) => {
    if (!Array.isArray(rows)) {
      throw makeDbError("保存数据不完整，已取消保存", { status: 400, exitCode: 2, code: "INVALID_PAYLOAD" });
    }
    const oldRows = new Map(
      db.prepare(`SELECT ${keyField} AS key, payload FROM ${table}`).all().map((row) => [String(row.key), row.payload])
    );
    // An empty snapshot alone must never erase a populated table.
    if (!rows.length && oldRows.size) {
      const removed = new Set(Array.isArray(deletedKeys) ? deletedKeys : []);
      if (![...oldRows.keys()].every((key) => removed.has(key))) {
        throw makeDbError("保存会意外清空已有数据，已拦截。请重新加载后再试。", {
          status: 409,
          exitCode: 1,
          code: "EMPTY_OVERWRITE_BLOCKED",
        });
      }
    }
    const historyInsert = db.prepare(
      "INSERT INTO payload_history (table_name, record_key, payload, saved_at) VALUES (?, ?, ?, ?)"
    );
    db.prepare(`DELETE FROM ${table}`).run();
    const insert = db.prepare(`INSERT INTO ${table} (${keyField}, payload, updated_at) VALUES (?, ?, ?)`);
    const seen = new Set();
    for (const row of rows) {
      const key = row?.[keyField];
      if ((typeof key !== "string" && typeof key !== "number") || !String(key).trim() || seen.has(String(key))) {
        throw makeDbError("记录标识缺失或重复，已取消保存", { status: 400, exitCode: 2, code: "INVALID_RECORD_KEY" });
      }
      const keyText = String(key);
      seen.add(keyText);
      const nextPayload = JSON.stringify(row);
      insert.run(keyText, nextPayload, row.updated_at || "");
      if (oldRows.get(keyText) === nextPayload) oldRows.delete(keyText);
    }
    // Keep previous values for both edits and intentional deletions.
    for (const [key, payload] of oldRows) {
      historyInsert.run(table, key, payload, new Date().toISOString());
    }
  };

  return {
    dbPath,
    attachmentsDir,
    loadAll() {
      db.exec("BEGIN");
      try {
        const snap = readSnapshotFromConnection(db, dbPath, attachmentsDir);
        db.exec("COMMIT");
        return snap;
      } catch (err) {
        try {
          db.exec("ROLLBACK");
        } catch {
          // ignore
        }
        throw err;
      }
    },
    saveAll(data, options = {}) {
      const requireBaseRevision = Boolean(options && options.requireBaseRevision);
      const hasBaseRevision = data && data.baseRevision !== undefined;
      const baseRevision = hasBaseRevision ? String(data.baseRevision ?? "").trim() : "";

      const revision = runInTransaction(db, () => {
        if (requireBaseRevision || hasBaseRevision) {
          if (!baseRevision) {
            throw makeDbError("缺少快照版本（baseRevision），请重新加载后再保存。", {
              status: 409,
              exitCode: 1,
              code: "REVISION_REQUIRED",
            });
          }
          const currentRevision = computeCurrentRevision();
          if (currentRevision !== baseRevision) {
            throw makeDbError("快照版本已过期，数据已被其他端或命令修改，请先复制未保存内容再重新加载。", {
              status: 409,
              exitCode: 1,
              code: "SNAPSHOT_CONFLICT",
              details: { expectedRevision: baseRevision, currentRevision },
            });
          }
        }
        if (options && typeof options.validate === "function") {
          options.validate();
        }
        replaceRows("records", "id", data?.records, data?.deletedKeys?.records);
        replaceRows("specials", "name", data?.specials, data?.deletedKeys?.specials);
        replaceRows("versions", "id", data?.versions, data?.deletedKeys?.versions);
        const setMeta = db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)");
        setMeta.run("local_initialized", "1");
        setMeta.run("last_saved_at", new Date().toISOString());
        return computeCurrentRevision();
      });
      return { ok: true, revision, dbPath, attachmentsDir };
    },
    close() {
      db.close();
    },
  };
}

module.exports = {
  openCoreStudioDatabase,
  readCoreStudioSnapshot,
  withReadOnlyDbSnapshot,
  computeRevisionFromConnection,
  hashRowsDigest,
  EMPTY_REVISION,
};
