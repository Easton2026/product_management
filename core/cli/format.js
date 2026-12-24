"use strict";

const os = require("node:os");
const path = require("node:path");

class CliError extends Error {
  constructor(message, { exitCode = 1, code = "CLI_ERROR", details } = {}) {
    super(message);
    this.name = "CliError";
    this.exitCode = exitCode;
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

function argError(message, code = "INVALID_ARGUMENT", details) {
  return new CliError(message, { exitCode: 2, code, details });
}

function notFoundError(message, code = "NOT_FOUND", details) {
  return new CliError(message, { exitCode: 3, code, details });
}

function runtimeError(message, code = "RUNTIME_ERROR", details) {
  return new CliError(message, { exitCode: 1, code, details });
}

function resolveDataDir(explicitDataDir) {
  if (explicitDataDir !== undefined) {
    const trimmed = String(explicitDataDir).trim();
    if (!trimmed) {
      throw argError("参数 --data-dir 不能为空白路径", "MISSING_FLAG_VALUE");
    }
    return path.resolve(trimmed);
  }
  if (process.env.KORIN_DESK_DATA_DIR && String(process.env.KORIN_DESK_DATA_DIR).trim()) {
    return path.resolve(process.env.KORIN_DESK_DATA_DIR.trim());
  }
  const dshHome = process.env.DSH_HOME && String(process.env.DSH_HOME).trim()
    ? process.env.DSH_HOME.trim()
    : path.join(os.homedir(), ".dsh");
  return path.join(path.resolve(dshHome), "korin-desk");
}

function parseBoolLiteral(raw, flagName) {
  const s = String(raw).trim().toLowerCase();
  if (s === "true") return true;
  if (s === "false") return false;
  throw argError(`布尔参数 --${flagName} 仅支持 true 或 false，收到：${raw}`, "INVALID_BOOLEAN");
}

function assignBoolFlag(targetMap, key, value, displayName = key) {
  if (targetMap[key] !== undefined && targetMap[key] !== value) {
    throw argError(`布尔参数 --${displayName} 存在冲突的重复设置`, "INVALID_BOOLEAN");
  }
  targetMap[key] = value;
}

const GLOBAL_BOOL_FLAGS = new Set(["json", "dry-run", "yes", "help", "h"]);

/**
 * Parse CLI argv into { positionals, flags }.
 * Respects first standalone `--` terminator.
 * @param {string[]} argv
 * @param {Set<string>|string[]} extraBoolFlags
 * @param {{ allowedFlags?: Set<string>|string[] }} [options]
 */
function parseArgs(argv, extraBoolFlags = [], options = {}) {
  const boolSet = new Set([...GLOBAL_BOOL_FLAGS, ...extraBoolFlags]);
  const allowedSet = options.allowedFlags
    ? new Set([...GLOBAL_BOOL_FLAGS, ...options.allowedFlags])
    : null;
  const positionals = [];
  const flags = {};
  let stopFlags = false;

  const checkAllowed = (key) => {
    if (allowedSet && !allowedSet.has(key)) {
      throw argError(`未知参数：--${key}`, "UNKNOWN_FLAG");
    }
  };

  const setValueFlag = (key, value) => {
    if (flags[key] === undefined) {
      flags[key] = value;
    } else if (Array.isArray(flags[key])) {
      flags[key].push(value);
    } else {
      flags[key] = [flags[key], value];
    }
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (stopFlags) {
      positionals.push(token);
      continue;
    }
    if (token === "--") {
      stopFlags = true;
      continue;
    }
    if (token === "-h") {
      assignBoolFlag(flags, "help", true, "help");
      continue;
    }
    if (token === "-v") {
      checkAllowed("version");
      assignBoolFlag(flags, "version", true, "version");
      continue;
    }
    if (token.startsWith("--")) {
      const body = token.slice(2);
      if (!body) {
        stopFlags = true;
        continue;
      }
      const eqIdx = body.indexOf("=");
      if (eqIdx !== -1) {
        const key = body.slice(0, eqIdx);
        const val = body.slice(eqIdx + 1);
        if (key.startsWith("no-") && boolSet.has(key.slice(3))) {
          throw argError(`参数 --${key} 不支持附加赋值`, "INVALID_BOOLEAN");
        }
        checkAllowed(key);
        if (boolSet.has(key)) {
          assignBoolFlag(flags, key, parseBoolLiteral(val, key), key);
        } else {
          setValueFlag(key, val);
        }
        continue;
      }
      if (body.startsWith("no-") && boolSet.has(body.slice(3))) {
        const base = body.slice(3);
        checkAllowed(base);
        assignBoolFlag(flags, base, false, base);
        continue;
      }
      if (boolSet.has(body)) {
        checkAllowed(body);
        assignBoolFlag(flags, body, true, body);
        continue;
      }
      checkAllowed(body);
      const next = argv[i + 1];
      if (next === undefined || (next.startsWith("-") && next !== "-")) {
        throw argError(`参数 --${body} 缺少取值`, "MISSING_FLAG_VALUE");
      }
      setValueFlag(body, next);
      i += 1;
      continue;
    }
    if (token.startsWith("-") && token.length > 1) {
      if (allowedSet) {
        throw argError(`未知短参数：${token}`, "UNKNOWN_FLAG");
      }
    }
    positionals.push(token);
  }

  return { positionals, flags };
}

function assertMaxPositionals(positionals, maxCount, usageHint) {
  if (positionals.length > maxCount) {
    throw argError(
      `多余的位置参数：${positionals.slice(maxCount).join(" ")}。${usageHint ? `用法: ${usageHint}` : ""}`.trim(),
      "EXTRA_ARGUMENTS"
    );
  }
}

function getStringFlag(flags, ...names) {
  for (const name of names) {
    if (flags[name] !== undefined && flags[name] !== false) {
      const val = Array.isArray(flags[name]) ? flags[name][flags[name].length - 1] : flags[name];
      if (val === true) return "";
      return String(val);
    }
  }
  return undefined;
}

function getListFlag(flags, ...names) {
  const out = [];
  let found = false;
  for (const name of names) {
    if (flags[name] === undefined) continue;
    found = true;
    const rawList = Array.isArray(flags[name]) ? flags[name] : [flags[name]];
    for (const item of rawList) {
      if (item === true || item === false) continue;
      String(item)
        .split(/[,，]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => out.push(s));
    }
  }
  return found ? out : undefined;
}

function getRawListFlag(flags, ...names) {
  const out = [];
  let found = false;
  for (const name of names) {
    if (flags[name] === undefined) continue;
    found = true;
    const rawList = Array.isArray(flags[name]) ? flags[name] : [flags[name]];
    for (const item of rawList) {
      if (item === true || item === false) {
        out.push("");
        continue;
      }
      const str = String(item);
      if (!str.trim()) {
        out.push("");
        continue;
      }
      str.split(/[,，]/).forEach((s) => out.push(s.trim()));
    }
  }
  return found ? out : undefined;
}

function requireYes(ctxOrFlags, actionLabel = "删除操作") {
  if (!ctxOrFlags?.yes) {
    throw argError(`${actionLabel}属于破坏性操作，请显式传入 --yes 确认执行`, "CONFIRM_REQUIRED");
  }
}

function resolvePrefix(items, query, getId = (x) => String(x?.id || ""), label = "记录") {
  const q = String(query || "").trim();
  if (!q) throw argError(`缺少${label} ID`, "MISSING_ID");
  const exact = items.find((item) => getId(item) === q);
  if (exact) return exact;
  const matches = items.filter((item) => getId(item).startsWith(q));
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) {
    throw notFoundError(
      `${label} ID 前缀 "${q}" 匹配到 ${matches.length} 条记录：${matches
        .slice(0, 5)
        .map((m) => getId(m))
        .join(", ")}`,
      "AMBIGUOUS_PREFIX",
      matches.map((m) => getId(m))
    );
  }
  throw notFoundError(`未找到${label}：${q}`, "NOT_FOUND");
}

function displayWidth(str) {
  let w = 0;
  for (const ch of String(str ?? "")) {
    const code = ch.codePointAt(0);
    if (
      (code >= 0x1100 && code <= 0x115f) ||
      (code >= 0x2e80 && code <= 0xa4cf && code !== 0x303f) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe10 && code <= 0xfe19) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6)
    ) {
      w += 2;
    } else {
      w += 1;
    }
  }
  return w;
}

function truncateText(str, maxWidth) {
  const text = String(str ?? "").replace(/\s+/g, " ").trim();
  if (!maxWidth || displayWidth(text) <= maxWidth) return text;
  let out = "";
  let w = 0;
  for (const ch of text) {
    const cw = displayWidth(ch);
    if (w + cw + 1 > maxWidth) break;
    out += ch;
    w += cw;
  }
  return out + "…";
}

function padRight(str, targetWidth) {
  const s = String(str ?? "");
  const diff = Math.max(0, targetWidth - displayWidth(s));
  return s + " ".repeat(diff);
}

function formatTable(columns, rows) {
  if (!rows.length) return "(空)";
  const prepared = rows.map((row) =>
    columns.map((col) => {
      const raw = typeof col.get === "function" ? col.get(row) : row[col.key];
      return truncateText(raw ?? "", col.maxWidth || 48);
    })
  );
  const widths = columns.map((col, idx) => {
    const headerW = displayWidth(col.label);
    const maxCell = prepared.reduce((acc, r) => Math.max(acc, displayWidth(r[idx])), 0);
    return Math.max(headerW, maxCell);
  });
  const headerLine = columns.map((col, idx) => padRight(col.label, widths[idx])).join("  ");
  const sepLine = widths.map((w) => "-".repeat(w)).join("  ");
  const bodyLines = prepared.map((r) => r.map((cell, idx) => padRight(cell, widths[idx])).join("  "));
  return [headerLine, sepLine, ...bodyLines].join("\n");
}

function formatDetail(pairs) {
  const rows = pairs.filter(([, val]) => val !== undefined && val !== null && String(val) !== "");
  if (!rows.length) return "(无详情)";
  const maxLabel = rows.reduce((acc, [label]) => Math.max(acc, displayWidth(label)), 0);
  return rows.map(([label, val]) => `${padRight(label, maxLabel)} : ${val}`).join("\n");
}

function formatOutput(ctx, payload, humanText) {
  if (ctx.json) {
    const normalized =
      payload && typeof payload === "object" && !Array.isArray(payload)
        ? { ok: true, ...payload }
        : { ok: true, data: payload };
    ctx.stdout(JSON.stringify(normalized, null, 2));
    return;
  }
  ctx.stdout(humanText);
}

function formatError(ctx, err) {
  const exitCode = Number.isInteger(err?.exitCode)
    ? err.exitCode
    : err?.status === 404
      ? 3
      : err?.status === 400
        ? 2
        : 1;
  const message = err?.message || String(err || "未知错误");
  const code = err?.code || (exitCode === 2 ? "INVALID_ARGUMENT" : exitCode === 3 ? "NOT_FOUND" : "RUNTIME_ERROR");
  if (ctx.json) {
    const out = { ok: false, code, error: message };
    if (err?.details !== undefined) out.details = err.details;
    ctx.stdout(JSON.stringify(out, null, 2));
  } else {
    ctx.stderr(`错误 [${code}]: ${message}`);
  }
  return exitCode;
}

module.exports = {
  CliError,
  argError,
  notFoundError,
  runtimeError,
  resolveDataDir,
  parseBoolLiteral,
  assignBoolFlag,
  parseArgs,
  assertMaxPositionals,
  getStringFlag,
  getListFlag,
  getRawListFlag,
  requireYes,
  resolvePrefix,
  formatTable,
  formatDetail,
  formatOutput,
  formatError,
};
