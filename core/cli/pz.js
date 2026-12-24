"use strict";

const {
  createLocalTaskStore,
  createTaskProgressStore,
  createTaskAttachmentStore,
  createTaskLinksStore,
} = require("../local-task-store.js");
const { createWorkspace } = require("../workspace.js");
const {
  argError,
  notFoundError,
  parseArgs,
  getStringFlag,
  resolvePrefix,
  formatTable,
  formatDetail,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd pz <subcommand> [options]

子命令:
  whoami            查看当前 PlanZeal 登录身份
  tasks             查看 PlanZeal 远端未绑定任务 [--status all|todo|done]
  assigned          查看主管指派给我的 PlanZeal 任务
  push              将本地任务（含进展记录）推送到 PlanZeal
                    kd pz push <localTaskId>
  pull              从 PlanZeal 拉取远端任务最新字段到本地
                    kd pz pull <localTaskId>
  stage             将 PlanZeal 远端任务暂存到本地任务库
                    kd pz stage <remoteTaskId>
  reconcile         核对并修复不确定的 PlanZeal 创建结果
                    kd pz reconcile <localTaskId> [--remote-id <remoteId>]
  convert-to-local  将 PlanZeal 远端任务转为本地任务（并迁移进展/附件/关联）
                    kd pz convert-to-local <remoteTaskId> [--remove-from-pz] [--payload <json>]`;

function unwrapList(res) {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  return [];
}

module.exports = async function handlePz(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const pzService = ctx.pzService;
  const taskStore = createLocalTaskStore(ctx.dataDir);
  const progressStore = createTaskProgressStore(ctx.dataDir);
  const attachmentStore = createTaskAttachmentStore(ctx.dataDir);
  const linksStore = createTaskLinksStore(ctx.dataDir);
  const workspace = createWorkspace(ctx.dataDir, pzService, taskStore, progressStore);
  const { positionals, flags } = parseArgs(argv.slice(1), ["remove-from-pz"]);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "whoami") {
    const res = await pzService.whoami();
    const user = res?.data || res;
    const human =
      user && typeof user === "object"
        ? formatDetail([
            ["用户", user.name || user.username || user.email || JSON.stringify(user)],
            ["邮箱", user.email],
            ["ID", user.id],
          ])
        : String(user);
    formatOutput(ctx, { data: user }, human);
    return;
  }

  if (sub === "tasks") {
    const status = getStringFlag(flags, "status") || "all";
    const res = await pzService.listTasks({ status, unlimited: status === "all" });
    const rows = workspace.filterTasks(unwrapList(res));
    const human = formatTable(
      [
        { label: "ID", key: "id", maxWidth: 24 },
        { label: "状态", key: "status", maxWidth: 6 },
        { label: "象限", key: "quadrant", maxWidth: 22 },
        { label: "截止日", get: (t) => t.deadline || "-", maxWidth: 12 },
        { label: "标题", key: "title", maxWidth: 44 },
      ],
      rows
    );
    formatOutput(ctx, { data: rows, total: rows.length }, human);
    return;
  }

  if (sub === "assigned") {
    const res = await pzService.listAssigned();
    const rows = unwrapList(res);
    const human = formatTable(
      [
        { label: "ID", key: "id", maxWidth: 24 },
        { label: "状态", key: "status", maxWidth: 6 },
        { label: "指派人", get: (t) => t.leaderName || t.assignerName || t.assignedBy || "-", maxWidth: 14 },
        { label: "截止日", get: (t) => t.deadline || "-", maxWidth: 12 },
        { label: "标题", key: "title", maxWidth: 44 },
      ],
      rows
    );
    formatOutput(ctx, { data: rows, total: rows.length }, human);
    return;
  }

  if (sub === "push") {
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd pz push <localTaskId>", "MISSING_ID");
    const task = resolvePrefix(taskStore.list(), rawId, (t) => String(t?.id || ""), "本地任务");
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: task.id, title: task.title }, `[dry-run 预览] 将推送任务至 PlanZeal: ${task.id} | ${task.title}`);
      return;
    }
    const res = await workspace.push(task.id);
    formatOutput(ctx, res, `已推送任务至 PlanZeal: ${task.id} -> ${res.remoteId}`);
    return;
  }

  if (sub === "pull") {
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd pz pull <localTaskId>", "MISSING_ID");
    const task = resolvePrefix(taskStore.list(), rawId, (t) => String(t?.id || ""), "本地任务");
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: task.id, pzTaskId: task.pzTaskId }, `[dry-run 预览] 将从 PlanZeal 拉取任务更新: ${task.id}`);
      return;
    }
    const res = await workspace.pull(task.id);
    formatOutput(ctx, { data: res.data || res }, `已从 PlanZeal 拉取任务更新: ${task.id}`);
    return;
  }

  if (sub === "stage") {
    const remoteId = positionals[0];
    if (!remoteId) throw argError("用法: kd pz stage <remoteTaskId>", "MISSING_ID");
    const remoteList = unwrapList(await pzService.listTasks({ status: "all", unlimited: true }));
    workspace.filterTasks(remoteList);
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, remoteId }, `[dry-run 预览] 将暂存远端任务到本地: ${remoteId}`);
      return;
    }
    const staged = workspace.stage(remoteId);
    formatOutput(ctx, { data: staged }, `已暂存远端任务到本地: ${staged.id} | ${staged.title}`);
    return;
  }

  if (sub === "reconcile") {
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd pz reconcile <localTaskId> [--remote-id <remoteId>]", "MISSING_ID");
    const task = resolvePrefix(taskStore.list(), rawId, (t) => String(t?.id || ""), "本地任务");
    const remoteId = getStringFlag(flags, "remote-id", "remoteId") || "";
    if (remoteId) {
      const remoteList = unwrapList(await pzService.listTasks({ status: "all", unlimited: true }));
      workspace.filterTasks(remoteList);
    }
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: task.id, remoteId }, `[dry-run 预览] 将核对任务 ${task.id} (remoteId=${remoteId || "清空"})`);
      return;
    }
    const res = workspace.reconcile({ id: task.id, remoteId });
    formatOutput(ctx, { data: res.data || res }, `已完成任务核对: ${task.id}`);
    return;
  }

  if (sub === "convert-to-local") {
    const remoteId = positionals[0];
    const payloadRaw = getStringFlag(flags, "payload");
    let pzTask = null;
    if (payloadRaw) {
      try {
        pzTask = JSON.parse(payloadRaw);
      } catch (err) {
        throw argError(`--payload JSON 解析失败：${err.message}`, "INVALID_JSON");
      }
    } else {
      if (!remoteId) throw argError("用法: kd pz convert-to-local <remoteTaskId> [--remove-from-pz]", "MISSING_ID");
      const remoteList = unwrapList(await pzService.listTasks({ status: "all", unlimited: true }));
      pzTask = remoteList.find((t) => String(t?.id || "") === remoteId || String(t?.id || "").startsWith(remoteId));
      if (!pzTask) throw notFoundError(`未找到远端任务：${remoteId}`, "NOT_FOUND");
    }

    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: pzTask }, `[dry-run 预览] 将转换远端任务为本地任务: ${pzTask.title || pzTask.id}`);
      return;
    }

    const converted = taskStore.convertFromPz(pzTask);
    const newId = converted.data.id;
    if (pzTask.id) {
      progressStore.migrateTaskId(pzTask.id, newId);
      attachmentStore.migrateTaskId(pzTask.id, newId);
      linksStore.migrateTaskId(pzTask.id, newId);
      if (flags["remove-from-pz"]) {
        await pzService.removeTask({ id: pzTask.id }).catch(() => {});
      }
    }
    formatOutput(ctx, { data: converted.data, newTaskId: newId }, `已转换为本地任务: ${newId} | ${converted.data.title}`);
    return;
  }

  throw argError(`未知 pz 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
