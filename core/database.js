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

  const replaceRows = (table, keyField, rows) => {
    runInTransaction(db, () => {
      const oldRows = new Map(
        db.prepare(`SELECT ${keyField} AS key, payload FROM ${table}`).all().map((row) => [String(row.key), row.payload])
      );
      const historyInsert = db.prepare(
        "INSERT INTO payload_history (table_name, record_key, payload, saved_at) VALUES (?, ?, ?, ?)"
      );
      db.prepare(`DELETE FROM ${table}`).run();
      const insert = db.prepare(`INSERT INTO ${table} (${keyField}, payload, updated_at) VALUES (?, ?, ?)`);
      rows.forEach((row) => {
        const key = row[keyField];
        if (!key) return;
        const keyText = String(key);
        const nextPayload = JSON.stringify(row);
        const oldPayload = oldRows.get(keyText);
        if (oldPayload && oldPayload !== nextPayload) {
          historyInsert.run(table, keyText, oldPayload, new Date().toISOString());
        }
        insert.run(keyText, nextPayload, row.updated_at || "");
      });
    });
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
      replaceRows("records", "id", Array.isArray(data.records) ? data.records : []);
      replaceRows("specials", "name", Array.isArray(data.specials) ? data.specials : []);
      replaceRows("versions", "id", Array.isArray(data.versions) ? data.versions : []);
      db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)").run("local_initialized", "1");
      db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)").run(
        "last_saved_at",
        new Date().toISOString()
      );
      return { ok: true, dbPath, attachmentsDir };
    },
    close() {
      db.close();
    }
  };
}

module.exports = { openCoreStudioDatabase };



