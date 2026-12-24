"use strict";

const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { withReadOnlyDbSnapshot, computeRevisionFromConnection } = require("../core/database.js");

function parseArgs(argv) {
  const args = { dataDir: "", dbPath: "", date: "", dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const value = argv[i];
    if (value === "--data-dir") args.dataDir = argv[++i] || "";
    else if (value === "--db") args.dbPath = argv[++i] || "";
    else if (value === "--date") args.date = argv[++i] || "";
    else if (value === "--dry-run") args.dryRun = true;
  }
  return args;
}

function getShanghaiDateKey() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function parseDate(value) {
  const text = String(value || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error(`日期格式无效：${value || "空"}`);
  const date = new Date(`${text}T12:00:00+08:00`);
  if (Number.isNaN(date.getTime())) throw new Error(`日期无法解析：${value}`);
  return date;
}

function getDateKey(date) {
  const local = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

function getIsoWeekInfo(value) {
  const date = parseDate(value);
  const utcDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNumber = (utcDate.getUTCDay() + 6) % 7;
  utcDate.setUTCDate(utcDate.getUTCDate() - dayNumber + 3);
  const weekYear = utcDate.getUTCFullYear();
  const firstThursday = new Date(Date.UTC(weekYear, 0, 4));
  const firstDayNumber = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNumber + 3);
  return {
    year: weekYear,
    week: 1 + Math.round((utcDate - firstThursday) / (7 * 24 * 60 * 60 * 1000))
  };
}

function getProductWeeklyMeetingTitle(value) {
  const dateKey = String(value).slice(0, 10);
  const info = getIsoWeekInfo(dateKey);
  return `第${String(info.week).padStart(2, "0")}周（${dateKey.slice(0, 7)}）产品周会`;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function reportTextToHtml(value) {
  return String(value || "")
    .split("\n")
    .map((line) => {
      const text = escapeHtml(line);
      if (!text) return "<p><br></p>";
      if (/^(产品周会 AI 汇报草稿|[一二三四五六七八九十]+、)/.test(line)) return `<p><strong>${text}</strong></p>`;
      return `<p>${text}</p>`;
    })
    .join("");
}

function normalizeDemandCategory(category) {
  const value = String(category || "").trim();
  if (value === "智驱平台" || value.includes("智驱")) return "智链平台";
  return value;
}

function isDemandCategory(category) {
  return ["业务中台", "智链平台", "技术中台"].includes(normalizeDemandCategory(category));
}

function buildProductWeeklyMeetingDraft(records, versions, value) {
  const end = parseDate(value);
  const start = new Date(end.getTime());
  start.setUTCDate(start.getUTCDate() - 6);
  const rangeStart = getDateKey(start);
  const rangeEnd = getDateKey(end);
  const isInRange = (dateValue) => {
    const dateText = String(dateValue || "").slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(dateText) && dateText >= rangeStart && dateText <= rangeEnd;
  };
  const getDemandBusinessSide = (item) => {
    const fields = (item && item.demand_fields) || {};
    return String(fields.business_side || fields.owner || "").trim();
  };
  const getVersionRelatedDemands = (version) => {
    const fields = (version && version.fields) || {};
    const versionNo = (version && (version.version_no || fields.version_no)) || "";
    const rawLinkedIds = version && version.linked_demand_ids;
    const linkedIds = (Array.isArray(rawLinkedIds)
      ? rawLinkedIds
      : rawLinkedIds === null || rawLinkedIds === undefined || rawLinkedIds === ""
        ? []
        : [rawLinkedIds]
    ).map((id) => String(id));
    return records.filter((item) => {
      if (!item || !isDemandCategory(item.tags)) return false;
      if (linkedIds.includes(String(item.id))) return true;
      if (!versionNo) return false;
      const itemFields = item.demand_fields || {};
      const itemVersionText = [
        itemFields.iteration_version,
        itemFields.version,
        itemFields.version_no,
        itemFields.planned_version
      ].filter(Boolean).join(" / ");
      return itemVersionText.includes(versionNo);
    });
  };
  const toDemandRow = (item, version, dateText, phase) => {
    const fields = (item && item.demand_fields) || {};
    return {
      id: String((item && (item.id || item.title)) || ""),
      title: (item && item.title) || "未命名需求",
      businessSide: getDemandBusinessSide(item),
      date: String(dateText || "").slice(0, 10),
      phase
    };
  };
  const launchedMap = new Map();
  const startedMap = new Map();
  versions.forEach((version) => {
    if (!version) return;
    const fields = version.fields || {};
    const versionStatus = version.status || fields.status || "";
    const launchDate = fields.actual_launch_time || (versionStatus === "已上线" ? fields.planned_launch_time : "");
    const devStartDate = fields.dev_start_time || "";
    const relatedDemands = getVersionRelatedDemands(version).filter((item) => Boolean(getDemandBusinessSide(item)));
    if (isInRange(launchDate)) {
      relatedDemands.forEach((item) => {
        const row = toDemandRow(item, version, launchDate, "已上线");
        launchedMap.set(row.id, row);
      });
    }
    if (isInRange(devStartDate)) {
      relatedDemands.forEach((item) => {
        const row = toDemandRow(item, version, devStartDate, "启动研发");
        if (!launchedMap.has(row.id)) startedMap.set(row.id, row);
      });
    }
  });
  records.forEach((item) => {
    if (!item || !isDemandCategory(item.tags) || !getDemandBusinessSide(item)) return;
    const fields = item.demand_fields || {};
    const status = item.status || fields.status || "规划中";
    if (status === "已取消") return;
    let startDate = fields.received_date || item.created_at || fields.planning_start_month || "";
    if (!isInRange(startDate) && ["需求设计中", "待研发就绪", "研发中", "测试中"].includes(status) && isInRange(item.updated_at)) {
      startDate = item.updated_at;
    }
    if (!isInRange(startDate)) return;
    const row = toDemandRow(item, null, startDate, ["研发中", "测试中"].includes(status) ? "开发中" : "需求启动");
    if (!launchedMap.has(row.id) && !startedMap.has(row.id)) startedMap.set(row.id, row);
  });
  const sortRows = (rows) => rows.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(a.businessSide || "").localeCompare(String(b.businessSide || "")));
  const launchedRows = sortRows(Array.from(launchedMap.values()));
  const startedRows = sortRows(Array.from(startedMap.values()).filter((row) => !launchedMap.has(row.id)));
  const formatRow = (row, index) => {
    const meta = [`业务端：${row.businessSide}`, row.date ? `${row.phase}：${row.date}` : ""].filter(Boolean).join("；");
    return `${index + 1}. ${row.title}（${meta}）`;
  };
  const launchedText = launchedRows.length
    ? launchedRows.map(formatRow).join("\n")
    : "- 过去 7 天暂无包含其他业务端需求的已上线版本";
  const startedText = startedRows.length
    ? startedRows.map(formatRow).join("\n")
    : "- 过去 7 天暂无新启动或进入开发的其他业务端需求";
  const reportText = `产品周会 AI 汇报草稿\n统计范围：${rangeStart} 至 ${rangeEnd}\n\n一、过去一周已上线的跨业务端需求（${launchedRows.length} 项）\n${launchedText}\n\n二、过去一周启动或进入开发的跨业务端需求（${startedRows.length} 项）\n${startedText}`;
  return {
    title: getProductWeeklyMeetingTitle(rangeEnd),
    reportText,
    reportHtml: reportTextToHtml(reportText),
    rangeStart,
    rangeEnd,
    launchedCount: launchedRows.length,
    startedCount: startedRows.length
  };
}

function readPayloads(db, table) {
  return db.prepare(`SELECT payload FROM ${table}`).all().map((row) => JSON.parse(row.payload));
}

function isSameIsoWeek(left, right) {
  if (!left || !right) return false;
  try {
    const a = getIsoWeekInfo(left);
    const b = getIsoWeekInfo(right);
    return a.year === b.year && a.week === b.week;
  } catch (_) {
    return false;
  }
}

function quoteSqlitePath(value) {
  return String(value).replace(/'/g, "''");
}

function createBackup(db, dbPath) {
  const backupDir = path.join(path.dirname(dbPath), "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  let backupPath = path.join(backupDir, `corestudio-before-product-weekly-${stamp}.db`);
  let suffix = 1;
  while (fs.existsSync(backupPath)) {
    backupPath = path.join(backupDir, `corestudio-before-product-weekly-${stamp}-${suffix}.db`);
    suffix += 1;
  }
  db.exec(`VACUUM INTO '${quoteSqlitePath(backupPath)}'`);
  return backupPath;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const dbPath = path.resolve(args.dbPath || path.join(args.dataDir || "", "data", "corestudio.db"));
  if (!args.dbPath && !args.dataDir) throw new Error("请通过 --data-dir 或 --db 指定 Korin Desk 数据库。");
  if (!fs.existsSync(dbPath)) throw new Error(`未找到数据库：${dbPath}`);
  const runDate = args.date || getShanghaiDateKey();
  parseDate(runDate);

  if (args.dryRun) {
    withReadOnlyDbSnapshot(dbPath, (db) => {
      const readIfExists = (table) => {
        const exists = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table);
        return exists ? readPayloads(db, table) : [];
      };
      const records = readIfExists("records");
      const specials = readIfExists("specials");
      const versions = readIfExists("versions");
      const draft = buildProductWeeklyMeetingDraft(records, versions, runDate);
      const existing = specials.find((special) => {
        if (!special) return false;
        const fields = special.detail_fields || {};
        const meetingType = fields.meeting_type || special.meeting_type || "";
        const meetingDate = fields.product_weekly_range_end || special.start_date || special.created_at || "";
        return meetingType === "产品周会" && (special.name === draft.title || isSameIsoWeek(meetingDate, runDate));
      }) || null;
      console.log(JSON.stringify({
        ok: true,
        dryRun: true,
        action: existing ? "update" : "create",
        title: draft.title,
        range: `${draft.rangeStart} 至 ${draft.rangeEnd}`,
        launchedCount: draft.launchedCount,
        startedCount: draft.startedCount,
        dbPath
      }, null, 2));
    });
    return;
  }

  const db = new DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    db.exec("BEGIN");
    let records, specials, versions, baseRevision;
    try {
      records = readPayloads(db, "records");
      specials = readPayloads(db, "specials");
      versions = readPayloads(db, "versions");
      baseRevision = computeRevisionFromConnection(db);
      db.exec("COMMIT");
    } catch (readErr) {
      try { db.exec("ROLLBACK"); } catch (_) {}
      throw readErr;
    }
    const draft = buildProductWeeklyMeetingDraft(records, versions, runDate);
    const existing = specials.find((special) => {
      if (!special) return false;
      const fields = special.detail_fields || {};
      const meetingType = fields.meeting_type || special.meeting_type || "";
      const meetingDate = fields.product_weekly_range_end || special.start_date || special.created_at || "";
      return meetingType === "产品周会" && (special.name === draft.title || isSameIsoWeek(meetingDate, runDate));
    }) || null;
    const existingFields = (existing && existing.detail_fields) || {};
    const startTime = (existing && existing.start_time) || existingFields.meeting_start_time || "14:00";
    const endTime = (existing && existing.end_time) || existingFields.meeting_end_time || "15:00";
    const meetingTags = (existing && existing.meeting_tags) || existingFields.meeting_tags || [];
    const nextSpecial = {
      ...(existing || {}),
      name: draft.title,
      description: (existing && existing.description) || "已根据过去 7 天的版本与需求数据自动生成产品周会汇报草稿。",
      associated_party: (existing && existing.associated_party) || "",
      status: (existing && existing.status) || "处理中",
      start_date: runDate,
      start_time: startTime,
      end_date: runDate,
      end_time: endTime,
      attachments: (existing && existing.attachments) || [],
      special_type: "会议沟通",
      meeting_type: "产品周会",
      meeting_tags: meetingTags,
      detail_fields: {
        ...existingFields,
        meeting_type: "产品周会",
        meeting_start_time: startTime,
        meeting_end_time: endTime,
        meeting_tags: meetingTags,
        meeting_minutes: draft.reportHtml,
        meeting_conclusion: existingFields.meeting_conclusion || "",
        follow_up_todos: existingFields.follow_up_todos || "",
        product_weekly_range_start: draft.rangeStart,
        product_weekly_range_end: draft.rangeEnd
      },
      created_at: (existing && existing.created_at) || runDate,
      updated_at: runDate
    };

    const backupPath = createBackup(db, dbPath);
    const payload = JSON.stringify(nextSpecial);
    const savedAt = new Date().toISOString();
    db.exec("BEGIN IMMEDIATE");
    try {
      const currentRevision = computeRevisionFromConnection(db);
      if (currentRevision !== baseRevision) {
        throw Object.assign(
          new Error("数据库在生成周会期间已被并发修改，写入已中止，请重新生成。"),
          { code: "SNAPSHOT_CONFLICT", exitCode: 1 }
        );
      }
      if (existing) {
        db.prepare("INSERT INTO payload_history (table_name, record_key, payload, saved_at) VALUES (?, ?, ?, ?)")
          .run("specials", existing.name, JSON.stringify(existing), savedAt);
        if (existing.name !== nextSpecial.name) db.prepare("DELETE FROM specials WHERE name = ?").run(existing.name);
      }
      db.prepare(`
        INSERT INTO specials (name, payload, updated_at) VALUES (?, ?, ?)
        ON CONFLICT(name) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at
      `).run(nextSpecial.name, payload, nextSpecial.updated_at);
      db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)").run("local_initialized", "1");
      db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)").run("last_saved_at", savedAt);
      db.exec("COMMIT");
    } catch (error) {
      try { db.exec("ROLLBACK"); } catch (_) {}
      if (error && error.code === "SNAPSHOT_CONFLICT" && backupPath && fs.existsSync(backupPath)) {
        try { fs.unlinkSync(backupPath); } catch (_) {}
      }
      throw error;
    }

    console.log(JSON.stringify({
      ok: true,
      action: existing ? "update" : "create",
      title: draft.title,
      range: `${draft.rangeStart} 至 ${draft.rangeEnd}`,
      launchedCount: draft.launchedCount,
      startedCount: draft.startedCount,
      backupPath,
      dbPath
    }, null, 2));
  } finally {
    db.close();
  }
}

try {
  main();
} catch (error) {
  const code = (error && error.code) || "WEEKLY_MEETING_FAILED";
  const message = `产品周会自动生成失败：${error && error.message ? error.message : error}`;
  console.error(JSON.stringify({ ok: false, code, error: message }));
  process.exitCode = 1;
}
