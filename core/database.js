"use strict";

const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function runInTransaction(db, action) {
  db.exec("BEGIN IMMEDIATE");
  try {
    action();
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function openCoreStudioDatabase(appDataPath) {
  const dataDir = path.join(appDataPath, "data");
  const attachmentsDir = path.join(appDataPath, "attachments");
  ensureDir(dataDir);
  ensureDir(attachmentsDir);

  const dbPath = path.join(dataDir, "corestudio.db");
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

  const readRows = (table) =>
    db.prepare(`SELECT payload FROM ${table}`).all().map((row) => JSON.parse(row.payload));

  const replaceRows = (table, keyField, rows, deletedKeys) => {
    if (!Array.isArray(rows)) {
      throw Object.assign(new Error("保存数据不完整，已取消保存"), { status: 400 });
    }
    const oldRows = new Map(
      db.prepare(`SELECT ${keyField} AS key, payload FROM ${table}`).all().map((row) => [String(row.key), row.payload])
    );
    // An empty snapshot alone must never erase a populated table.
    if (!rows.length && oldRows.size) {
      const removed = new Set(Array.isArray(deletedKeys) ? deletedKeys : []);
      if (![...oldRows.keys()].every((key) => removed.has(key))) {
        throw Object.assign(new Error("保存会意外清空已有数据，已拦截。请重新加载后再试。"), { status: 409 });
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
        throw Object.assign(new Error("记录标识缺失或重复，已取消保存"), { status: 400 });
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

  const getMeta = (key) => {
    const row = db.prepare("SELECT value FROM app_meta WHERE key = ?").get(key);
    return row ? row.value : "";
  };

  return {
    dbPath,
    attachmentsDir,
    loadAll() {
      return {
        records: readRows("records"),
        specials: readRows("specials"),
        versions: readRows("versions"),
        initialized: getMeta("local_initialized") === "1",
        dbPath,
        attachmentsDir
      };
    },
    saveAll(data) {
      runInTransaction(db, () => {
        replaceRows("records", "id", data?.records, data?.deletedKeys?.records);
        replaceRows("specials", "name", data?.specials, data?.deletedKeys?.specials);
        replaceRows("versions", "id", data?.versions, data?.deletedKeys?.versions);
        const setMeta = db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)");
        setMeta.run("local_initialized", "1");
        setMeta.run("last_saved_at", new Date().toISOString());
      });
      return { ok: true, dbPath, attachmentsDir };
    },
    close() {
      db.close();
    }
  };
}

module.exports = { openCoreStudioDatabase };



