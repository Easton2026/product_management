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

function resolveDataDir(explicitDataDir) {
  if (explicitDataDir && String(explicitDataDir).trim()) {
    return path.resolve(String(explicitDataDir).trim());
  }
  if (process.env.KORIN_DESK_DATA_DIR && String(process.env.KORIN_DESK_DATA_DIR).trim()) {
    return path.resolve(process.env.KORIN_DESK_DATA_DIR.trim());
  }
  const dshHome = process.env.DSH_HOME || path.join(os.homedir(), ".dsh");
  return path.join(dshHome, "korin-desk");
}

const GLOBAL_BOOL_FLAGS = new Set(["json", "dry-run", "yes", "help", "h"]);

/**
 * Parse CLI argv into { positionals, flags }.
 * @param {string[]} argv
 * @param {Set<string>|string[]} extraBoolFlags
 */
function parseArgs(argv, extraBoolFlags = []) {
  const boolSet = new Set([...GLOBAL_BOOL_FLAGS, ...extraBoolFlags]);
  const positionals = [];
  const flags = {};
  let stopFlags = false;

  const setFlag = (key, value) => {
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
      flags.help = true;
      continue;
    }
    if (token === "-v") {
      flags.version = true;
      continue;
    }
    if (token.startsWith("--")) {
      const body = token.slice(2);
      const eqIdx = body.indexOf("=");
      if (eqIdx !== -1) {
        const key = body.slice(0, eqIdx);
        const val = body.slice(eqIdx + 1);
        setFlag(key, val);
        continue;
      }
      if (body.startsWith("no-") && boolSet.has(body.slice(3))) {
        flags[body.slice(3)] = false;
        continue;
      }
      if (boolSet.has(body)) {
        flags[body] = true;
        continue;
      }
      const next = argv[i + 1];
      if (next === undefined || (next.startsWith("-") && next !== "-")) {
        throw argError(`参数 --${body} 缺少取值`, "MISSING_FLAG_VALUE");
      }
      setFlag(body, next);
      i += 1;
      continue;
    }
    positionals.push(token);
  }

  return { positionals, flags };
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
    const out = { ok: false, error: message, code };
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
  resolveDataDir,
  parseArgs,
  getStringFlag,
  getListFlag,
  requireYes,
  resolvePrefix,
  formatTable,
  formatDetail,
  formatOutput,
  formatError,
};
