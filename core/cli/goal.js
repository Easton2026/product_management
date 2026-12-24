"use strict";

const { createLocalTaskStore, createTaskProgressStore } = require("../local-task-store.js");
const { createWorkspace } = require("../workspace.js");
const {
  argError,
  notFoundError,
  runtimeError,
  parseArgs,
  assertMaxPositionals,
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
  save          新增或编辑目标/里程碑（编辑时按传参合并，保留未传字段）
                目标: kd goal save --kind goal --name <名称> [--weight <0-100>] [--year <YYYY>] [--description <描述>] [--id <id>]
                里程碑: kd goal save --kind milestone --goal-id <目标ID> --title <标题> --year <YYYY> --quarter <1-4> [--status pending|in_progress|done] [--progress <0-100>] [--id <id>]
  publish       将本地目标及其脏里程碑推送到 PlanZeal
                kd goal publish <goalId>
  rm            删除个人目标（已同步目标会归档 PlanZeal OKR，需 --yes）
                kd goal rm <goalId> --yes
  milestone-rm  删除季度里程碑（需 --yes）
                kd goal milestone-rm <milestoneId> --yes [--title <确认标题>] [--year <YYYY>]`;

function resolveLocalGoal(goals, rawId) {
  const q = String(rawId || "").trim();
  if (!q) throw argError("缺少目标 ID", "MISSING_ID");
  const exactId = goals.find((g) => String(g.id) === q);
  if (exactId) return exactId;
  const exactRemote = goals.filter((g) => g.remoteId && String(g.remoteId) === q);
  if (exactRemote.length === 1) return exactRemote[0];
  if (exactRemote.length > 1) {
    throw notFoundError(`远端目标 ID "${q}" 匹配到多条本地记录`, "AMBIGUOUS_PREFIX", exactRemote.map((g) => g.id));
  }
  return resolvePrefix(goals, q, (g) => String(g?.id || ""), "目标");
}

function validateGoalSaveBody(body, existingGoal, existingMilestone, existingGoals = []) {
  if (body.kind === "goal") {
    const name = body.name !== undefined ? String(body.name).trim() : String(existingGoal?.name || "").trim();
    if (!name) throw argError("目标标题不能为空（--name）", "MISSING_TITLE");
    const sourceId = String(body.sourceId || "").trim();
    if (
      !existingGoal &&
      sourceId &&
      Array.isArray(existingGoals) &&
      existingGoals.some((g) => g && String(g.sourceId || "") === sourceId)
    ) {
      throw argError("已承接该主管目标，请在我的目标中编辑", "DUPLICATE_SOURCE_GOAL");
    }
    const rawWeight =
      body.weight !== undefined && body.weight !== ""
        ? body.weight
        : existingGoal && existingGoal.weight !== undefined
          ? existingGoal.weight
          : 0;
    const weight = Number(rawWeight);
    if (!Number.isFinite(weight) || weight < 0 || weight > 100) {
      throw argError("权重应为 0–100 的数值", "INVALID_WEIGHT");
    }
    if (body.year !== undefined && body.year !== "") {
      const y = Number(body.year);
      if (!Number.isInteger(y) || y < 2000 || y > 2200) {
        throw argError("请选择有效年度（2000–2200）", "INVALID_YEAR");
      }
    }
    if (body.selected !== undefined) {
      if (!Array.isArray(body.selected)) {
        throw argError("selected 必须为数组", "INVALID_PAYLOAD");
      }
      for (const m of body.selected) {
        const y = Number(m?.year);
        const q = Number(m?.quarter);
        if (
          !m ||
          typeof m !== "object" ||
          !String(m.title || "").trim() ||
          !String(m.id || "").trim() ||
          !Number.isInteger(y) ||
          y < 2000 ||
          y > 2200 ||
          ![1, 2, 3, 4].includes(q)
        ) {
          throw argError("请检查所选里程碑（每项需包含有效 id、title、year、quarter）", "INVALID_PAYLOAD");
        }
      }
    }
  } else if (body.kind === "milestone") {
    const goalId = String(body.goalId || existingMilestone?.goalId || "").trim();
    if (!goalId) throw argError("里程碑必须指定所属目标（--goal-id）", "MISSING_GOAL_ID");
    const title = body.title !== undefined ? String(body.title).trim() : String(existingMilestone?.title || "").trim();
    if (!title) throw argError("里程碑标题不能为空（--title）", "MISSING_TITLE");
    const year = Number(body.year !== undefined && body.year !== "" ? body.year : existingMilestone?.year);
    const quarter = Number(body.quarter !== undefined && body.quarter !== "" ? body.quarter : existingMilestone?.quarter);
    if (!Number.isInteger(year) || year < 2000 || year > 2200 || ![1, 2, 3, 4].includes(quarter)) {
      throw argError("里程碑需要有效的年度（--year）和季度（--quarter 1-4）", "INVALID_PERIOD");
    }
    const status = body.status || existingMilestone?.status || "pending";
    if (!["pending", "in_progress", "done"].includes(status)) {
      throw argError(`未知里程碑状态：${status}（可选 pending | in_progress | done）`, "INVALID_STATUS");
    }
  } else {
    throw argError(`未知目标类型 --kind ${body.kind}（可选 goal | milestone）`, "INVALID_KIND");
  }
}

module.exports = async function handleGoal(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const taskStore = createLocalTaskStore(ctx.dataDir);
  const progressStore = createTaskProgressStore(ctx.dataDir);
  const workspace = createWorkspace(ctx.dataDir, ctx.pzService, taskStore, progressStore);

  const allowedBySub = {
    rm: [],
    "milestone-rm": ["title", "year"],
    publish: [],
  };
  const parseOpts = allowedBySub[sub] ? { allowedFlags: allowedBySub[sub] } : {};
  const { positionals, flags } = parseArgs(argv.slice(1), ["offline"], parseOpts);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "list") {
    const yearStr = getStringFlag(flags, "year");
    const year = yearStr ? Number(yearStr) : undefined;
    if (yearStr !== undefined && (!Number.isInteger(year) || year < 2000 || year > 2200)) {
      throw argError(`无效年度：${yearStr}`, "INVALID_YEAR");
    }
    const offline = Boolean(flags.offline || ctx.dryRun);
    const res = await workspace.meta(year, offline);

    // P1 #15: When online mode is requested and EVERY remote call failed, fail with exit 1 instead of 0/ok:true.
    const expectedRemoteCalls = 2 + (year ? 1 : 2);
    if (!offline && Array.isArray(res.errors) && res.errors.length >= expectedRemoteCalls) {
      throw runtimeError(`PlanZeal 远端目标查询全部失败：${res.errors.join("；")}`, "PZ_UNAVAILABLE", {
        errors: res.errors,
      });
    }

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
    const payload = ctx.dryRun ? { ...res, dryRun: true, remoteValidated: false } : res;
    formatOutput(ctx, payload, sections.join("\n"));
    return;
  }

  if (sub === "save") {
    let body = {};
    const payloadRaw = getStringFlag(flags, "payload");
    if (payloadRaw !== undefined) {
      try {
        body = JSON.parse(payloadRaw);
      } catch (err) {
        throw argError(`--payload JSON 解析失败：${err.message}`, "INVALID_JSON");
      }
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw argError("--payload 必须是 JSON 对象", "INVALID_PAYLOAD");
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

    const offlineMeta = await workspace.meta(undefined, true);
    let existingGoal = null;
    let existingMilestone = null;

    if (kind === "goal") {
      if (body.id) {
        existingGoal = offlineMeta.okrs.find((g) => g.id === body.id || g.remoteId === body.id) || null;
        if (existingGoal) body.id = existingGoal.id;
      }
      const name = getStringFlag(flags, "name", "title") ?? positionals[0];
      if (name !== undefined) body.name = name;
      const weight = getStringFlag(flags, "weight");
      if (weight !== undefined) {
        body.weight = Number(weight);
      } else if (!existingGoal && body.weight === undefined) {
        body.weight = 0;
      }
      const year = getStringFlag(flags, "year");
      if (year !== undefined) body.year = Number(year);
      const result = getStringFlag(flags, "result");
      if (result !== undefined) body.result = result;
    } else if (kind === "milestone") {
      if (body.id) {
        existingMilestone = offlineMeta.milestones.find((m) => m.id === body.id || m.remoteId === body.id) || null;
        if (existingMilestone) body.id = existingMilestone.id;
      }
      const goalId = getStringFlag(flags, "goal-id", "goalId");
      if (goalId !== undefined) {
        const matchedGoal = offlineMeta.okrs.find((g) => g.id === goalId || (g.remoteId && g.remoteId === goalId));
        body.goalId = matchedGoal ? matchedGoal.id : goalId;
      } else if (body.goalId) {
        const matchedGoal = offlineMeta.okrs.find((g) => g.id === body.goalId || (g.remoteId && g.remoteId === body.goalId));
        if (matchedGoal) body.goalId = matchedGoal.id;
      }
      const title = getStringFlag(flags, "title", "name") ?? positionals[0];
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

    validateGoalSaveBody(body, existingGoal, existingMilestone, offlineMeta.okrs);

    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: body }, `[dry-run 预览] 将保存 ${kind}: ${body.name || body.title || ""}`);
      return;
    }
    const res = workspace.save(body);
    formatOutput(ctx, res, `已保存 ${kind}: ${res.data.id} | ${res.data.name || res.data.title}`);
    return;
  }

  if (sub === "publish") {
    assertMaxPositionals(positionals, 1, "kd goal publish <goalId>");
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd goal publish <goalId>", "MISSING_ID");
    const meta = await workspace.meta(undefined, true);
    const target = resolveLocalGoal(meta.okrs, rawId);
    const matchGoalIds = new Set([target.id, target.remoteId].filter(Boolean));
    const dirtyMilestones = meta.milestones.filter((m) => matchGoalIds.has(m.goalId) && m.dirty);
    const unchanged = !target.dirty && dirtyMilestones.length === 0;

    if (ctx.dryRun) {
      formatOutput(
        ctx,
        {
          dryRun: true,
          id: target.id,
          remoteId: target.remoteId || "",
          unchanged,
          dirtyMilestoneCount: dirtyMilestones.length,
          remoteValidated: false,
        },
        unchanged
          ? `[dry-run 预览] 目标 ${target.id} 已同步且无待推送变更`
          : `[dry-run 预览] 将推送目标到 PlanZeal（未校验远端）: ${target.id}`
      );
      return;
    }
    const res = await workspace.publishGoal(target.id);
    const msg = res.unchanged
      ? `目标已同步，无待推送变更: ${target.id}`
      : `已推送目标至 PlanZeal: ${target.id}`;
    formatOutput(ctx, { ...res, id: target.id }, msg);
    return;
  }

  if (sub === "rm") {
    assertMaxPositionals(positionals, 1, "kd goal rm <goalId> --yes");
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd goal rm <goalId> --yes", "MISSING_ID");
    if (!ctx.dryRun) requireYes(ctx, "删除目标");
    const meta = await workspace.meta(undefined, true);
    const target = resolveLocalGoal(meta.okrs, rawId);
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        { dryRun: true, removed: target, remoteValidated: false },
        `[dry-run 预览] 将删除目标: ${target.id} | ${target.name}`
      );
      return;
    }
    const res = await workspace.deleteGoal(target.id);
    formatOutput(ctx, res, `已删除目标: ${target.id} | ${target.name}`);
    return;
  }

  if (sub === "milestone-rm") {
    assertMaxPositionals(positionals, 1, "kd goal milestone-rm <milestoneId> --yes [--title <确认标题>] [--year <YYYY>]");
    const rawId = positionals[0];
    if (!rawId) throw argError("用法: kd goal milestone-rm <milestoneId> --yes", "MISSING_ID");
    if (!ctx.dryRun) requireYes(ctx, "删除季度里程碑");
    const meta = await workspace.meta(undefined, true);
    const target = resolvePrefix(meta.milestones, rawId, (m) => String(m.id), "季度里程碑");
    const title = getStringFlag(flags, "title") || target.title;
    const yearStr = getStringFlag(flags, "year");
    const year = yearStr ? Number(yearStr) : target.year;
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        { dryRun: true, removed: target, remoteValidated: false },
        `[dry-run 预览] 将删除季度里程碑: ${target.id} | ${target.title}`
      );
      return;
    }
    const res = await workspace.deleteMilestone({ id: target.id, title, year });
    formatOutput(ctx, res, `已删除季度里程碑: ${target.id} | ${target.title}`);
    return;
  }

  throw argError(`未知 goal 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
