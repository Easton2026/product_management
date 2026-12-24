"use strict";

const { createLocalTaskStore, createTaskProgressStore } = require("../local-task-store.js");
const { createWorkspace } = require("../workspace.js");
const {
  argError,
  parseArgs,
  getStringFlag,
  getListFlag,
  requireYes,
  resolvePrefix,
  formatTable,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd goal <subcommand> [options]

子命令:
  list          查看个人目标、季度里程碑与主管目标
                kd goal list [--year <YYYY>] [--offline]
  save          新增或编辑目标/里程碑
                目标: kd goal save --kind goal --name <名称> --weight <0-100> [--year <YYYY>] [--description <描述>] [--id <id>]
                里程碑: kd goal save --kind milestone --goal-id <目标ID> --title <标题> --year <YYYY> --quarter <1-4> [--status pending|in_progress|done] [--progress <0-100>] [--id <id>]
  publish       将本地目标及其脏里程碑推送到 PlanZeal
                kd goal publish <goalId>
  rm            删除个人目标（已同步目标会归档 PlanZeal OKR，需 --yes）
                kd goal rm <goalId> --yes
  milestone-rm  删除季度里程碑（需 --yes）
                kd goal milestone-rm <milestoneId> --yes [--title <确认标题>] [--year <YYYY>]`;

module.exports = async function handleGoal(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const taskStore = createLocalTaskStore(ctx.dataDir);
  const progressStore = createTaskProgressStore(ctx.dataDir);
  const workspace = createWorkspace(ctx.dataDir, ctx.pzService, taskStore, progressStore);
  const { positionals, flags } = parseArgs(argv.slice(1), ["offline"]);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "list") {
    const yearStr = getStringFlag(flags, "year");
    const year = yearStr ? Number(yearStr) : undefined;
    const offline = Boolean(flags.offline);
    const res = await workspace.meta(year, offline);

    const sections = [];
    sections.push(
      `个人目标 (${res.okrs.length}):`,
      formatTable(
        [
          { label: "ID", key: "id", maxWidth: 26 },
          { label: "年度", get: (g) => g.year || "-", maxWidth: 6 },
          { label: "权重", get: (g) => (g.weight !== undefined ? `${g.weight}%` : "-"), maxWidth: 6 },
          { label: "同步", get: (g) => (g.dirty ? "待推送" : g.remoteId ? "已同步" : "本地"), maxWidth: 8 },
          { label: "名称", key: "name", maxWidth: 44 },
        ],
        res.okrs
      )
    );
    sections.push(
      "",
      `季度里程碑 (${res.milestones.length}):`,
      formatTable(
        [
          { label: "ID", key: "id", maxWidth: 26 },
          { label: "周期", get: (m) => (m.year && m.quarter ? `${m.year}-Q${m.quarter}` : "-"), maxWidth: 10 },
          { label: "状态", key: "status", maxWidth: 12 },
          { label: "目标ID", key: "goalId", maxWidth: 22 },
          { label: "标题", key: "title", maxWidth: 40 },
        ],
        res.milestones
      )
    );
    if (res.errors && res.errors.length) {
      sections.push("", `提示: ${res.errors.join("；")}`);
    }
    formatOutput(ctx, res, sections.join("\n"));
    return;
  }

  if (sub === "save") {
    let body = {};
    const payloadRaw = getStringFlag(flags, "payload");
    if (payloadRaw) {
      try {
        body = JSON.parse(payloadRaw);
      } catch (err) {
        throw argError(`--payload JSON 解析失败：${err.message}`, "INVALID_JSON");
      }
    }
    const kind =
      getStringFlag(flags, "kind") ||
      body.kind ||
      (getStringFlag(flags, "goal-id", "quarter") ? "milestone" : "goal");
    body.kind = kind;

    const id = getStringFlag(flags, "id");
    if (id !== undefined) body.id = id;
    const description = getStringFlag(flags, "description");
    if (description !== undefined) body.description = description;

    if (kind === "goal") {
      const name = getStringFlag(flags, "name", "title") || positionals[0];
      if (name !== undefined) body.name = name;
      const weight = getStringFlag(flags, "weight");
      if (weight !== undefined) body.weight = Number(weight);
      else if (body.weight === undefined) body.weight = 0;
      const year = getStringFlag(flags, "year");
      if (year !== undefined) body.year = Number(year);
      const result = getStringFlag(flags, "result");
      if (result !== undefined) body.result = result;
    } else if (kind === "milestone") {
      const goalId = getStringFlag(flags, "goal-id", "goalId");
      if (goalId !== undefined) body.goalId = goalId;
      const title = getStringFlag(flags, "title", "name") || positionals[0];
      if (title !== undefined) body.title = title;
      const year = getStringFlag(flags, "year");
      if (year !== undefined) body.year = Number(year);
      const quarter = getStringFlag(flags, "quarter");
      if (quarter !== undefined) body.quarter = Number(quarter);
      const status = getStringFlag(flags, "status");
      if (status !== undefined) {
        body.status = status;
        body.statusChanged = true;
      }
      const progress = getStringFlag(flags, "progress");
      if (progress !== undefined) body.progress = Number(progress);
      const event = getStringFlag(flags, "event");
      if (event !== undefined) body.event = event;
      const productKeys = getListFlag(flags, "product-keys", "product-key");
      if (productKeys !== undefined) body.productKeys = productKeys;
      const demands = getListFlag(flags, "demands", "demand");
      if (demands !== undefined) body.linkedDemandIds = demands;
    } else {
      throw argError(`未知目标类型 --kind ${kind}（可选 goal | milestone）`, "INVALID_KIND");
    }

    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: body }, `[dry-run 预览] 将保存 ${kind}: ${body.name || body.title || ""}`);
      return;
    }
    const res = workspace.save(body);
    formatOutput(ctx, res, `已保存 ${kind}: ${res.data.id} | ${res.data.name || res.data.title}`);
    return;
  }

  if (sub === "publish") {
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd goal publish <goalId>", "MISSING_ID");
    const meta = await workspace.meta(undefined, true);
    const matched = meta.okrs.find((g) => g.id === rawId || g.remoteId === rawId)
      || (meta.okrs.some((g) => String(g.id).startsWith(rawId)) ? resolvePrefix(meta.okrs, rawId, (g) => String(g.id), "目标") : null);
    const targetId = matched ? matched.id : rawId;

    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: targetId }, `[dry-run 预览] 将推送目标到 PlanZeal: ${targetId}`);
      return;
    }
    const res = await workspace.publishGoal(targetId);
    formatOutput(ctx, { ...res, id: targetId }, `已推送目标至 PlanZeal: ${targetId}`);
    return;
  }

  if (sub === "rm") {
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd goal rm <goalId> --yes", "MISSING_ID");
    if (!ctx.dryRun) requireYes(ctx, "删除目标");
    const meta = await workspace.meta(undefined, true);
    const target = resolvePrefix(meta.okrs, rawId, (g) => String(g.id), "目标");
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, removed: target }, `[dry-run 预览] 将删除目标: ${target.id} | ${target.name}`);
      return;
    }
    const res = await workspace.deleteGoal(target.id);
    formatOutput(ctx, res, `已删除目标: ${target.id} | ${target.name}`);
    return;
  }

  if (sub === "milestone-rm") {
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd goal milestone-rm <milestoneId> --yes", "MISSING_ID");
    if (!ctx.dryRun) requireYes(ctx, "删除季度里程碑");
    const meta = await workspace.meta(undefined, true);
    const target = resolvePrefix(meta.milestones, rawId, (m) => String(m.id), "季度里程碑");
    const title = getStringFlag(flags, "title") || target.title;
    const yearStr = getStringFlag(flags, "year");
    const year = yearStr ? Number(yearStr) : target.year;
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, removed: target }, `[dry-run 预览] 将删除季度里程碑: ${target.id} | ${target.title}`);
      return;
    }
    const res = await workspace.deleteMilestone({ id: target.id, title, year });
    formatOutput(ctx, res, `已删除季度里程碑: ${target.id} | ${target.title}`);
    return;
  }

  throw argError(`未知 goal 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
