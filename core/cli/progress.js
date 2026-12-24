"use strict";

const { createLocalTaskStore, createTaskProgressStore } = require("../local-task-store.js");
const { createWorkspace } = require("../workspace.js");
const {
  argError,
  notFoundError,
  parseArgs,
  getStringFlag,
  resolvePrefix,
  formatTable,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd progress <subcommand> [options]

子命令:
  list    查看任务进展记录
          kd progress list [taskId]
  add     添加任务进展记录（支持 --sync 同步到已推送的 PlanZeal 任务步骤）
          kd progress add <taskId> <进展内容> [--sync]
  rm      删除任务进展记录
          kd progress rm <taskId> <entryId>`;

function resolveTaskIdForProgress(taskStore, progressMap, idOrPrefix) {
  const q = String(idOrPrefix || "").trim();
  if (!q) throw argError("缺少任务 ID", "MISSING_ID");
  const localTasks = taskStore.list();
  const exactLocal = localTasks.find((t) => String(t.id) === q);
  if (exactLocal) return { taskId: exactLocal.id, task: exactLocal };
  if (Object.prototype.hasOwnProperty.call(progressMap, q)) {
    return { taskId: q, task: null };
  }
  const matches = localTasks.filter((t) => String(t.id).startsWith(q));
  if (matches.length === 1) return { taskId: matches[0].id, task: matches[0] };
  if (matches.length > 1) {
    throw notFoundError(
      `任务 ID 前缀 "${q}" 匹配到 ${matches.length} 条记录：${matches.slice(0, 5).map((m) => m.id).join(", ")}`,
      "AMBIGUOUS_PREFIX"
    );
  }
  // Allow remote pz task IDs even if not in localTasks yet
  return { taskId: q, task: null };
}

module.exports = async function handleProgress(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const taskStore = createLocalTaskStore(ctx.dataDir);
  const progressStore = createTaskProgressStore(ctx.dataDir);
  const { positionals, flags } = parseArgs(argv.slice(1), ["sync"]);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "list") {
    const map = progressStore.listAll();
    const rawTaskId = positionals[0] || getStringFlag(flags, "task", "task-id");
    if (rawTaskId) {
      const { taskId } = resolveTaskIdForProgress(taskStore, map, rawTaskId);
      const entries = Array.isArray(map[taskId]) ? map[taskId] : [];
      const human = formatTable(
        [
          { label: "ID", key: "id", maxWidth: 22 },
          { label: "时间", get: (e) => String(e.createdAt || "").slice(0, 16).replace("T", " "), maxWidth: 16 },
          { label: "内容", key: "text", maxWidth: 64 },
        ],
        entries
      );
      formatOutput(ctx, { taskId, data: entries, total: entries.length }, human);
      return;
    }

    const flat = [];
    for (const [taskId, entries] of Object.entries(map)) {
      for (const entry of Array.isArray(entries) ? entries : []) {
        flat.push({ taskId, ...entry });
      }
    }
    const human = formatTable(
      [
        { label: "任务ID", key: "taskId", maxWidth: 22 },
        { label: "进展ID", key: "id", maxWidth: 20 },
        { label: "时间", get: (e) => String(e.createdAt || "").slice(0, 16).replace("T", " "), maxWidth: 16 },
        { label: "内容", key: "text", maxWidth: 50 },
      ],
      flat
    );
    formatOutput(ctx, { progressMap: map, data: flat, total: flat.length }, human);
    return;
  }

  if (sub === "add") {
    const rawTaskId = positionals[0] || getStringFlag(flags, "task", "task-id");
    const text = getStringFlag(flags, "text") || positionals.slice(1).join(" ").trim();
    if (!rawTaskId) throw argError("用法: kd progress add <taskId> <进展内容> [--sync]", "MISSING_TASK_ID");
    if (!text) throw argError("请提供进展内容：kd progress add <taskId> <进展内容>", "MISSING_TEXT");

    const map = progressStore.listAll();
    const { taskId, task } = resolveTaskIdForProgress(taskStore, map, rawTaskId);

    if (ctx.dryRun) {
      formatOutput(
        ctx,
        { dryRun: true, taskId, text, sync: Boolean(flags.sync) },
        `[dry-run 预览] 将为任务 ${taskId} 添加进展: ${text}`
      );
      return;
    }

    const res = progressStore.add({ taskId, text });
    let synced = false;
    let syncResult = null;
    if (flags.sync && task && task.pzTaskId) {
      const workspace = createWorkspace(ctx.dataDir, ctx.pzService, taskStore, progressStore);
      syncResult = await workspace.push(task.id);
      synced = true;
    }
    const syncNote = synced ? "（已同步至 PlanZeal 步骤）" : "";
    formatOutput(
      ctx,
      { taskId, data: res.entry, synced, syncResult },
      `已添加进展: ${res.entry.id} -> ${taskId}${syncNote}`
    );
    return;
  }

  if (sub === "rm") {
    const rawTaskId = positionals[0] || getStringFlag(flags, "task", "task-id");
    const rawEntryId = positionals[1] || getStringFlag(flags, "entry", "id");
    if (!rawTaskId || !rawEntryId) {
      throw argError("用法: kd progress rm <taskId> <entryId>", "MISSING_ARGS");
    }
    const map = progressStore.listAll();
    const { taskId } = resolveTaskIdForProgress(taskStore, map, rawTaskId);
    const list = Array.isArray(map[taskId]) ? map[taskId] : [];
    const target = resolvePrefix(list, rawEntryId, (e) => String(e?.id || ""), "进展记录");

    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, taskId, removed: target }, `[dry-run 预览] 将删除进展: ${target.id}`);
      return;
    }
    progressStore.remove({ taskId, entryId: target.id });
    formatOutput(ctx, { taskId, removed: target }, `已删除进展: ${target.id}`);
    return;
  }

  throw argError(`未知 progress 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
