"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {
  argError,
  resolveDataDir,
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
  status      查看数据目录、SQLite 路径、各实体计数与版本状态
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
  --json              输出稳定 JSON 格式
  --data-dir <path>   指定数据目录（默认 ~/.dsh/korin-desk）
  --dry-run           写操作仅预览，不落盘
  --yes               确认执行删除等破坏性操作
  -h, --help          显示帮助信息
  -v, --version       显示版本号

退出码:
  0  成功
  1  运行时错误
  2  参数错误或未确认破坏性操作
  3  目标不存在或 ID 前缀歧义`;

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

function extractGlobalFlags(argv) {
  let json = false;
  let dryRun = false;
  let yes = false;
  let dataDir = undefined;
  let help = false;
  let version = false;
  const rest = [];

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--json") {
      json = true;
    } else if (token === "--dry-run") {
      dryRun = true;
    } else if (token === "--yes") {
      yes = true;
    } else if (token === "-h" || token === "--help") {
      help = true;
      rest.push(token);
    } else if (token === "-v" || token === "--version") {
      version = true;
      rest.push(token);
    } else if (token === "--data-dir") {
      const next = argv[i + 1];
      if (next === undefined) throw argError("参数 --data-dir 缺少路径值", "MISSING_FLAG_VALUE");
      dataDir = next;
      i += 1;
    } else if (token.startsWith("--data-dir=")) {
      dataDir = token.slice("--data-dir=".length);
    } else {
      rest.push(token);
    }
  }

  return { json, dryRun, yes, dataDir, help, version, rest };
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
    json: argv.includes("--json"),
    dryRun: false,
    yes: false,
    dataDir: resolveDataDir(deps.dataDir),
    version: pkg.version,
    pzService: deps.pzService || createPzService(),
    fetch: deps.fetch,
    stdout,
    stderr,
  };

  try {
    const globals = extractGlobalFlags(argv);
    ctx = {
      ...ctx,
      json: globals.json,
      dryRun: globals.dryRun,
      yes: globals.yes,
      dataDir: resolveDataDir(globals.dataDir || deps.dataDir),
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
