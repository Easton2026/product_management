"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { openCoreStudioDatabase } = require("../database.js");
const { createLocalTaskStore, createTaskProgressStore, createTaskLinksStore } = require("../local-task-store.js");
const { createMetaDictStore } = require("../meta-dict.js");
const { parseArgs, formatDetail, formatOutput } = require("./format.js");

const HELP = `用法: kd status [options]

查看 Korin Desk 数据目录、SQLite 数据库路径、各实体计数与版本信息。`;

module.exports = async function handleStatus(argv, ctx) {
  const { flags } = parseArgs(argv);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const dataDir = ctx.dataDir;
  const dbPath = path.join(dataDir, "data", "corestudio.db");
  const dbExists = fs.existsSync(dbPath);

  let demandsCount = 0;
  let specialsCount = 0;
  let versionsCount = 0;
  let initialized = false;

  if (dbExists) {
    const store = openCoreStudioDatabase(dataDir);
    try {
      const snap = store.loadAll();
      demandsCount = Array.isArray(snap.records) ? snap.records.length : 0;
      specialsCount = Array.isArray(snap.specials) ? snap.specials.length : 0;
      versionsCount = Array.isArray(snap.versions) ? snap.versions.length : 0;
      initialized = Boolean(snap.initialized);
    } finally {
      store.close();
    }
  }

  const localTasksFile = path.join(dataDir, "local-tasks.json");
  const tasksCount = fs.existsSync(localTasksFile) ? createLocalTaskStore(dataDir).list().length : 0;

  const progressFile = path.join(dataDir, "task-progress.json");
  const progressMap = fs.existsSync(progressFile) ? createTaskProgressStore(dataDir).listAll() : {};
  const progressCount = Object.values(progressMap).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);

  const linksFile = path.join(dataDir, "task-links.json");
  const linksCount = fs.existsSync(linksFile) ? Object.keys(createTaskLinksStore(dataDir).listAll()).length : 0;

  const goalFile = path.join(dataDir, "goal-workspace.json");
  let goalsCount = 0;
  let milestonesCount = 0;
  if (fs.existsSync(goalFile)) {
    try {
      const g = JSON.parse(fs.readFileSync(goalFile, "utf8"));
      goalsCount = Array.isArray(g.goals) ? g.goals.length : 0;
      milestonesCount = Array.isArray(g.milestones) ? g.milestones.length : 0;
    } catch {
      // ignore corrupted file in status summary
    }
  }

  const dictFile = path.join(dataDir, "config", "meta-dict.json");
  const dictConfigured = fs.existsSync(dictFile) ? createMetaDictStore(dataDir).load().systemsConfigured : false;

  const payload = {
    version: ctx.version,
    nodeVersion: process.version,
    dataDir,
    dbPath,
    dbExists,
    initialized,
    dictConfigured,
    counts: {
      demands: demandsCount,
      versions: versionsCount,
      specials: specialsCount,
      tasks: tasksCount,
      progressEntries: progressCount,
      taskLinks: linksCount,
      goals: goalsCount,
      milestones: milestonesCount,
    },
  };

  const human = formatDetail([
    ["CLI 版本", `kd v${payload.version} (Node ${payload.nodeVersion})`],
    ["数据目录", payload.dataDir],
    ["数据库路径", `${payload.dbPath} (${payload.dbExists ? "已存在" : "未初始化"})`],
    ["需求数", payload.counts.demands],
    ["版本数", payload.counts.versions],
    ["专题/里程碑数", payload.counts.specials],
    ["本地任务数", payload.counts.tasks],
    ["任务进展数", payload.counts.progressEntries],
    ["任务关联数", payload.counts.taskLinks],
    ["个人目标数", payload.counts.goals],
    ["季度里程碑数", payload.counts.milestones],
    ["元数据字典", payload.dictConfigured ? "已配置" : "未配置"],
  ]);

  formatOutput(ctx, payload, human);
};
