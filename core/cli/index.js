"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {
  argError,
  resolveDataDir,
  parseBoolLiteral,
  assignBoolFlag,
  parseArgs,
  getStringFlag,
  formatError,
  formatOutput,
} = require("./format.js");
const { createPzService } = require("../pz-service.js");

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../package.json"), "utf8"));

const HELP_TEXT = `Korin Desk CLI (kd) v${pkg.version}

用法:
  kd <command> <subcommand> [options]

核心命令:
  status      查看数据目录、SQLite 路径、各实体计数、运行环境与能力诊断
  demand      需求管理 (list | get | add | edit | rm | link | export | import-wecom)
  version     版本管理 (list | get | add | edit | rm | docs | summary)
  task        本地任务管理 (list | get | add | add-sub | edit | move | done | undo | block | meeting | materials | link | rm | adopt-assigned)
  progress    任务进展记录 (list | add | rm)
  goal        个人目标与季度里程碑 (list | save | publish | rm | milestone-rm)
  pz          PlanZeal 同步与协作 (whoami | tasks | assigned | push | pull | stage | reconcile | convert-to-local)
  dict        元数据字典配置 (get | set)
  roadmap     规划文档管理 (list | add | edit | sync | rm)
  review      周报复盘与周会纪要 (list | save | rm | weekly-meeting)
  notify      企微群机器人 Webhook 配置与通知发送 (config | send)

全局选项:
  --json              输出单个稳定 JSON 对象
  --data-dir <path>   指定数据目录（优先级：--data-dir > KORIN_DESK_DATA_DIR > $DSH_HOME/korin-desk > ~/.dsh/korin-desk）
  --dry-run           写操作离线预览，不初始化或修改数据目录、输出文件与远端状态
  --yes               确认执行破坏性操作（仅接受独立 --yes，不可写作 --yes=true / --yes false）
  --                  参数终止符：其后所有内容均按位置参数原样传递
  -h, --help          显示帮助信息
  -v, --version       显示版本号（仅顶层生效）

退出码:
  0  成功
  1  运行时/外部失败、快照冲突或部分完成
  2  参数错误、非法布尔值、未知危险参数、输入文件不存在或未确认破坏性操作
  3  业务目标不存在、ID/版本号前缀歧义或数据库未初始化`;

const COMMAND_HANDLERS = {
  status: () => require("./status.js"),
  demand: () => require("./demand.js"),
  version: () => require("./version.js"),
  task: () => require("./task.js"),
  progress: () => require("./progress.js"),
  goal: () => require("./goal.js"),
  pz: () => require("./pz.js"),
  dict: () => require("./dict.js"),
  roadmap: () => require("./roadmap.js"),
  review: () => require("./review.js"),
  notify: () => require("./notify.js"),
};

/**
 * Scan argv before the first standalone `--` only to detect if `--json` was requested
 * for early error formatting.
 */
function detectEarlyJsonFlag(argv) {
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--") break;
    if (token === "--json") {
      json = true;
    } else if (token.startsWith("--json=")) {
      const val = token.slice("--json=".length).trim().toLowerCase();
      if (val === "true") json = true;
      else if (val === "false") json = false;
    } else if (token === "--no-json") {
      json = false;
    }
  }
  return json;
}

function extractGlobalFlags(argv) {
  const bools = {};
  let dataDir = undefined;
  const rest = [];
  let stopFlags = false;

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (stopFlags) {
      rest.push(token);
      continue;
    }
    if (token === "--") {
      stopFlags = true;
      rest.push(token);
      continue;
    }

    if (token === "--json") {
      assignBoolFlag(bools, "json", true, "json");
      continue;
    }
    if (token === "--no-json") {
      assignBoolFlag(bools, "json", false, "json");
      continue;
    }
    if (token.startsWith("--json=")) {
      assignBoolFlag(bools, "json", parseBoolLiteral(token.slice("--json=".length), "json"), "json");
      continue;
    }

    if (token === "--dry-run") {
      assignBoolFlag(bools, "dry-run", true, "dry-run");
      continue;
    }
    if (token === "--no-dry-run") {
      assignBoolFlag(bools, "dry-run", false, "dry-run");
      continue;
    }
    if (token.startsWith("--dry-run=")) {
      assignBoolFlag(bools, "dry-run", parseBoolLiteral(token.slice("--dry-run=".length), "dry-run"), "dry-run");
      continue;
    }

    if (token === "--yes") {
      const next = argv[i + 1];
      if (next !== undefined && /^(true|false)$/i.test(next)) {
        throw argError(`禁止使用 --yes ${next} 等含混写法，确认破坏性操作仅接受独立 --yes`, "INVALID_BOOLEAN");
      }
      assignBoolFlag(bools, "yes", true, "yes");
      continue;
    }
    if (token === "--no-yes") {
      assignBoolFlag(bools, "yes", false, "yes");
      continue;
    }
    if (token.startsWith("--yes=")) {
      const val = token.slice("--yes=".length).trim().toLowerCase();
      if (val === "false") {
        assignBoolFlag(bools, "yes", false, "yes");
        continue;
      }
      throw argError("禁止使用 --yes=true 等含混写法，确认破坏性操作仅接受独立 --yes", "INVALID_BOOLEAN");
    }

    if (token === "--data-dir") {
      const next = argv[i + 1];
      if (next === undefined || !String(next).trim() || (next.startsWith("-") && next !== "-")) {
        throw argError("参数 --data-dir 缺少有效路径值", "MISSING_FLAG_VALUE");
      }
      dataDir = next;
      i += 1;
      continue;
    }
    if (token.startsWith("--data-dir=")) {
      const val = token.slice("--data-dir=".length);
      if (!String(val).trim()) {
        throw argError("参数 --data-dir 缺少有效路径值", "MISSING_FLAG_VALUE");
      }
      dataDir = val;
      continue;
    }

    rest.push(token);
  }

  return {
    json: Boolean(bools.json),
    dryRun: Boolean(bools["dry-run"]),
    yes: Boolean(bools.yes),
    dataDir,
    rest,
  };
}

/**
 * Execute `kd` CLI command.
 * @param {string[]} argv
 * @param {object} [deps]
 * @returns {Promise<number>} exitCode
 */
async function runCli(argv = [], deps = {}) {
  const stdout = deps.stdout || ((line) => process.stdout.write(String(line) + "\n"));
  const stderr = deps.stderr || ((line) => process.stderr.write(String(line) + "\n"));
  let ctx = {
    json: detectEarlyJsonFlag(argv),
    dryRun: false,
    yes: false,
    dataDir: undefined,
    version: pkg.version,
    pkg,
    pzService: deps.pzService || createPzService(),
    fetch: deps.fetch,
    stdout,
    stderr,
  };

  try {
    const globals = extractGlobalFlags(argv);
    const resolvedDataDir = resolveDataDir(globals.dataDir !== undefined ? globals.dataDir : deps.dataDir);
    ctx = {
      ...ctx,
      json: globals.json,
      dryRun: globals.dryRun,
      yes: globals.yes,
      dataDir: resolvedDataDir,
    };

    const rest = globals.rest;
    const cmd = rest[0];

    if (!cmd || cmd === "-h" || cmd === "--help") {
      formatOutput(ctx, { version: pkg.version, help: HELP_TEXT }, HELP_TEXT);
      return 0;
    }
    if (cmd === "-v" || cmd === "--version") {
      formatOutput(ctx, { name: pkg.name, version: pkg.version }, `${pkg.name} v${pkg.version}`);
      return 0;
    }
    if (cmd === "--") {
      const afterTerm = rest[1];
      if (!afterTerm) {
        formatOutput(ctx, { version: pkg.version, help: HELP_TEXT }, HELP_TEXT);
        return 0;
      }
      throw argError(`未知命令：${afterTerm}。运行 kd --help 查看可用命令。`, "UNKNOWN_COMMAND");
    }

    const loader = COMMAND_HANDLERS[cmd];
    if (!loader) {
      throw argError(`未知命令：${cmd}。运行 kd --help 查看可用命令。`, "UNKNOWN_COMMAND");
    }

    const handler = loader();
    const subArgv = rest.slice(1);
    await handler(subArgv, ctx);
    return 0;
  } catch (err) {
    return formatError(ctx, err);
  }
}

module.exports = {
  runCli,
  HELP_TEXT,
  parseArgs,
  getStringFlag,
};
