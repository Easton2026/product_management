"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createRoadmapStore } = require("../roadmap-store.js");
const {
  argError,
  parseArgs,
  assertMaxPositionals,
  getStringFlag,
  getListFlag,
  requireYes,
  resolvePrefix,
  formatTable,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd roadmap <subcommand> [options]

子命令:
  list    查看规划文档列表 [--system <系统>] [--year <YYYY>]
  add     导入 HTML 规划文档
          kd roadmap add <html文件路径> [--title <标题>] [--system <系统>]
          [--year <YYYY>] [--summary <摘要>] [--tags <标签1,标签2>]
  edit    编辑规划文档元数据或替换 HTML
          kd roadmap edit <id> [--title <标题>] [--system <系统>] [--year <YYYY>]
          [--summary <摘要>] [--tags <标签1,标签2>] [--file <新HTML路径>]
  sync    从源 HTML 文件重新同步内容
          kd roadmap sync <id> [--file <源文件路径>]
  rm      删除规划文档（需 --yes）
          kd roadmap rm <id> --yes`;

function renderRoadmapTable(list) {
  return formatTable(
    [
      { label: "ID", key: "id", maxWidth: 24 },
      { label: "系统", key: "system", maxWidth: 12 },
      { label: "年度", key: "year", maxWidth: 6 },
      { label: "标题", key: "title", maxWidth: 36 },
      { label: "源文件", get: (r) => (r.hasSourceFile ? "可用" : r.sourcePath ? "缺失" : "-"), maxWidth: 8 },
      { label: "更新时间", get: (r) => String(r.updatedAt || "").slice(0, 10), maxWidth: 12 },
    ],
    list
  );
}

function validateHtmlInputFile(filePath) {
  const resolved = path.resolve(String(filePath || "").trim());
  const ext = path.extname(resolved).toLowerCase();
  if (ext !== ".html" && ext !== ".htm") {
    throw argError(`仅支持 .html 或 .htm 规划文件：${resolved}`, "INVALID_FILE_TYPE");
  }
  if (!fs.existsSync(resolved)) {
    throw argError(`文件不存在：${resolved}`, "FILE_NOT_FOUND");
  }
  if (!fs.statSync(resolved).isFile()) {
    throw argError(`指定路径不是文件：${resolved}`, "INVALID_FILE");
  }
  return resolved;
}

module.exports = async function handleRoadmap(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const store = createRoadmapStore(ctx.dataDir);
  const parseOpts = sub === "rm" ? { allowedFlags: [] } : {};
  const { positionals, flags } = parseArgs(argv.slice(1), [], parseOpts);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "list") {
    let list = store.list();
    const system = getStringFlag(flags, "system");
    const year = getStringFlag(flags, "year");
    if (system) list = list.filter((r) => String(r.system || "") === system);
    if (year) list = list.filter((r) => String(r.year || "") === year);
    formatOutput(ctx, { data: list, total: list.length }, renderRoadmapTable(list));
    return;
  }

  if (sub === "add") {
    const sourcePath = String(getStringFlag(flags, "file", "source") || positionals[0] || "").trim();
    const html = String(getStringFlag(flags, "html") || "").trim();
    if (!sourcePath && !html) {
      throw argError("请提供 HTML 文件路径或非空 --html 内容：kd roadmap add <html文件路径>", "MISSING_SOURCE");
    }
    const resolvedSource = sourcePath ? validateHtmlInputFile(sourcePath) : "";
    const payload = {
      sourcePath: resolvedSource,
      html,
      title: getStringFlag(flags, "title"),
      system: getStringFlag(flags, "system"),
      year: getStringFlag(flags, "year"),
      summary: getStringFlag(flags, "summary"),
      tags: getListFlag(flags, "tags"),
    };
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        { dryRun: true, preview: payload },
        `[dry-run 预览] 将导入规划文档: ${payload.title || resolvedSource}`
      );
      return;
    }
    const res = store.create(payload);
    formatOutput(ctx, { data: res.roadmap }, `已导入规划文档: ${res.roadmap.id} | ${res.roadmap.title}`);
    return;
  }

  if (sub === "edit") {
    const id = positionals[0];
    if (!id) throw argError("用法: kd roadmap edit <id> [options]", "MISSING_ID");
    const target = resolvePrefix(store.list(), id, (r) => String(r.id), "规划文档");
    const patch = { id: target.id };
    const title = getStringFlag(flags, "title");
    if (title !== undefined) patch.title = title;
    const system = getStringFlag(flags, "system");
    if (system !== undefined) patch.system = system;
    const year = getStringFlag(flags, "year");
    if (year !== undefined) patch.year = year;
    const summary = getStringFlag(flags, "summary");
    if (summary !== undefined) patch.summary = summary;
    const tags = getListFlag(flags, "tags");
    if (tags !== undefined) patch.tags = tags;
    const file = getStringFlag(flags, "file", "source");
    if (file !== undefined) {
      const resolved = validateHtmlInputFile(file);
      patch.html = fs.readFileSync(resolved, "utf8");
      patch.sourcePath = resolved;
    }
    if (Object.keys(patch).length <= 1) {
      throw argError("请至少提供一个要修改的字段", "EMPTY_PATCH");
    }
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: patch }, `[dry-run 预览] 将更新规划文档: ${target.id}`);
      return;
    }
    const res = store.update(patch);
    formatOutput(ctx, { data: res.roadmap }, `已更新规划文档: ${res.roadmap.id} | ${res.roadmap.title}`);
    return;
  }

  if (sub === "sync") {
    const id = positionals[0];
    if (!id) throw argError("用法: kd roadmap sync <id> [--file <源文件路径>]", "MISSING_ID");
    const target = resolvePrefix(store.list(), id, (r) => String(r.id), "规划文档");
    const rawSource = getStringFlag(flags, "file", "source") || target.sourcePath;
    if (!rawSource) throw argError("该规划文档未绑定源文件路径，请通过 --file 指定", "MISSING_SOURCE");
    const resolvedSource = validateHtmlInputFile(rawSource);
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        { dryRun: true, id: target.id, sourcePath: resolvedSource },
        `[dry-run 预览] 将从 ${resolvedSource} 同步规划文档 ${target.id}`
      );
      return;
    }
    const res = store.syncFromSource({ id: target.id, sourcePath: resolvedSource });
    formatOutput(ctx, { data: res.roadmap }, `已同步规划文档: ${res.roadmap.id} (${res.roadmap.sizeBytes} bytes)`);
    return;
  }

  if (sub === "rm") {
    assertMaxPositionals(positionals, 1, "kd roadmap rm <id> --yes");
    const id = positionals[0];
    if (!id) throw argError("用法: kd roadmap rm <id> --yes", "MISSING_ID");
    if (!ctx.dryRun) requireYes(ctx, "删除规划文档");
    const target = resolvePrefix(store.list(), id, (r) => String(r.id), "规划文档");
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, removed: target }, `[dry-run 预览] 将删除规划文档: ${target.id} | ${target.title}`);
      return;
    }
    store.remove({ id: target.id });
    formatOutput(ctx, { removed: target }, `已删除规划文档: ${target.id} | ${target.title}`);
    return;
  }

  throw argError(`未知 roadmap 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
