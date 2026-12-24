"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {
  createDemandService,
  getDemandSystem,
  getDemandStatus,
  getDemandVersion,
  getDemandMilestone,
  getDemandPriority,
  getDemandParentId,
} = require("../demand-service.js");
const { createMetaDictStore } = require("../meta-dict.js");
const { buildWecomDemandsXlsx } = require("../wecom-sheet-exporter.js");
const { parseWecomSheet } = require("../wecom-sheet-parser.js");
const {
  argError,
  runtimeError,
  parseArgs,
  assertMaxPositionals,
  getStringFlag,
  getListFlag,
  requireYes,
  formatTable,
  formatDetail,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd demand <subcommand> [options]

子命令:
  list    查询需求列表（仅返回需求记录，自动排除计划/随手记/资料等非需求记录）
          [--system <sys>] [--status <st>] [--version <ver>] [--milestone <ms>]
          [--priority <P0|P1|P2>] [--parent <id|none>] [--search <kw>]
          [--subview <all|active|unscheduled>]
  get     查看需求详情（支持完整 ID 或唯一前缀）
          kd demand get <id>
  add     新增需求
          kd demand add --title <标题> [--system <系统>] [--status <状态>]
          [--priority <优先级>] [--version <版本>] [--milestone <里程碑>]
          [--quarter <季度>] [--modules <模块1,模块2>] [--requester <提出人>]
          [--business-side <业务方>] [--acceptance-date <YYYY-MM-DD>]
          [--launch-date <YYYY-MM-DD>] [--remark <备注>] [--detail <正文>]
          [--parent <父需求ID>]
  edit    编辑需求
          kd demand edit <id> [同 add 的可选字段] [--parent <父需求ID|空>] [--clear]
  link    绑定或解绑父需求
          kd demand link <id> --parent <父需求ID>
          kd demand link <id> --clear
  rm      删除需求（自动清空子需求 parent_id 及版本引用，需 --yes）
          kd demand rm <id> --yes
  export  导出需求清单（支持 --csv | --md | --xlsx）
          kd demand export (--csv|--md|--xlsx) [--out <文件路径>] [同 list 筛选参数]
  import-wecom
          从企微智能表格（.xlsx/.csv/.tsv）解析并在单次快照中原子导入需求
          kd demand import-wecom <文件路径> [--system <默认系统>]`;

function renderDemandTable(list) {
  return formatTable(
    [
      { label: "ID", key: "id", maxWidth: 22 },
      { label: "系统", get: (r) => getDemandSystem(r), maxWidth: 12 },
      { label: "优先级", get: (r) => getDemandPriority(r), maxWidth: 6 },
      { label: "状态", get: (r) => getDemandStatus(r), maxWidth: 10 },
      { label: "版本", get: (r) => getDemandVersion(r), maxWidth: 16 },
      { label: "里程碑", get: (r) => getDemandMilestone(r), maxWidth: 16 },
      { label: "父ID", get: (r) => getDemandParentId(r), maxWidth: 16 },
      { label: "标题", key: "title", maxWidth: 42 },
    ],
    list
  );
}

function renderDemandDetail(demand, parent, children) {
  const f = demand.demand_fields || {};
  const lines = [
    formatDetail([
      ["ID", demand.id],
      ["标题", demand.title],
      ["系统", getDemandSystem(demand)],
      ["状态", getDemandStatus(demand)],
      ["优先级", getDemandPriority(demand)],
      ["版本", getDemandVersion(demand)],
      ["里程碑", getDemandMilestone(demand)],
      ["季度", f.wecom_quarter],
      ["模块", f.system_module || f.module],
      ["提出人", f.requester],
      ["业务方", f.business_side || demand.associated_party],
      ["验收时间", f.acceptance_date],
      ["计划上线", f.planned_launch_date || f.expected_launch_date],
      ["父需求", parent ? `${parent.id} (${parent.title})` : getDemandParentId(demand)],
      ["创建时间", [demand.created_at, demand.created_time].filter(Boolean).join(" ")],
      ["更新时间", demand.updated_at],
      ["风险备注", f.wecom_remark || f.remark],
      ["正文说明", f.detail_spec || f.detail],
    ]),
  ];
  if (Array.isArray(children) && children.length) {
    lines.push("", `子需求 (${children.length}):`, renderDemandTable(children));
  }
  return lines.join("\n");
}

function buildPatchFromFlags(flags) {
  const patch = {};
  const title = getStringFlag(flags, "title");
  if (title !== undefined) patch.title = title;
  const system = getStringFlag(flags, "system");
  if (system !== undefined) patch.system = system;
  const status = getStringFlag(flags, "status");
  if (status !== undefined) patch.status = status;
  const priority = getStringFlag(flags, "priority");
  if (priority !== undefined) patch.priority = priority;
  const version = getStringFlag(flags, "version");
  if (version !== undefined) patch.version = version;
  const milestone = getStringFlag(flags, "milestone");
  if (milestone !== undefined) patch.milestone = milestone;
  const quarter = getStringFlag(flags, "quarter");
  if (quarter !== undefined) patch.quarter = quarter;
  const modules = getListFlag(flags, "modules", "module");
  if (modules !== undefined) patch.modules = modules;
  const requester = getStringFlag(flags, "requester");
  if (requester !== undefined) patch.requester = requester;
  const businessSide = getListFlag(flags, "business-side", "businessSide");
  if (businessSide !== undefined) patch.business_side = businessSide;
  const acceptanceDate = getStringFlag(flags, "acceptance-date", "acceptanceDate", "uat-date");
  if (acceptanceDate !== undefined) patch.acceptance_date = acceptanceDate;
  const launchDate = getStringFlag(flags, "launch-date", "planned-launch-date", "launchDate");
  if (launchDate !== undefined) patch.planned_launch_date = launchDate;
  const remark = getStringFlag(flags, "remark");
  if (remark !== undefined) patch.remark = remark;
  const detail = getStringFlag(flags, "detail");
  if (detail !== undefined) patch.detail = detail;
  if (flags.clear) {
    patch.parent_id = "";
  } else {
    const parent = getStringFlag(flags, "parent", "parent-id");
    if (parent !== undefined) patch.parent_id = parent;
  }
  return patch;
}

module.exports = async function handleDemand(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const service = createDemandService(ctx.dataDir);
  const parseOpts = sub === "rm" ? { allowedFlags: [] } : {};
  const { positionals, flags } = parseArgs(argv.slice(1), ["clear", "csv", "md", "xlsx"], parseOpts);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "list") {
    const res = service.listDemands({
      system: getStringFlag(flags, "system"),
      status: getStringFlag(flags, "status"),
      version: getStringFlag(flags, "version"),
      milestone: getStringFlag(flags, "milestone"),
      priority: getStringFlag(flags, "priority"),
      parent: getStringFlag(flags, "parent"),
      search: getStringFlag(flags, "search"),
      subview: getStringFlag(flags, "subview") || "all",
    });
    formatOutput(ctx, res, renderDemandTable(res.data));
    return;
  }

  if (sub === "get") {
    const id = positionals[0];
    if (!id) throw argError("请提供需求 ID：kd demand get <id>", "MISSING_ID");
    const res = service.getDemand(id);
    formatOutput(ctx, res, renderDemandDetail(res.data, res.parent, res.children));
    return;
  }

  if (sub === "add") {
    const patch = buildPatchFromFlags(flags);
    if (!patch.title && positionals[0]) patch.title = positionals.join(" ");
    const res = service.addDemand(patch, { dryRun: ctx.dryRun });
    const prefix = ctx.dryRun ? "[dry-run 预览] 将创建需求" : "已创建需求";
    formatOutput(ctx, res, `${prefix}: ${res.data.id} | ${res.data.title}`);
    return;
  }

  if (sub === "edit") {
    const id = positionals[0];
    if (!id) throw argError("请提供需求 ID：kd demand edit <id> [options]", "MISSING_ID");
    const patch = buildPatchFromFlags(flags);
    if (!Object.keys(patch).length) {
      throw argError("请至少提供一个需要修改的字段", "EMPTY_PATCH");
    }
    const res = service.editDemand(id, patch, { dryRun: ctx.dryRun });
    const prefix = ctx.dryRun ? "[dry-run 预览] 将更新需求" : "已更新需求";
    formatOutput(ctx, res, `${prefix}: ${res.data.id} | ${res.data.title}`);
    return;
  }

  if (sub === "link") {
    const id = positionals[0];
    if (!id) throw argError("请提供需求 ID：kd demand link <id> (--parent <pid> | --clear)", "MISSING_ID");
    const parentId = flags.clear ? "" : getStringFlag(flags, "parent", "parent-id") ?? positionals[1];
    if (!flags.clear && parentId === undefined) {
      throw argError("请指定 --parent <父需求ID> 或 --clear 解绑", "MISSING_PARENT");
    }
    const res = service.linkDemandParent(id, parentId, { dryRun: ctx.dryRun });
    const actionText = parentId ? `绑定父需求 ${res.data.demand_fields.parent_id}` : "解除父需求绑定";
    const prefix = ctx.dryRun ? `[dry-run 预览] 将${actionText}` : `已${actionText}`;
    formatOutput(ctx, res, `${prefix}: ${res.data.id}`);
    return;
  }

  if (sub === "rm") {
    assertMaxPositionals(positionals, 1, "kd demand rm <id> --yes");
    const id = positionals[0];
    if (!id) throw argError("请提供需求 ID：kd demand rm <id> --yes", "MISSING_ID");
    if (!ctx.dryRun) requireYes(ctx, "删除需求");
    const res = service.removeDemand(id, { dryRun: ctx.dryRun });
    const childNote = res.clearedChildIds.length ? `（已清空 ${res.clearedChildIds.length} 条子需求的 parent_id）` : "";
    const prefix = ctx.dryRun ? "[dry-run 预览] 将删除需求" : "已删除需求";
    formatOutput(ctx, res, `${prefix}: ${res.removed.id} | ${res.removed.title}${childNote}`);
    return;
  }

  if (sub === "export") {
    const selectedFormats = ["xlsx", "csv", "md"].filter((k) => Boolean(flags[k]));
    if (!selectedFormats.length) {
      throw argError("请指定导出格式：--csv、--md 或 --xlsx", "MISSING_FORMAT");
    }
    if (selectedFormats.length > 1) {
      throw argError(`只能选择一种导出格式，收到：${selectedFormats.map((f) => "--" + f).join(", ")}`, "CONFLICTING_FORMAT");
    }
    const fmt = selectedFormats[0];
    const listRes = service.listDemands({
      system: getStringFlag(flags, "system"),
      status: getStringFlag(flags, "status"),
      version: getStringFlag(flags, "version"),
      milestone: getStringFlag(flags, "milestone"),
      priority: getStringFlag(flags, "priority"),
      parent: getStringFlag(flags, "parent"),
      search: getStringFlag(flags, "search"),
      subview: getStringFlag(flags, "subview") || "all",
    });
    const demands = listRes.data;
    const outArg = getStringFlag(flags, "out", "output");

    if (fmt === "xlsx") {
      const metaDict = createMetaDictStore(ctx.dataDir).load();
      const exported = buildWecomDemandsXlsx({
        demands,
        metaDict,
        systemLabel: getStringFlag(flags, "system") || "",
      });
      const outPath = path.resolve(outArg || exported.fileName);
      if (ctx.dryRun) {
        formatOutput(
          ctx,
          { dryRun: true, format: "xlsx", count: exported.count, outPath },
          `[dry-run 预览] 将导出 ${exported.count} 条需求至 ${outPath}`
        );
        return;
      }
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, Buffer.from(exported.base64, "base64"));
      formatOutput(
        ctx,
        { format: "xlsx", count: exported.count, outPath, fileName: path.basename(outPath) },
        `已导出 ${exported.count} 条需求至 ${outPath}`
      );
      return;
    }

    const escapeCsv = (val) => {
      const s = String(val ?? "");
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    let textContent = "";
    if (fmt === "csv") {
      const headers = ["ID", "标题", "系统", "优先级", "状态", "版本", "里程碑", "验收时间", "计划上线", "父需求ID", "备注"];
      const rows = [headers.join(",")];
      for (const r of demands) {
        const f = r.demand_fields || {};
        rows.push(
          [
            r.id,
            r.title,
            getDemandSystem(r),
            getDemandPriority(r),
            getDemandStatus(r),
            getDemandVersion(r),
            getDemandMilestone(r),
            f.acceptance_date || "",
            f.planned_launch_date || f.expected_launch_date || "",
            getDemandParentId(r),
            f.wecom_remark || f.remark || "",
          ]
            .map(escapeCsv)
            .join(",")
        );
      }
      textContent = "\uFEFF" + rows.join("\n") + "\n";
    } else {
      const escMd = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
      const rows = [
        "| ID | 系统 | 优先级 | 状态 | 版本 | 里程碑 | 标题 |",
        "| --- | --- | --- | --- | --- | --- | --- |",
      ];
      for (const r of demands) {
        rows.push(
          `| ${escMd(r.id)} | ${escMd(getDemandSystem(r))} | ${escMd(getDemandPriority(r))} | ${escMd(getDemandStatus(r))} | ${escMd(getDemandVersion(r))} | ${escMd(getDemandMilestone(r))} | ${escMd(r.title)} |`
        );
      }
      textContent = rows.join("\n") + "\n";
    }

    if (outArg) {
      const outPath = path.resolve(outArg);
      if (ctx.dryRun) {
        formatOutput(
          ctx,
          { dryRun: true, format: fmt, count: demands.length, outPath },
          `[dry-run 预览] 将导出 ${demands.length} 条需求至 ${outPath}`
        );
        return;
      }
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, textContent, "utf8");
      formatOutput(ctx, { format: fmt, count: demands.length, outPath }, `已导出 ${demands.length} 条需求至 ${outPath}`);
      return;
    }

    formatOutput(ctx, { format: fmt, count: demands.length, content: textContent }, textContent.trimEnd());
    return;
  }

  if (sub === "import-wecom") {
    const fileArg = positionals[0] || getStringFlag(flags, "file");
    if (!fileArg) {
      throw argError("用法: kd demand import-wecom <文件路径>", "MISSING_FILE");
    }
    const resolved = path.resolve(fileArg);
    if (!fs.existsSync(resolved)) {
      throw argError(`文件不存在：${resolved}`, "FILE_NOT_FOUND");
    }
    let base64;
    try {
      base64 = fs.readFileSync(resolved).toString("base64");
    } catch (err) {
      throw runtimeError(`读取导入文件失败：${err.message}`, "FILE_READ_FAILED");
    }
    const parsed = parseWecomSheet({ base64, fileName: path.basename(resolved) });
    const parsedDemands = Array.isArray(parsed.demands) ? parsed.demands : [];
    const overrideSys = getStringFlag(flags, "system");

    const items = parsedDemands.map((d) => ({
      title: d.title,
      detail: d.detail || "",
      system: overrideSys || d.system || "智链平台",
      status: d.status || "规划中",
      priority: d.priority || "P1",
      version: d.versionNo || "",
      milestone: d.milestone || "",
      quarter: d.quarter || "",
      modules: Array.isArray(d.modules) ? d.modules : [],
      acceptance_date: d.acceptanceDate || "",
      planned_launch_date: d.releaseDate || "",
      remark: d.remark || "",
    }));

    const res = service.importDemands(items, { dryRun: ctx.dryRun });
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        {
          dryRun: true,
          sourceFile: resolved,
          parsedCount: parsedDemands.length,
          toCreateCount: res.toCreateCount,
          skippedCount: res.skippedCount,
          toCreate: res.toCreate,
        },
        `[dry-run 预览] 解析 ${parsedDemands.length} 条需求：拟新增 ${res.toCreateCount} 条，跳过重复 ${res.skippedCount} 条`
      );
      return;
    }

    formatOutput(
      ctx,
      {
        sourceFile: resolved,
        parsedCount: parsedDemands.length,
        createdCount: res.createdCount,
        skippedCount: res.skippedCount,
        created: res.created,
      },
      `导入完成：解析 ${parsedDemands.length} 条，新增 ${res.createdCount} 条，跳过重复 ${res.skippedCount} 条`
    );
    return;
  }

  throw argError(`未知 demand 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
