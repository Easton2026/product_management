"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { createWeeklyReviewStore, sanitizeWeekKey } = require("../weekly-review-store.js");
const { validateIsoDateOrEmpty } = require("../demand-service.js");
const {
  argError,
  notFoundError,
  runtimeError,
  parseArgs,
  assertMaxPositionals,
  getStringFlag,
  requireYes,
  formatTable,
  formatOutput,
} = require("./format.js");

const WEEKLY_SCRIPT = path.resolve(__dirname, "../../scripts/generate-product-weekly-meeting.js");

const HELP = `用法: kd review <subcommand> [options]

子命令:
  list            查看已保存的周报复盘列表 [--week <YYYY-Www>]
  save            新建或更新指定周次的复盘记录
                  kd review save --week <YYYY-Www> [--label <标签>]
                  [--week-start <YYYY-MM-DD>] [--week-end <YYYY-MM-DD>]
                  [--launched-summary <上线总结>] [--in-progress-summary <在研总结>]
                  [--affairs-summary <事务总结>] [--rag <on_track|at_risk|blocked>]
                  [--blockers-note <卡点备注>] [--payload <json> | --file <json文件>]
  rm              删除指定周次的复盘记录（需 --yes）
                  kd review rm <YYYY-Www> --yes
  weekly-meeting  生成产品周会纪要（调用内置周会生成脚本；数据库未初始化时报 DB_NOT_FOUND）
                  kd review weekly-meeting [--date <YYYY-MM-DD>]`;

function runWeeklyScript(dataDir, { date, dryRun } = {}) {
  return new Promise((resolve, reject) => {
    const args = [WEEKLY_SCRIPT, "--data-dir", dataDir];
    if (date) args.push("--date", String(date));
    if (dryRun) args.push("--dry-run");
    execFile(process.execPath, args, { timeout: 30_000 }, (error, stdout, stderr) => {
      if (error) {
        const errText = String(stderr || error.message || "周会生成失败").trim();
        const jsonLine = errText.split(/\r?\n/).reverse().find((l) => l.trim().startsWith("{"));
        if (jsonLine) {
          try {
            const parsed = JSON.parse(jsonLine);
            if (parsed && typeof parsed === "object" && parsed.code) {
              reject(runtimeError(parsed.error || errText, parsed.code));
              return;
            }
          } catch {
            // fall through
          }
        }
        reject(runtimeError(errText, "WEEKLY_MEETING_FAILED"));
        return;
      }
      resolve({ ok: true, stdout: String(stdout || "").trim(), stderr: String(stderr || "").trim() });
    });
  });
}

function renderReviewTable(list) {
  return formatTable(
    [
      { label: "周次", key: "weekKey", maxWidth: 10 },
      { label: "状态", key: "ragStatus", maxWidth: 10 },
      { label: "周期", get: (r) => [r.weekStart, r.weekEnd].filter(Boolean).join(" ~ ") || "-", maxWidth: 24 },
      { label: "上线总结", key: "launchedSummary", maxWidth: 36 },
      { label: "更新时间", get: (r) => String(r.updatedAt || "").slice(0, 10), maxWidth: 12 },
    ],
    list
  );
}

module.exports = async function handleReview(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const store = createWeeklyReviewStore(ctx.dataDir);
  const parseOpts = sub === "rm" ? { allowedFlags: ["week"] } : {};
  const { positionals, flags } = parseArgs(argv.slice(1), [], parseOpts);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "list") {
    let list = store.list();
    const week = getStringFlag(flags, "week");
    if (week) list = list.filter((r) => r.weekKey === week);
    formatOutput(ctx, { data: list, total: list.length }, renderReviewTable(list));
    return;
  }

  if (sub === "save") {
    let payload = {};
    const filePath = getStringFlag(flags, "file");
    const rawPayload = getStringFlag(flags, "payload");
    if (filePath !== undefined) {
      if (!fs.existsSync(filePath)) throw argError(`文件不存在：${filePath}`, "FILE_NOT_FOUND");
      try {
        payload = JSON.parse(fs.readFileSync(filePath, "utf8"));
      } catch (err) {
        throw argError(`JSON 文件解析失败：${err.message}`, "INVALID_JSON");
      }
    } else if (rawPayload !== undefined) {
      try {
        payload = JSON.parse(rawPayload);
      } catch (err) {
        throw argError(`--payload JSON 解析失败：${err.message}`, "INVALID_JSON");
      }
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw argError("周报复盘输入必须为 JSON 对象", "INVALID_PAYLOAD");
    }

    const rawWeekKey = getStringFlag(flags, "week", "week-key") || positionals[0] || payload.weekKey;
    if (!rawWeekKey) throw argError("缺少周次标识（如 --week 2026-W52）", "MISSING_WEEK");
    payload.weekKey = sanitizeWeekKey(rawWeekKey);

    const label = getStringFlag(flags, "label");
    if (label !== undefined) payload.label = label;
    const weekStart = getStringFlag(flags, "week-start");
    if (weekStart !== undefined) payload.weekStart = weekStart;
    if (payload.weekStart !== undefined && payload.weekStart !== "") {
      payload.weekStart = validateIsoDateOrEmpty(payload.weekStart, "周开始日期");
    }
    const weekEnd = getStringFlag(flags, "week-end");
    if (weekEnd !== undefined) payload.weekEnd = weekEnd;
    if (payload.weekEnd !== undefined && payload.weekEnd !== "") {
      payload.weekEnd = validateIsoDateOrEmpty(payload.weekEnd, "周结束日期");
    }
    const launchedSummary = getStringFlag(flags, "launched-summary");
    if (launchedSummary !== undefined) payload.launchedSummary = launchedSummary;
    const inProgressSummary = getStringFlag(flags, "in-progress-summary");
    if (inProgressSummary !== undefined) payload.inProgressSummary = inProgressSummary;
    const affairsSummary = getStringFlag(flags, "affairs-summary");
    if (affairsSummary !== undefined) payload.affairsSummary = affairsSummary;
    const ragStatus = getStringFlag(flags, "rag", "rag-status");
    if (ragStatus !== undefined) payload.ragStatus = ragStatus;
    if (payload.ragStatus !== undefined && payload.ragStatus !== "") {
      if (!["on_track", "at_risk", "blocked"].includes(payload.ragStatus)) {
        throw argError(`无效的 rag 状态：${payload.ragStatus}（可选 on_track | at_risk | blocked）`, "INVALID_RAG");
      }
    }
    const blockersNote = getStringFlag(flags, "blockers-note");
    if (blockersNote !== undefined) payload.blockersNote = blockersNote;

    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: payload }, `[dry-run 预览] 将保存周报复盘: ${payload.weekKey}`);
      return;
    }
    const res = store.save(payload);
    formatOutput(ctx, { data: res.review }, `已保存周报复盘: ${res.review.weekKey} (${res.review.ragStatus})`);
    return;
  }

  if (sub === "rm") {
    assertMaxPositionals(positionals, 1, "kd review rm <YYYY-Www> --yes");
    const rawWeekKey = positionals[0] || getStringFlag(flags, "week");
    if (!rawWeekKey) throw argError("用法: kd review rm <YYYY-Www> --yes", "MISSING_WEEK");
    const weekKey = sanitizeWeekKey(rawWeekKey);
    if (!ctx.dryRun) requireYes(ctx, "删除周报复盘");
    const existing = store.list().find((r) => r.weekKey === weekKey);
    if (!existing) throw notFoundError(`未找到周报复盘：${weekKey}`, "NOT_FOUND");
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, removed: existing }, `[dry-run 预览] 将删除周报复盘: ${weekKey}`);
      return;
    }
    store.remove({ weekKey });
    formatOutput(ctx, { removed: existing }, `已删除周报复盘: ${weekKey}`);
    return;
  }

  if (sub === "weekly-meeting") {
    const date = getStringFlag(flags, "date");
    if (date !== undefined) {
      validateIsoDateOrEmpty(date, "周会日期");
      if (!date.trim()) throw argError("周会日期不能为空（需为 YYYY-MM-DD）", "INVALID_DATE");
    }
    const dbPath = path.join(ctx.dataDir, "data", "corestudio.db");
    if (!fs.existsSync(dbPath)) {
      throw notFoundError(`未找到数据库：${dbPath}（请先初始化数据或创建需求/版本）`, "DB_NOT_FOUND");
    }
    const res = await runWeeklyScript(ctx.dataDir, { date, dryRun: ctx.dryRun });
    const prefix = ctx.dryRun ? "[dry-run 预览] 周会纪要生成完成" : "周会纪要生成完成";
    formatOutput(ctx, { ...res, dryRun: ctx.dryRun }, res.stdout || prefix);
    return;
  }

  throw argError(`未知 review 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
