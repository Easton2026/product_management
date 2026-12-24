"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { isDemandRecord } = require("../demand-service.js");
const { createLocalTaskStore, createTaskProgressStore, createTaskLinksStore } = require("../local-task-store.js");
const { createMetaDictStore } = require("../meta-dict.js");
const { createRoadmapStore } = require("../roadmap-store.js");
const { createWeeklyReviewStore } = require("../weekly-review-store.js");
const { runtimeError, parseArgs, formatDetail, formatOutput } = require("./format.js");

const HELP = `用法: kd status [options]

查看 Korin Desk 数据目录、SQLite 数据库路径、各实体计数、Node/SQLite 运行环境与能力诊断。
该命令为纯只读诊断，不会初始化目录、建库、联网、执行 git 或调用 pz。`;

function parseSemverTuple(raw) {
  const m = String(raw || "").match(/(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareSemver(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

function checkNodeCompatibility(nodeVersion, enginesSpec) {
  const actual = parseSemverTuple(nodeVersion);
  const minMatch = String(enginesSpec || "").match(/>=\s*(\d+(?:\.\d+){0,2})/);
  if (!actual || !minMatch) return true;
  const parts = minMatch[1].split(".").map((n) => Number(n));
  const minTuple = [parts[0] || 0, parts[1] || 0, parts[2] || 0];
  return compareSemver(actual, minTuple) >= 0;
}

function probeSqliteCapability() {
  try {
    const sqlite = require("node:sqlite");
    return Boolean(sqlite && typeof sqlite.DatabaseSync === "function");
  } catch {
    return false;
  }
}

module.exports = async function handleStatus(argv, ctx) {
  const { flags } = parseArgs(argv);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const dataDir = ctx.dataDir;
  const enginesNode = String(ctx.pkg?.engines?.node || ">=22.13.0");
  const sqliteAvailable = probeSqliteCapability();
  const nodeCompatible = checkNodeCompatibility(process.version, enginesNode) && sqliteAvailable;

  // Strict read of meta-dict (no mkdir/init on read)
  const dictStore = createMetaDictStore(dataDir);
  const dictExists = fs.existsSync(dictStore.filePath);
  const metaDict = dictExists ? dictStore.load({ strict: true }) : dictStore.load();
  const dictConfigured = dictExists ? Boolean(metaDict.systemsConfigured) : false;

  // Read-only SQLite snapshot (lazy-loaded only when DB exists and node:sqlite is available)
  const dbPath = path.join(dataDir, "data", "corestudio.db");
  const dbExists = fs.existsSync(dbPath);
  let snap = { records: [], specials: [], versions: [], initialized: false, dbPath, dbExists };
  if (dbExists) {
    if (!sqliteAvailable) {
      throw runtimeError("当前 Node 运行环境不支持 node:sqlite，无法读取 corestudio.db", "DATA_READ_FAILED");
    }
    const { readCoreStudioSnapshot } = require("../database.js");
    snap = readCoreStudioSnapshot(dataDir);
  }
  const allRecords = Array.isArray(snap.records) ? snap.records : [];
  const demandsCount = allRecords.filter((r) => isDemandRecord(r, metaDict)).length;
  const recordsCount = allRecords.length;
  const specialsCount = Array.isArray(snap.specials) ? snap.specials.length : 0;
  const versionsCount = Array.isArray(snap.versions) ? snap.versions.length : 0;

  const taskStore = createLocalTaskStore(dataDir);
  const tasksCount = fs.existsSync(taskStore.filePath) ? taskStore.list().length : 0;

  const progressStore = createTaskProgressStore(dataDir);
  const progressMap = fs.existsSync(progressStore.filePath) ? progressStore.listAll({ strict: true }) : {};
  const progressCount = Object.values(progressMap).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);

  const linksStore = createTaskLinksStore(dataDir);
  const linksCount = fs.existsSync(linksStore.filePath) ? Object.keys(linksStore.listAll({ strict: true })).length : 0;

  const goalFile = path.join(dataDir, "goal-workspace.json");
  let goalsCount = 0;
  let milestonesCount = 0;
  if (fs.existsSync(goalFile)) {
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(goalFile, "utf8"));
    } catch (err) {
      throw runtimeError(`读取目标工作区文件失败：${err.message}`, "DATA_READ_FAILED");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw runtimeError(`目标工作区文件格式损坏：${goalFile}`, "DATA_READ_FAILED");
    }
    if (
      (parsed.goals !== undefined &&
        (!Array.isArray(parsed.goals) ||
          !parsed.goals.every((g) => g && typeof g === "object" && !Array.isArray(g)))) ||
      (parsed.milestones !== undefined &&
        (!Array.isArray(parsed.milestones) ||
          !parsed.milestones.every((m) => m && typeof m === "object" && !Array.isArray(m))))
    ) {
      throw runtimeError(`目标工作区文件字段格式损坏（goals/milestones 须为对象数组）：${goalFile}`, "DATA_READ_FAILED");
    }
    goalsCount = Array.isArray(parsed.goals) ? parsed.goals.length : 0;
    milestonesCount = Array.isArray(parsed.milestones) ? parsed.milestones.length : 0;
  }

  const roadmapStore = createRoadmapStore(dataDir);
  const roadmapsCount = fs.existsSync(roadmapStore.indexFile) ? roadmapStore.list({ strict: true }).length : 0;

  const reviewStore = createWeeklyReviewStore(dataDir);
  const reviewsCount = fs.existsSync(reviewStore.indexFile) ? reviewStore.list({ strict: true }).length : 0;

  const payload = {
    version: ctx.version,
    nodeVersion: process.version,
    enginesNode,
    sqliteAvailable,
    nodeCompatible,
    dataDir,
    dbPath: snap.dbPath,
    dbExists: Boolean(snap.dbExists),
    initialized: Boolean(snap.initialized),
    dictConfigured,
    counts: {
      demands: demandsCount,
      records: recordsCount,
      versions: versionsCount,
      specials: specialsCount,
      tasks: tasksCount,
      progressEntries: progressCount,
      taskLinks: linksCount,
      goals: goalsCount,
      milestones: milestonesCount,
      roadmaps: roadmapsCount,
      reviews: reviewsCount,
    },
  };

  const human = formatDetail([
    ["CLI 版本", `kd v${payload.version} (Node ${payload.nodeVersion}, 要求 ${enginesNode})`],
    ["运行兼容", `${payload.nodeCompatible ? "兼容" : "不兼容"} (node:sqlite ${payload.sqliteAvailable ? "可用" : "不可用"})`],
    ["数据目录", payload.dataDir],
    ["数据库路径", `${payload.dbPath} (${payload.dbExists ? "已存在" : "未初始化"})`],
    ["需求数", `${payload.counts.demands} (records 整表 ${payload.counts.records})`],
    ["版本数", payload.counts.versions],
    ["专题/里程碑数", payload.counts.specials],
    ["本地任务数", payload.counts.tasks],
    ["任务进展数", payload.counts.progressEntries],
    ["任务关联数", payload.counts.taskLinks],
    ["个人目标数", payload.counts.goals],
    ["季度里程碑数", payload.counts.milestones],
    ["规划文档数", payload.counts.roadmaps],
    ["周报复盘数", payload.counts.reviews],
    ["元数据字典", payload.dictConfigured ? "已配置" : "未配置"],
  ]);

  formatOutput(ctx, payload, human);
};
