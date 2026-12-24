"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createVersionService } = require("../version-service.js");
const { validateIsoDateOrEmpty } = require("../demand-service.js");
const { createReleaseService } = require("../release-service.js");
const {
  createReleaseSummaryStore,
  buildLocalFallbackSummary,
  buildVersionSummaryKey,
  computeDemandSignature,
} = require("../release-summary.js");
const PLUGIN_ROOT = path.resolve(__dirname, "../..");
const {
  argError,
  parseArgs,
  assertMaxPositionals,
  getStringFlag,
  getListFlag,
  requireYes,
  formatTable,
  formatDetail,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd version <subcommand> [options]

子命令:
  list    查询版本列表 [--system <系统>] [--status <状态>] [--search <关键词>]
  get     查看版本详情（含关联需求） kd version get <id|version_no>
  add     新增版本
          kd version add --version-no <版本号> [--system <系统>] [--status <状态>]
          [--dispatch-date <日期>] [--dev-date <日期>] [--sit-date <日期>]
          [--uat-date <日期>] [--launch-date <日期>] [--summary <备注>]
          [--demands <id1,id2>] [--uat-manual] [--launch-manual]
  edit    编辑版本
          kd version edit <id|version_no> [同 add 的可选字段] [--no-uat-manual] [--no-launch-manual]
  rm      删除版本（同步清理关联需求的该版本引用，需 --yes）
          kd version rm <id|version_no> --yes
  docs    生成版本发版资料包（发版公告/需求清单/验收报告 + zip）
          kd version docs <id|version_no> [--out <输出目录>] [--release-date <YYYY-MM-DD>] [--unpack]
  summary 查看、生成或设置版本交付总结（手工 --set 默认受保护，仅显式 --refresh 可覆盖）
          kd version summary <id|version_no> [--set <总结文本>] [--refresh]`;

function renderVersionTable(list) {
  return formatTable(
    [
      { label: "ID", key: "id", maxWidth: 24 },
      { label: "版本号", key: "version_no", maxWidth: 20 },
      { label: "系统", key: "system", maxWidth: 12 },
      { label: "状态", key: "status", maxWidth: 10 },
      { label: "关联需求", key: "linkedDemandCount", maxWidth: 8 },
      { label: "UAT时间", key: "effectiveUatDate", maxWidth: 12 },
      { label: "发版时间", key: "effectiveLaunchDate", maxWidth: 12 },
    ],
    list
  );
}

function renderVersionDetail(version, linkedDemands) {
  const f = version.fields || {};
  const lines = [
    formatDetail([
      ["ID", version.id],
      ["版本号", version.version_no],
      ["系统", version.system],
      ["状态", version.status],
      ["关联需求数", version.linkedDemandCount],
      ["派单/评审", version.effectiveDispatchDate || f.dispatch_date || f.review_time],
      ["开发开始", version.effectiveDevDate || f.dev_date || f.dev_start_time],
      ["SIT 测试", version.effectiveSitDate || f.sit_date || f.sit_test_time],
      ["UAT 验收", `${version.effectiveUatDate || "-"}${version.uatManual ? " (手动)" : ""}`],
      ["计划发版", `${version.effectiveLaunchDate || "-"}${version.launchManual ? " (手动)" : ""}`],
      ["版本说明", f.summary],
      ["创建时间", version.created_at],
      ["更新时间", version.updated_at],
    ]),
  ];
  if (Array.isArray(linkedDemands) && linkedDemands.length) {
    lines.push(
      "",
      `关联需求 (${linkedDemands.length}):`,
      formatTable(
        [
          { label: "ID", key: "id", maxWidth: 22 },
          { label: "优先级", key: "priority", maxWidth: 6 },
          { label: "状态", key: "status", maxWidth: 10 },
          { label: "标题", key: "title", maxWidth: 44 },
        ],
        linkedDemands
      )
    );
  }
  return lines.join("\n");
}

function buildVersionPatch(flags) {
  const patch = {};
  const versionNo = getStringFlag(flags, "version-no", "versionNo", "no");
  if (versionNo !== undefined) patch.version_no = versionNo;
  const system = getStringFlag(flags, "system");
  if (system !== undefined) patch.system = system;
  const status = getStringFlag(flags, "status");
  if (status !== undefined) patch.status = status;
  const dispatchDate = getStringFlag(flags, "dispatch-date", "dispatchDate", "review-date");
  if (dispatchDate !== undefined) patch.dispatchDate = dispatchDate;
  const devDate = getStringFlag(flags, "dev-date", "devDate");
  if (devDate !== undefined) patch.devDate = devDate;
  const sitDate = getStringFlag(flags, "sit-date", "sitDate");
  if (sitDate !== undefined) patch.sitDate = sitDate;
  const uatDate = getStringFlag(flags, "uat-date", "acceptance-date", "uatDate");
  if (uatDate !== undefined) patch.uatDate = uatDate;
  const launchDate = getStringFlag(flags, "launch-date", "launchDate");
  if (launchDate !== undefined) patch.launchDate = launchDate;
  const summary = getStringFlag(flags, "summary", "note");
  if (summary !== undefined) patch.summary = summary;
  const demands = getListFlag(flags, "demands", "demand");
  if (demands !== undefined) patch.linkedDemandIds = demands;
  if (flags["uat-manual"] !== undefined) patch.uatManual = Boolean(flags["uat-manual"]);
  if (flags["launch-manual"] !== undefined) patch.launchManual = Boolean(flags["launch-manual"]);
  return patch;
}

module.exports = async function handleVersion(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const service = createVersionService(ctx.dataDir);
  const parseOpts = sub === "rm" ? { allowedFlags: [] } : {};
  const { positionals, flags } = parseArgs(argv.slice(1), ["uat-manual", "launch-manual", "unpack", "refresh"], parseOpts);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "list") {
    const res = service.listVersions({
      system: getStringFlag(flags, "system"),
      status: getStringFlag(flags, "status"),
      search: getStringFlag(flags, "search"),
    });
    formatOutput(ctx, res, renderVersionTable(res.data));
    return;
  }

  if (sub === "get") {
    const id = positionals[0];
    if (!id) throw argError("请提供版本 ID 或版本号：kd version get <id|version_no>", "MISSING_ID");
    const res = service.getVersion(id);
    formatOutput(ctx, res, renderVersionDetail(res.data, res.linkedDemands));
    return;
  }

  if (sub === "add") {
    const patch = buildVersionPatch(flags);
    if (!patch.version_no && positionals[0]) patch.version_no = positionals[0];
    const res = service.addVersion(patch, { dryRun: ctx.dryRun });
    const prefix = ctx.dryRun ? "[dry-run 预览] 将创建版本" : "已创建版本";
    formatOutput(ctx, res, `${prefix}: ${res.data.id} | ${res.data.version_no}`);
    return;
  }

  if (sub === "edit") {
    const id = positionals[0];
    if (!id) throw argError("请提供版本 ID 或版本号：kd version edit <id|version_no> [options]", "MISSING_ID");
    const patch = buildVersionPatch(flags);
    if (!Object.keys(patch).length) {
      throw argError("请至少提供一个需要修改的字段", "EMPTY_PATCH");
    }
    const res = service.editVersion(id, patch, { dryRun: ctx.dryRun });
    const prefix = ctx.dryRun ? "[dry-run 预览] 将更新版本" : "已更新版本";
    formatOutput(ctx, res, `${prefix}: ${res.data.id} | ${res.data.version_no}`);
    return;
  }

  if (sub === "rm") {
    assertMaxPositionals(positionals, 1, "kd version rm <id|version_no> --yes");
    const id = positionals[0];
    if (!id) throw argError("请提供版本 ID 或版本号：kd version rm <id|version_no> --yes", "MISSING_ID");
    if (!ctx.dryRun) requireYes(ctx, "删除版本");
    const res = service.removeVersion(id, { dryRun: ctx.dryRun });
    const prefix = ctx.dryRun ? "[dry-run 预览] 将删除版本" : "已删除版本";
    formatOutput(ctx, res, `${prefix}: ${res.removed.id} | ${res.removed.version_no}`);
    return;
  }

  if (sub === "docs") {
    const id = positionals[0];
    if (!id) throw argError("用法: kd version docs <id|version_no> [--out <目录>] [--unpack]", "MISSING_ID");
    const explicitDate = getStringFlag(flags, "release-date");
    if (explicitDate !== undefined) validateIsoDateOrEmpty(explicitDate, "发版日期");
    const verRes = service.getVersion(id);
    const ver = verRes.data;
    const linked = verRes.linkedDemands || [];
    const outDir = path.resolve(getStringFlag(flags, "out", "output") || process.cwd());
    const releaseDateText = explicitDate || ver.effectiveLaunchDate || "";
    let releaseWeekdayText = "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(releaseDateText)) {
      const days = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
      const d = new Date(releaseDateText + "T00:00:00");
      if (!Number.isNaN(d.getTime())) releaseWeekdayText = days[d.getDay()];
    }
    const updateItems = linked.map((d) => d.title).filter(Boolean);
    const releaseService = createReleaseService(PLUGIN_ROOT);
    const bundle = releaseService.createDocuments({
      releaseSystemName: ver.system,
      releaseVersionNo: ver.version_no,
      updateItems,
      releaseDateText,
      releaseWeekdayText,
      announcementDescription: getStringFlag(flags, "announcement") || "",
    });

    const zipPath = path.join(outDir, bundle.zipFile.name);
    const unpackedPaths = flags.unpack ? bundle.files.map((f) => path.join(outDir, f.name)) : [];

    if (ctx.dryRun) {
      formatOutput(
        ctx,
        {
          dryRun: true,
          version: ver.version_no,
          zipPath,
          files: bundle.files.map((f) => f.name),
          unpackedPaths,
        },
        `[dry-run 预览] 将生成发版资料包: ${zipPath} (包含 ${bundle.files.length} 份文档)`
      );
      return;
    }

    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(zipPath, Buffer.from(bundle.zipFile.base64, "base64"));
    if (flags.unpack) {
      for (const f of bundle.files) {
        fs.writeFileSync(path.join(outDir, f.name), Buffer.from(f.base64, "base64"));
      }
    }
    formatOutput(
      ctx,
      {
        version: ver.version_no,
        zipPath,
        files: bundle.files.map((f) => f.name),
        unpackedPaths,
      },
      `已生成发版资料包: ${zipPath} (包含 ${bundle.files.map((f) => f.name).join("、")})`
    );
    return;
  }

  if (sub === "summary") {
    const id = positionals[0];
    if (!id) throw argError("用法: kd version summary <id|version_no> [--set <文本>] [--refresh]", "MISSING_ID");
    const verRes = service.getVersion(id);
    const ver = verRes.data;
    const linked = verRes.linkedDemands || [];
    const summaryStore = createReleaseSummaryStore(ctx.dataDir);
    const versionKey = buildVersionSummaryKey(ver.system, ver.version_no, ver.id);
    const signature = computeDemandSignature(linked);
    const manualSet = getStringFlag(flags, "set");

    if (manualSet !== undefined) {
      if (!manualSet.trim()) {
        throw argError("手工版本总结不能为空（--set）", "EMPTY_SUMMARY");
      }
      if (ctx.dryRun) {
        formatOutput(
          ctx,
          { dryRun: true, versionKey, signature, summary: manualSet.trim(), engine: "manual" },
          `[dry-run 预览] 将保存手工版本总结 (${ver.version_no}): ${manualSet.trim()}`
        );
        return;
      }
      const saved = summaryStore.saveEntry(versionKey, {
        summary: manualSet.trim(),
        signature,
        engine: "manual",
      });
      formatOutput(ctx, { versionKey, data: saved }, `已保存版本总结 (${ver.version_no}): ${saved.summary}`);
      return;
    }

    const all = summaryStore.loadAll();
    // Strictly key by system::normalizedVersionBody to prevent cross-system cache bleed.
    const cached = all[versionKey] || null;
    if (cached && cached.summary && !flags.refresh) {
      if (cached.engine === "manual" || cached.signature === signature) {
        formatOutput(
          ctx,
          {
            ...(ctx.dryRun ? { dryRun: true } : {}),
            versionKey,
            cached: true,
            manualProtected: cached.engine === "manual",
            data: cached,
          },
          `${ctx.dryRun ? "[dry-run 预览] " : ""}${ver.version_no}: ${cached.summary}`
        );
        return;
      }
    }

    const generated = buildLocalFallbackSummary(linked);
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        { dryRun: true, versionKey, signature, summary: generated, engine: "local-fallback" },
        `[dry-run 预览] 将生成版本总结 (${ver.version_no}): ${generated}`
      );
      return;
    }
    const saved = summaryStore.saveEntry(
      versionKey,
      {
        summary: generated,
        signature,
        engine: "local-fallback",
      },
      { preserveManual: true, force: Boolean(flags.refresh) }
    );
    if (saved && saved.preservedManual) {
      const cleanManual = {
        summary: saved.summary,
        signature: saved.signature,
        engine: saved.engine,
        updatedAt: saved.updatedAt,
      };
      formatOutput(
        ctx,
        { versionKey, cached: true, manualProtected: true, data: cleanManual },
        `${ver.version_no}: ${cleanManual.summary}`
      );
      return;
    }
    formatOutput(ctx, { versionKey, cached: false, data: saved }, `${ver.version_no}: ${saved.summary}`);
    return;
  }

  throw argError(`未知 version 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
