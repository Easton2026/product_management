"use strict";

const fs = require("node:fs");
const { createMetaDictStore } = require("../meta-dict.js");
const { argError, runtimeError, parseArgs, getStringFlag, getListFlag, formatDetail, formatOutput } = require("./format.js");

const HELP = `用法: kd dict <subcommand> [options]

子命令:
  get     查看元数据字典（系统、业务方、模块、里程碑）
  set     更新元数据字典
          [--systems <sys1,sys2>] [--stakeholders <s1,s2>]
          [--modules <m1,m2>] [--milestones <ms1,ms2>]
          [--file <json文件路径>] [--payload <json字符串>]`;

module.exports = async function handleDict(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const store = createMetaDictStore(ctx.dataDir);
  const { flags } = parseArgs(argv.slice(1));
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "get") {
    const data = store.load();
    const human = formatDetail([
      ["配置文件", data.filePath],
      ["系统列表", data.systems.map((s) => `${s.id}(${s.label})`).join("、") || "(未配置)"],
      ["业务方", data.stakeholders.join("、") || "(空)"],
      ["模块数", data.modules.length],
      ["里程碑数", data.milestones.length],
    ]);
    formatOutput(ctx, { data }, human);
    return;
  }

  if (sub === "set") {
    let input = {};
    const filePath = getStringFlag(flags, "file");
    const payloadRaw = getStringFlag(flags, "payload");
    if (filePath !== undefined) {
      if (!fs.existsSync(filePath)) {
        throw argError(`配置文件不存在：${filePath}`, "FILE_NOT_FOUND");
      }
      let raw;
      try {
        raw = fs.readFileSync(filePath, "utf8");
      } catch (err) {
        throw runtimeError(`读取配置文件失败：${err.message}`, "FILE_READ_FAILED");
      }
      try {
        input = JSON.parse(raw);
      } catch (err) {
        throw argError(`JSON 文件解析失败：${err.message}`, "INVALID_JSON");
      }
    } else if (payloadRaw !== undefined) {
      try {
        input = JSON.parse(payloadRaw);
      } catch (err) {
        throw argError(`--payload JSON 解析失败：${err.message}`, "INVALID_JSON");
      }
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw argError("元数据字典配置必须为 JSON 对象", "INVALID_PAYLOAD");
    }

    const systems = getListFlag(flags, "systems");
    if (systems !== undefined) input.systems = systems;
    const stakeholders = getListFlag(flags, "stakeholders");
    if (stakeholders !== undefined) input.stakeholders = stakeholders;
    const modules = getListFlag(flags, "modules");
    if (modules !== undefined) input.modules = modules;
    const milestones = getListFlag(flags, "milestones");
    if (milestones !== undefined) input.milestones = milestones;

    if (!Object.keys(input).length) {
      throw argError("请至少提供一个要更新的字典字段（--systems / --stakeholders / --modules / --milestones / --file / --payload）", "EMPTY_PATCH");
    }

    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, input }, `[dry-run 预览] 将更新元数据字典：${Object.keys(input).join(", ")}`);
      return;
    }

    const saved = store.save(input);
    formatOutput(ctx, { data: saved }, `已更新元数据字典：${saved.filePath}`);
    return;
  }

  throw argError(`未知 dict 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
