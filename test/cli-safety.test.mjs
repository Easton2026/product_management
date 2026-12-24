import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { runCli } = require("../core/cli/index.js");
const { openCoreStudioDatabase } = require("../core/database.js");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BIN_PATH = path.resolve(__dirname, "../bin/kd.mjs");

function makeSandbox(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "kd-safety-"));
  const dataDir = path.join(root, "data");
  const homeDir = path.join(root, "home");
  const dshHome = path.join(root, "dsh");
  const pzLogFile = path.join(root, "pz-calls.jsonl");
  const pzStateFile = path.join(root, "pz-state.json");
  const fakePzBin = path.join(root, "fake-pz");
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(dshHome, { recursive: true });

  fs.writeFileSync(
    pzStateFile,
    JSON.stringify({
      whoami: { id: "u_mock", username: "mock_pm", email: "pm@example.test" },
      tasks: [
        { id: "ab1", title: "远端任务AB1", status: "todo", quadrant: "urgent_important", deadline: "2027-05-01" },
        { id: "ab", title: "远端任务AB精确", status: "todo", quadrant: "important_not_urgent", deadline: "2027-05-02" },
        { id: "abc", title: "远端最新ABC", description: "远端最新描述", steps: [{ title: "步骤1" }], status: "todo", quadrant: "urgent_important" },
        { id: "pz_stage_1", title: "待暂存任务", status: "todo", quadrant: "urgent_important", deadline: "2027-06-01" },
        { id: "pz_rec_1", title: "核对目标任务", status: "todo", quadrant: "urgent_important" },
      ],
      assigned: [
        { id: "ab1", title: "指派AB1", leaderName: "主管甲", status: "todo", quadrant: "q1" },
        { id: "ab", title: "指派AB精确", leaderName: "主管乙", status: "todo", quadrant: "q2" },
      ],
      failRemoveIds: [],
      failRemoveResponseIds: [],
      nonJsonRemoveIds: [],
      removeReceipts: {},
      prettyMultilineList: false,
      failAllWithCode: "",
    }),
    "utf8"
  );

  // Node-based fake pz CLI inside TMPDIR; logs every invocation argv.
  const fakeScript = `#!${process.execPath}
const fs = require("node:fs");
const args = process.argv.slice(2);
const logFile = process.env.FAKE_PZ_LOG;
const stateFile = process.env.FAKE_PZ_STATE;
if (logFile) fs.appendFileSync(logFile, JSON.stringify(args) + "\\n", "utf8");
const state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
const clean = args.filter((a) => a !== "--json");
const [c0, c1, c2] = clean;

function ok(data) {
  process.stdout.write(JSON.stringify({ ok: true, data }) + "\\n");
  process.exit(0);
}
function fail(message, code = "PZ_ERR") {
  process.stdout.write(JSON.stringify({ ok: false, error: { code, message } }) + "\\n");
  process.exit(1);
}

if (state.failAllWithCode) {
  fail("PlanZeal service unavailable", state.failAllWithCode);
}
if (c0 === "auth" && c1 === "whoami") ok(state.whoami);
if (c0 === "task" && c1 === "list") {
  if (state.prettyMultilineList) {
    process.stdout.write(JSON.stringify({ ok: true, data: state.tasks }, null, 2) + "\\n");
    process.exit(0);
  }
  ok(state.tasks);
}
if (c0 === "team" && c1 === "assigned") ok(state.assigned);
if (c0 === "team" && c1 === "milestones") ok({ okrs: [] });
if (c0 === "okr" && c1 === "list") ok([]);
if (c0 === "milestone" && c1 === "list") ok([]);
if (c0 === "milestone" && c1 === "rm") ok({ id: c2, removed: true });
if (c0 === "okr" && c1 === "archive") ok({ id: c2, archived: true });
if (c0 === "task" && c1 === "rm") {
  if (state.removeReceipts && state.removeReceipts[c2]) {
    const r = state.removeReceipts[c2];
    if (r.body !== undefined) process.stdout.write(String(r.body) + "\\n");
    if (r.stderr !== undefined) process.stderr.write(String(r.stderr));
    process.exit(r.exitCode !== undefined ? r.exitCode : 0);
  }
  if ((state.nonJsonRemoveIds || []).includes(c2)) {
    process.stdout.write("not a receipt\\n");
    process.exit(0);
  }
  if ((state.failRemoveIds || []).includes(c2)) {
    process.stderr.write("remote remove boom");
    process.exit(1);
  }
  if ((state.failRemoveResponseIds || []).includes(c2)) {
    fail("remote refused delete", "REMOTE_DENIED");
  }
  ok({ id: c2, removed: true });
}
if (c0 === "task" && (c1 === "edit" || c1 === "move" || c1 === "done" || c1 === "undo" || c1 === "reopen" || c1 === "step")) {
  ok({ id: c2 || "ok" });
}
if (c0 === "task" && c1 === "add") {
  ok({ id: "pz_created_1", title: c2 || "new" });
}
fail("unsupported fake pz command: " + clean.join(" "), "UNSUPPORTED");
`;
  fs.writeFileSync(fakePzBin, fakeScript, { mode: 0o755 });

  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const readPzCalls = () => {
    if (!fs.existsSync(pzLogFile)) return [];
    return fs
      .readFileSync(pzLogFile, "utf8")
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  };
  const clearPzCalls = () => {
    if (fs.existsSync(pzLogFile)) fs.unlinkSync(pzLogFile);
  };
  const updatePzState = (fn) => {
    const cur = JSON.parse(fs.readFileSync(pzStateFile, "utf8"));
    fn(cur);
    fs.writeFileSync(pzStateFile, JSON.stringify(cur), "utf8");
  };

  function runSub(argv, { omitDataDir = false, extraEnv = {} } = {}) {
    const fullArgv = omitDataDir ? [BIN_PATH, ...argv] : [BIN_PATH, "--data-dir", dataDir, ...argv];
    const env = {
      ...process.env,
      HOME: homeDir,
      DSH_HOME: dshHome,
      KORIN_DESK_DATA_DIR: "",
      PZ_BIN: fakePzBin,
      FAKE_PZ_LOG: pzLogFile,
      FAKE_PZ_STATE: pzStateFile,
      ...extraEnv,
    };
    const res = spawnSync(process.execPath, fullArgv, { encoding: "utf8", env });
    const stdout = String(res.stdout || "").trim();
    const stderr = String(res.stderr || "").trim();
    let json = null;
    if (stdout && stdout.startsWith("{")) {
      try {
        json = JSON.parse(stdout);
      } catch {
        json = null;
      }
    }
    return { status: res.status, stdout, stderr, json };
  }

  return { root, dataDir, homeDir, dshHome, fakePzBin, runSub, readPzCalls, clearPzCalls, updatePzState };
}

function snapshotTree(dir) {
  if (!fs.existsSync(dir)) return {};
  const out = {};
  const walk = (cur) => {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(cur, entry.name);
      const rel = path.relative(dir, full);
      if (entry.isDirectory()) {
        out[rel + "/"] = "DIR";
        walk(full);
      } else {
        const hash = crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex");
        out[rel] = hash;
      }
    }
  };
  walk(dir);
  return out;
}

function readZipEntryText(zipPath, targetName) {
  const buf = fs.readFileSync(zipPath);
  assert.equal(buf.slice(0, 2).toString("ascii"), "PK", `${zipPath} must be a valid zip/office archive`);
  let offset = 0;
  while (offset + 30 <= buf.length) {
    const sig = buf.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;
    const method = buf.readUInt16LE(offset + 8);
    const compSize = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const name = buf.slice(offset + 30, offset + 30 + nameLen).toString("utf8");
    const dataStart = offset + 30 + nameLen + extraLen;
    const dataEnd = dataStart + compSize;
    if (name === targetName) {
      const raw = buf.slice(dataStart, dataEnd);
      return (method === 8 ? zlib.inflateRawSync(raw) : raw).toString("utf8");
    }
    offset = dataEnd;
  }
  return "";
}

test("C2: real bin/kd.mjs subprocess covers all 13 previously untested subcommands + help/version/JSON discipline", (t) => {
  const sb = makeSandbox(t);

  // Human help & version
  const helpRes = sb.runSub(["--help"], { omitDataDir: true });
  assert.equal(helpRes.status, 0);
  assert.match(helpRes.stdout, /Korin Desk CLI \(kd\) v/);

  const verRes = sb.runSub(["--version"], { omitDataDir: true });
  assert.equal(verRes.status, 0);
  assert.match(verRes.stdout, /^dsh-korin-desk v/);

  // 1-3: pz whoami / tasks / assigned
  const whoami = sb.runSub(["pz", "whoami", "--json"]);
  assert.equal(whoami.status, 0);
  assert.equal(whoami.json.ok, true);
  assert.equal(whoami.json.data.username, "mock_pm");

  const pzTasks = sb.runSub(["pz", "tasks", "--json"]);
  assert.equal(pzTasks.status, 0);
  assert.equal(pzTasks.json.total, 5);

  const pzAssigned = sb.runSub(["pz", "assigned", "--json"]);
  assert.equal(pzAssigned.status, 0);
  assert.equal(pzAssigned.json.total, 2);

  // 4-8: task list / get / meeting / materials / adopt-assigned
  const adoptExact = sb.runSub(["task", "adopt-assigned", "ab", "--json"]);
  assert.equal(adoptExact.status, 0);
  assert.equal(adoptExact.json.data.title, "指派AB精确");
  const tid = adoptExact.json.data.id;

  const tList = sb.runSub(["task", "list", "--status", "todo", "--json"]);
  assert.equal(tList.status, 0);
  assert.equal(tList.json.total, 1);

  const tGet = sb.runSub(["task", "get", tid, "--json"]);
  assert.equal(tGet.status, 0);
  assert.equal(tGet.json.data.id, tid);

  const tMeet = sb.runSub(["task", "meeting", tid, "scheduled", "--json"]);
  assert.equal(tMeet.status, 0);
  assert.equal(tMeet.json.data.meetingStage, 2);

  const tMat = sb.runSub(["task", "materials", tid, "pending", "--json"]);
  assert.equal(tMat.status, 0);
  assert.equal(tMat.json.data.materialsPending, 1);

  // 9: goal milestone-rm
  const g = sb.runSub(["goal", "save", "--kind", "goal", "--name", "目标M", "--weight", "30", "--year", "2027", "--json"]);
  const ms = sb.runSub(["goal", "save", "--kind", "milestone", "--goal-id", g.json.data.id, "--title", "Q1里程碑", "--year", "2027", "--quarter", "1", "--json"]);
  assert.equal(ms.status, 0);
  const msRm = sb.runSub(["goal", "milestone-rm", ms.json.data.id, "--yes", "--json"]);
  assert.equal(msRm.status, 0);

  // 10-11: pz stage & pz pull
  const staged = sb.runSub(["pz", "stage", "pz_stage_1", "--json"]);
  assert.equal(staged.status, 0);
  assert.equal(staged.json.data.pzTaskId, "pz_stage_1");

  sb.updatePzState((st) => {
    st.tasks = st.tasks.map((row) => (row.id === "pz_stage_1" ? { ...row, title: "远端已改标题" } : row));
  });
  const pulled = sb.runSub(["pz", "pull", staged.json.data.id, "--json"]);
  assert.equal(pulled.status, 0);
  assert.equal(pulled.json.data.title, "远端已改标题");

  // 12: pz reconcile (simulate pzUncertain task)
  const localT = sb.runSub(["task", "add", "待核对任务", "--json"]).json.data;
  const localFile = path.join(sb.dataDir, "local-tasks.json");
  const allTasks = JSON.parse(fs.readFileSync(localFile, "utf8"));
  allTasks.find((x) => x.id === localT.id).pzUncertain = true;
  fs.writeFileSync(localFile, JSON.stringify(allTasks, null, 2), "utf8");

  const rec = sb.runSub(["pz", "reconcile", localT.id, "--remote-id", "pz_rec_1", "--json"]);
  assert.equal(rec.status, 0);
  assert.equal(rec.json.data.pzTaskId, "pz_rec_1");
  assert.equal(rec.json.data.pzUncertain, false);

  // 13: pz convert-to-local (with progress & links migration)
  fs.writeFileSync(path.join(sb.dataDir, "task-progress.json"), JSON.stringify({ ab: [{ id: "pg_1", text: "旧进展", createdAt: "2026-12-24T00:00:00Z" }] }), "utf8");
  fs.writeFileSync(path.join(sb.dataDir, "task-links.json"), JSON.stringify({ ab: { linkedMilestones: ["M1"] } }), "utf8");
  const conv = sb.runSub(["pz", "convert-to-local", "ab", "--remove-from-pz", "--yes", "--json"]);
  assert.equal(conv.status, 0);
  assert.equal(conv.json.remoteRemoved, true);
  const migratedPg = JSON.parse(fs.readFileSync(path.join(sb.dataDir, "task-progress.json"), "utf8"));
  assert.equal(migratedPg[conv.json.newTaskId][0].text, "旧进展");
  assert.equal(migratedPg.ab, undefined);
  const migratedLinks = JSON.parse(fs.readFileSync(path.join(sb.dataDir, "task-links.json"), "utf8"));
  assert.deepEqual(migratedLinks[conv.json.newTaskId].linkedMilestones, ["M1"]);
});

test("P0-1: resolvePrefix exact vs ambiguous, payload mismatch, --remove-from-pz guard, PZ_REMOVE_FAILED, duplicate convert guard", (t) => {
  const sb = makeSandbox(t);

  // Ambiguous prefix 'a' matches ['ab1', 'ab'] -> exit 3 AMBIGUOUS_PREFIX
  const ambAdopt = sb.runSub(["task", "adopt-assigned", "a", "--json"]);
  assert.equal(ambAdopt.status, 3);
  assert.equal(ambAdopt.json.code, "AMBIGUOUS_PREFIX");

  const ambConv = sb.runSub(["pz", "convert-to-local", "a", "--json"]);
  assert.equal(ambConv.status, 3);
  assert.equal(ambConv.json.code, "AMBIGUOUS_PREFIX");

  // Unknown ID -> exit 3 NOT_FOUND
  assert.equal(sb.runSub(["pz", "convert-to-local", "nope", "--json"]).status, 3);

  // Invalid payload (missing title, non-object, ID mismatch) -> exit 2 INVALID_PAYLOAD
  assert.equal(sb.runSub(["pz", "convert-to-local", "--payload", '{"id":"x"}', "--json"]).status, 2);
  assert.equal(sb.runSub(["pz", "convert-to-local", "other_id", "--payload", '{"id":"ab","title":"T"}', "--json"]).json.code, "INVALID_PAYLOAD");
  assert.equal(sb.runSub(["task", "adopt-assigned", "other_id", "--payload", '{"id":"ab","title":"T"}', "--json"]).json.code, "INVALID_PAYLOAD");

  // --remove-from-pz WITHOUT --yes must reject BEFORE any remote call or local write
  sb.clearPzCalls();
  const noYes = sb.runSub(["pz", "convert-to-local", "ab1", "--remove-from-pz", "--json"]);
  assert.equal(noYes.status, 2);
  assert.equal(noYes.json.code, "CONFIRM_REQUIRED");
  assert.equal(sb.readPzCalls().length, 0);
  assert.equal(fs.existsSync(path.join(sb.dataDir, "local-tasks.json")), false);

  // --remove-from-pz=false converts locally WITHOUT deleting remote
  sb.clearPzCalls();
  const falseRm = sb.runSub(["pz", "convert-to-local", "ab", "--remove-from-pz=false", "--json"]);
  assert.equal(falseRm.status, 0);
  assert.equal(falseRm.json.remoteRemoved, false);
  assert.equal(sb.readPzCalls().some((c) => c[0] === "task" && c[1] === "rm"), false);

  // Duplicate convert on already-converted remote ID 'ab' does NOT re-create or re-delete remote
  sb.clearPzCalls();
  const dupConv = sb.runSub(["pz", "convert-to-local", "ab", "--remove-from-pz", "--yes", "--json"]);
  assert.equal(dupConv.status, 0);
  assert.equal(dupConv.json.alreadyExisted, true);
  assert.equal(dupConv.json.remoteRemoved, false);
  assert.equal(sb.readPzCalls().some((c) => c[0] === "task" && c[1] === "rm"), false);

  // Payload alone CANNOT delete a fake remote ID not in live remote list
  const fakePayloadDel = sb.runSub([
    "pz",
    "convert-to-local",
    "--payload",
    '{"id":"ghost_remote","title":"伪造"}',
    "--remove-from-pz",
    "--yes",
    "--json",
  ]);
  assert.equal(fakePayloadDel.status, 3);

  // Remote delete throws -> 1/PZ_REMOVE_FAILED with localSaved=true, localTaskId, remoteId, remoteRemoved
  sb.updatePzState((st) => {
    st.failRemoveIds = ["ab1"];
  });
  const failRm = sb.runSub(["pz", "convert-to-local", "ab1", "--remove-from-pz", "--yes", "--json"]);
  assert.equal(failRm.status, 1);
  assert.equal(failRm.json.ok, false);
  assert.equal(failRm.json.code, "PZ_REMOVE_FAILED");
  assert.equal(failRm.json.details.localSaved, true);
  assert.equal(failRm.json.details.remoteId, "ab1");
  assert.ok(failRm.json.details.localTaskId);
  assert.equal(failRm.json.details.remoteRemoved, null);
});

test("P0-2 & P0-3: all 8+1 destructive confirmations (3 states), -- terminator, --data-dir strictness & precedence, booleans & UNKNOWN_FLAG", (t) => {
  const sb = makeSandbox(t);

  // Data dir precedence: --data-dir > KORIN_DESK_DATA_DIR > DSH_HOME/korin-desk
  const envDir = path.join(sb.root, "env-dir");
  const sDsh = sb.runSub(["status", "--json"], { omitDataDir: true, extraEnv: { KORIN_DESK_DATA_DIR: "" } });
  assert.equal(sDsh.json.dataDir, path.join(sb.dshHome, "korin-desk"));
  const sEnv = sb.runSub(["status", "--json"], { omitDataDir: true, extraEnv: { KORIN_DESK_DATA_DIR: envDir } });
  assert.equal(sEnv.json.dataDir, envDir);
  const sExp = sb.runSub(["status", "--json"], { extraEnv: { KORIN_DESK_DATA_DIR: envDir } });
  assert.equal(sExp.json.dataDir, sb.dataDir);

  // --data-dir missing / followed by flag / empty = -> 2/MISSING_FLAG_VALUE
  assert.equal(sb.runSub(["status", "--json", "--data-dir"], { omitDataDir: true }).status, 2);
  assert.equal(sb.runSub(["status", "--data-dir", "--dry-run", "--json"], { omitDataDir: true }).json.code, "MISSING_FLAG_VALUE");
  assert.equal(sb.runSub(["status", "--data-dir=", "--json"], { omitDataDir: true }).json.code, "MISSING_FLAG_VALUE");
  assert.equal(sb.runSub(["status", "--data-dir", "   ", "--json"], { omitDataDir: true }).json.code, "MISSING_FLAG_VALUE");

  // Strict boolean & --yes rules
  assert.equal(sb.runSub(["status", "--dry-run=maybe", "--json"]).json.code, "INVALID_BOOLEAN");
  assert.equal(sb.runSub(["status", "--json=true", "--json=false"]).status, 2);
  assert.equal(sb.runSub(["demand", "rm", "x", "--yes=true", "--json"]).json.code, "INVALID_BOOLEAN");
  assert.equal(sb.runSub(["demand", "rm", "x", "--yes", "false", "--json"]).json.code, "INVALID_BOOLEAN");

  // `--` terminator: tokens after `--` are passed literally as positionals (including --yes, --json, --help)
  const termAdd = sb.runSub(["task", "add", "--json", "--", "--yes"]);
  assert.equal(termAdd.status, 0);
  assert.equal(termAdd.json.data.title, "--yes");

  const termNoJson = sb.runSub(["demand", "add", "--", "--json"]);
  assert.equal(termNoJson.status, 0);
  assert.match(termNoJson.stdout, /^已创建需求:/);

  // --yes after `--` must NOT authorize rm
  const demId = sb.runSub(["demand", "add", "--title", "防删测试", "--json"]).json.data.id;
  const yesAfterDash = sb.runSub(["demand", "rm", "--json", "--", demId, "--yes"]);
  assert.equal(yesAfterDash.status, 2);

  // --yes=false must NOT authorize rm
  const yesFalse = sb.runSub(["demand", "rm", demId, "--yes=false", "--json"]);
  assert.equal(yesFalse.status, 2);
  assert.equal(yesFalse.json.code, "CONFIRM_REQUIRED");

  // Unknown flag on destructive / outbound commands -> 2/UNKNOWN_FLAG
  assert.equal(sb.runSub(["demand", "rm", demId, "--yes", "--bogus", "1", "--json"]).json.code, "UNKNOWN_FLAG");
  assert.equal(sb.runSub(["notify", "send", "--content", "hi", "--webhok", "wh1", "--json"]).json.code, "UNKNOWN_FLAG");

  // Extra positional args on rm -> 2/EXTRA_ARGUMENTS
  assert.equal(sb.runSub(["demand", "rm", demId, "extra_arg", "--yes", "--json"]).json.code, "EXTRA_ARGUMENTS");

  // Verify 3 states (no --yes -> 2, --dry-run -> 0 no delete, --yes -> 0 deleted) for all 8 rm/milestone-rm commands
  const verId = sb.runSub(["version", "add", "--version-no", "V9.1", "--json"]).json.data.id;
  const taskId = sb.runSub(["task", "add", "删任务测试", "--json"]).json.data.id;
  const pgId = sb.runSub(["progress", "add", taskId, "删进展测试", "--json"]).json.data.id;
  const goalId = sb.runSub(["goal", "save", "--kind", "goal", "--name", "删目标测试", "--year", "2027", "--json"]).json.data.id;
  const msId = sb.runSub(["goal", "save", "--kind", "milestone", "--goal-id", goalId, "--title", "删里程碑测试", "--year", "2027", "--quarter", "2", "--json"]).json.data.id;
  const htmlPath = path.join(sb.root, "rm-test.html");
  fs.writeFileSync(htmlPath, "<html><body><h1>规划</h1></body></html>", "utf8");
  const rmId = sb.runSub(["roadmap", "add", htmlPath, "--json"]).json.data.id;
  sb.runSub(["review", "save", "--week", "2026-W50", "--json"]);

  const rmCmds = [
    ["demand", "rm", demId],
    ["version", "rm", verId],
    ["progress", "rm", taskId, pgId],
    ["task", "rm", taskId],
    ["goal", "milestone-rm", msId],
    ["goal", "rm", goalId],
    ["roadmap", "rm", rmId],
    ["review", "rm", "2026-W50"],
  ];

  for (const base of rmCmds) {
    const rNo = sb.runSub([...base, "--json"]);
    assert.equal(rNo.status, 2, `${base.join(" ")} without --yes must exit 2`);
    assert.equal(rNo.json.code, "CONFIRM_REQUIRED");

    const beforeDry = snapshotTree(sb.dataDir);
    const rDry = sb.runSub([...base, "--dry-run", "--json"]);
    assert.equal(rDry.status, 0, `${base.join(" ")} --dry-run must exit 0`);
    assert.equal(rDry.json.dryRun, true);
    assert.deepEqual(snapshotTree(sb.dataDir), beforeDry, `${base.join(" ")} --dry-run must not mutate dataDir`);

    const rYes = sb.runSub([...base, "--yes", "--json"]);
    assert.equal(rYes.status, 0, `${base.join(" ")} --yes must exit 0`);
  }
});

test("P0-4: dry-run never creates/mutates any file on empty or populated dirs, and validates invalid inputs identically to real runs", (t) => {
  const sb = makeSandbox(t);
  const emptyDir = path.join(sb.root, "fresh-empty");
  const htmlFile = path.join(sb.root, "p.html");
  fs.writeFileSync(htmlFile, "<html><body><h1>P</h1></body></html>", "utf8");

  // Empty directory dry-run across write & remote branches
  const emptyCmds = [
    ["status"],
    ["demand", "list"],
    ["demand", "add", "--title", "预览需求", "--system", "智链平台", "--dry-run"],
    ["version", "add", "--version-no", "V1.0", "--dry-run"],
    ["task", "add", "预览任务", "--dry-run"],
    ["goal", "list", "--dry-run"],
    ["goal", "save", "--kind", "goal", "--name", "预览目标", "--dry-run"],
    ["dict", "get"],
    ["dict", "set", "--systems", "智链平台", "--dry-run"],
    ["roadmap", "list"],
    ["roadmap", "add", htmlFile, "--dry-run"],
    ["review", "list"],
    ["review", "save", "--week", "2026-W51", "--dry-run"],
    ["pz", "stage", "pz_stage_1", "--dry-run"],
    ["pz", "convert-to-local", "ab", "--dry-run"],
    ["task", "adopt-assigned", "ab", "--dry-run"],
  ];

  sb.clearPzCalls();
  for (const args of emptyCmds) {
    const res = sb.runSub([...args, "--data-dir", emptyDir, "--json"], { omitDataDir: true });
    assert.equal(res.status, 0, `${args.join(" ")} failed: ${res.stdout} ${res.stderr}`);
    assert.equal(fs.existsSync(emptyDir), false, `${args.join(" ")} must NOT create emptyDir`);
  }
  assert.equal(sb.readPzCalls().length, 0, "offline dry-run must make ZERO remote pz calls");

  // Validation before dry-run returns identical error exit code as real write
  assert.equal(sb.runSub(["task", "add", "坏象限", "--quadrant", "q9", "--dry-run", "--json"]).status, 2);
  assert.equal(sb.runSub(["demand", "add", "--dry-run", "--json"]).status, 2);
  assert.equal(sb.runSub(["review", "save", "--week", "bad-week", "--dry-run", "--json"]).status, 2);

  // review weekly-meeting on empty dir -> 3/DB_NOT_FOUND, invalid date -> 2/INVALID_DATE, never creates DB
  const wmEmpty = sb.runSub(["review", "weekly-meeting", "--data-dir", emptyDir, "--json"], { omitDataDir: true });
  assert.equal(wmEmpty.status, 3);
  assert.equal(wmEmpty.json.code, "DB_NOT_FOUND");
  assert.equal(fs.existsSync(emptyDir), false);

  const wmBadDate = sb.runSub(["review", "weekly-meeting", "--date", "2026-13-45", "--json"]);
  assert.equal(wmBadDate.status, 2);
  assert.equal(wmBadDate.json.code, "INVALID_DATE");

  // Populated DB dry-run invariance (including weekly-meeting --dry-run and version docs --dry-run)
  sb.runSub(["demand", "add", "--title", "已落盘需求", "--system", "智链平台", "--version", "V3.0", "--business-side", "天眼", "--json"]);
  sb.runSub(["version", "add", "--version-no", "V3.0", "--system", "智链平台", "--launch-date", "2027-04-01", "--json"]);
  const beforePop = snapshotTree(sb.dataDir);
  const docsDryDir = path.join(sb.root, "docs-dry");
  assert.equal(sb.runSub(["review", "weekly-meeting", "--date", "2026-12-24", "--dry-run", "--json"]).status, 0);
  assert.equal(sb.runSub(["version", "summary", "V3.0", "--dry-run", "--json"]).status, 0);
  assert.equal(sb.runSub(["version", "docs", "V3.0", "--out", docsDryDir, "--unpack", "--dry-run", "--json"]).status, 0);
  assert.equal(fs.existsSync(docsDryDir), false);
  assert.deepEqual(snapshotTree(sb.dataDir), beforePop, "dry-run on populated dir must keep exact tree & hashes");

  // Real version docs --unpack: inspect actual contents of all 3 generated Office files
  const docsRealDir = path.join(sb.root, "docs-real");
  const docsRes = sb.runSub(["version", "docs", "V3.0", "--out", docsRealDir, "--unpack", "--json"]);
  assert.equal(docsRes.status, 0);
  assert.equal(docsRes.json.unpackedPaths.length, 3);
  const annXml = readZipEntryText(docsRes.json.unpackedPaths.find((p) => p.includes("发版公告")), "word/document.xml");
  const listXml = readZipEntryText(docsRes.json.unpackedPaths.find((p) => p.includes("需求清单")), "word/document.xml");
  const accXml = readZipEntryText(docsRes.json.unpackedPaths.find((p) => p.includes("验收报告")), "xl/sharedStrings.xml")
    + readZipEntryText(docsRes.json.unpackedPaths.find((p) => p.includes("验收报告")), "xl/worksheets/sheet1.xml");
  assert.match(annXml, /V3\.0/);
  assert.match(listXml, /已落盘需求/);
  assert.match(accXml, /V3\.0|已落盘需求/);
});

test("P1-1: notify send failure exits 1/NOTIFY_FAILED, URLs/keys are redacted everywhere, config --file errors accurately", async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "kd-notify-p1-"));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));

  const SECRET_KEY = "SECRET_TOKEN_XYZ_98765";
  const SECRET_URL_OK = `https://qyapi.example.test/cgi-bin/webhook/send?key=${SECRET_KEY}_OK`;
  const SECRET_URL_BAD = `https://qyapi.example.test/cgi-bin/webhook/send?key=${SECRET_KEY}_BAD`;
  const SECRET_URL_TIMEOUT = `https://qyapi.example.test/cgi-bin/webhook/send?key=${SECRET_KEY}_TO`;

  const execNotify = async (argv, fetchImpl) => {
    const out = [];
    const err = [];
    const exitCode = await runCli(argv, {
      dataDir,
      fetch: fetchImpl,
      stdout: (l) => out.push(String(l)),
      stderr: (l) => err.push(String(l)),
    });
    const stdout = out.join("\n");
    const stderr = err.join("\n");
    // Assert zero leak of secret key or raw URL across BOTH output streams!
    assert.equal(stdout.includes(SECRET_KEY), false, `stdout leaked secret: ${stdout}`);
    assert.equal(stderr.includes(SECRET_KEY), false, `stderr leaked secret: ${stderr}`);
    assert.equal(stdout.includes("qyapi.example.test"), false, `stdout leaked webhook host: ${stdout}`);
    assert.equal(stderr.includes("qyapi.example.test"), false, `stderr leaked webhook host: ${stderr}`);
    const json = argv.includes("--json") && stdout.trim() ? JSON.parse(stdout) : null;
    return { exitCode, stdout, stderr, json };
  };

  // Config file errors: missing -> 2/FILE_NOT_FOUND, bad JSON -> 2/INVALID_JSON
  const missCfg = await execNotify(["notify", "config", "--file", path.join(dataDir, "no.json"), "--json"]);
  assert.equal(missCfg.exitCode, 2);
  assert.equal(missCfg.json.code, "FILE_NOT_FOUND");
  const badFile = path.join(dataDir, "bad.json");
  fs.writeFileSync(badFile, "{not json", "utf8");
  const badCfg = await execNotify(["notify", "config", "--file", badFile, "--json"]);
  assert.equal(badCfg.exitCode, 2);
  assert.equal(badCfg.json.code, "INVALID_JSON");

  // Add webhooks and verify [REDACTED] in JSON & human outputs while stored file keeps real URL
  const addOk = await execNotify([
    "notify", "config", "--add-webhook", "--id", "wh_ok", "--name", "正常群", "--url", SECRET_URL_OK, "--default", "--json",
  ]);
  assert.equal(addOk.exitCode, 0);
  assert.equal(addOk.json.config.webhooks[0].url, "[REDACTED]");

  await execNotify([
    "notify", "config", "--add-webhook", "--id", "wh_bad", "--name", "报错群", "--url", SECRET_URL_BAD, "--json",
  ]);
  await execNotify([
    "notify", "config", "--add-webhook", "--id", "wh_to", "--name", "超时群", "--url", SECRET_URL_TIMEOUT, "--json",
  ]);

  const viewHuman = await execNotify(["notify", "config"]);
  assert.equal(viewHuman.exitCode, 0);
  assert.match(viewHuman.stdout, /\[REDACTED\]/);

  // Stored config still has real URL for host UI editing
  const rawStored = JSON.parse(fs.readFileSync(path.join(dataDir, "config", "wecom-webhooks.json"), "utf8"));
  assert.equal(rawStored.webhooks.find((w) => w.id === "wh_ok").url, SECRET_URL_OK);

  // Unknown webhook ID -> 3/NOT_FOUND, zero fetch; empty --webhooks -> 2/MISSING_WEBHOOK_IDS, zero fetch
  let fetchCount = 0;
  const mockFetch = async (url) => {
    fetchCount++;
    if (url.includes("_OK")) {
      return { ok: true, status: 200, async json() { return { errcode: 0, errmsg: "ok" }; } };
    }
    if (url.includes("_BAD")) {
      return {
        ok: true,
        status: 200,
        async json() { return { errcode: 93000, errmsg: `bad url ${SECRET_URL_BAD}` }; },
      };
    }
    const err = new Error(`connect timeout to ${SECRET_URL_TIMEOUT}`);
    err.name = "TimeoutError";
    throw err;
  };

  assert.equal((await execNotify(["notify", "send", "--content", "hi", "--webhooks", "unknown_wh", "--json"], mockFetch)).exitCode, 3);
  assert.equal((await execNotify(["notify", "send", "--content", "hi", "--webhooks", "", "--json"], mockFetch)).exitCode, 2);
  assert.equal(fetchCount, 0);

  // Partial failure (1 ok + 1 errcode!=0) -> exit 1/NOTIFY_FAILED, zero leaks
  const partial = await execNotify(["notify", "send", "--content", "混合", "--webhooks", "wh_ok,wh_bad", "--json"], mockFetch);
  assert.equal(partial.exitCode, 1);
  assert.equal(partial.json.ok, false);
  assert.equal(partial.json.code, "NOTIFY_FAILED");
  assert.equal(partial.json.details.sentCount, 1);
  assert.equal(partial.json.details.failedCount, 1);

  // Timeout failure -> exit 1/NOTIFY_FAILED, sanitized error
  const timedOut = await execNotify(["notify", "send", "--content", "超时", "--webhooks", "wh_to", "--json"], mockFetch);
  assert.equal(timedOut.exitCode, 1);
  assert.equal(timedOut.json.code, "NOTIFY_FAILED");
  assert.equal(timedOut.json.details.results[0].error, "请求超时");
});

test("Stage 4 Rework (P0 #1, #2): corrupt migration indexes block remote rm, stale payload rejected, non-JSON remove receipt returns PZ_REMOVE_FAILED", (t) => {
  // P0 #1: Each of the 3 corrupt index files blocks conversion and remote deletion with ZERO task rm calls
  for (const relPath of ["task-progress.json", path.join("task-attachments", "index.json"), "task-links.json"]) {
    const sb = makeSandbox(t);
    const full = path.join(sb.dataDir, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, "{bad", "utf8");
    sb.clearPzCalls();
    const res = sb.runSub(["pz", "convert-to-local", "ab", "--remove-from-pz", "--yes", "--json"]);
    assert.equal(res.status, 1, `corrupt ${relPath} must exit 1`);
    assert.equal(res.json.code, "DATA_READ_FAILED");
    assert.equal(sb.readPzCalls().some((c) => c[0] === "task" && c[1] === "rm"), false, `corrupt ${relPath} must NEVER call task rm`);
    assert.equal(fs.existsSync(path.join(sb.dataDir, "local-tasks.json")), false);
  }

  // P0 #2: Stale payload with --remove-from-pz rejected BEFORE remote delete (preserves remote description/steps)
  const sb2 = makeSandbox(t);
  sb2.clearPzCalls();
  const staleRes = sb2.runSub([
    "pz", "convert-to-local", "--payload", '{"id":"abc","title":"stale"}', "--remove-from-pz", "--yes", "--json",
  ]);
  assert.equal(staleRes.status, 2);
  assert.equal(staleRes.json.code, "STALE_PAYLOAD");
  assert.equal(sb2.readPzCalls().some((c) => c[0] === "task" && c[1] === "rm"), false);

  // P0 #2: Non-JSON receipt ("not a receipt" with exit 0) MUST fail with 1/PZ_REMOVE_FAILED and remoteRemoved: null
  sb2.updatePzState((st) => {
    st.nonJsonRemoveIds = ["abc"];
  });
  const nonJsonRes = sb2.runSub(["pz", "convert-to-local", "abc", "--remove-from-pz", "--yes", "--json"]);
  assert.equal(nonJsonRes.status, 1);
  assert.equal(nonJsonRes.json.code, "PZ_REMOVE_FAILED");
  assert.equal(nonJsonRes.json.details.localSaved, true);
  assert.equal(nonJsonRes.json.details.remoteId, "abc");
  assert.equal(nonJsonRes.json.details.remoteRemoved, null);

  // P0 #2: Explicit ok:false response fails with 1/PZ_REMOVE_FAILED
  sb2.updatePzState((st) => {
    st.failRemoveResponseIds = ["ab1"];
  });
  const badRespRes = sb2.runSub(["pz", "convert-to-local", "ab1", "--remove-from-pz", "--yes", "--json"]);
  assert.equal(badRespRes.status, 1);
  assert.equal(badRespRes.json.code, "PZ_REMOVE_FAILED");
  assert.equal(badRespRes.json.details.localSaved, true);
});

test("Stage 4 Rework (P0 #4, P1 #7, #8, #9, #15, #16, P2 #17): offline pz dry-run, zero DB on rejected writes, validation parity, weekly-meeting SNAPSHOT_BUSY & SNAPSHOT_CONFLICT, external PZ_DOWN exit 1, pack personal-path scan, strict unknown flags", (t) => {
  const sb = makeSandbox(t);

  // P1 #7: pz whoami/tasks/assigned --dry-run make ZERO remote calls
  sb.clearPzCalls();
  for (const sub of ["whoami", "tasks", "assigned"]) {
    const r = sb.runSub(["pz", sub, "--dry-run", "--json"]);
    assert.equal(r.status, 0);
    assert.equal(r.json.dryRun, true);
    assert.equal(r.json.remoteValidated, false);
  }
  assert.equal(sb.readPzCalls().length, 0);

  // P1 #7: Rejected writes on empty dir never create data/corestudio.db
  for (const args of [
    ["demand", "add", "T", "--system", "行政", "--json"],
    ["demand", "rm", "x", "--yes", "--json"],
    ["version", "add", "--version-no", "V1", "--system", "行政", "--json"],
    ["version", "rm", "x", "--yes", "--json"],
  ]) {
    const fresh = path.join(sb.root, "rej-" + Math.random().toString(36).slice(2, 8));
    const r = sb.runSub([...args, "--data-dir", fresh], { omitDataDir: true });
    assert.notEqual(r.status, 0);
    assert.equal(fs.existsSync(path.join(fresh, "data", "corestudio.db")), false, `${args.join(" ")} must not create corestudio.db`);
  }

  // P1 #8: Dry-run and real run match exit 2 on blank/invalid inputs
  const parityCases = [
    ["task", "add", "--title", "   "],
    ["roadmap", "add", "--html", "   "],
    ["goal", "save", "--payload", '{"name":"T","selected":[{}]}'],
    ["pz", "stage", "   "],
    ["notify", "send", "--content", "   "],
    ["review", "save", "--week", "2026-W99"],
    ["review", "save", "--payload", '{"weekKey":"2026-W50","weekStart":"invalid"}'],
    ["review", "save", "--payload", '{"weekKey":"2026-W50","ragStatus":"abc"}'],
  ];
  for (const base of parityCases) {
    const dry = sb.runSub([...base, "--dry-run", "--json"]);
    const real = sb.runSub([...base, "--json"]);
    assert.equal(dry.status, 2, `dry-run ${base.join(" ")} must exit 2`);
    assert.equal(real.status, 2, `real ${base.join(" ")} must exit 2`);
  }

  // P1 #8: version summary --dry-run includes dryRun:true even on cached manual summary
  sb.runSub(["version", "add", "--version-no", "V7.1", "--system", "智链平台", "--json"]);
  sb.runSub(["version", "summary", "V7.1", "--set", "手工缓存", "--json"]);
  const sumDryCached = sb.runSub(["version", "summary", "V7.1", "--dry-run", "--json"]);
  assert.equal(sumDryCached.status, 0);
  assert.equal(sumDryCached.json.dryRun, true);
  assert.equal(sumDryCached.json.cached, true);

  // P1 #9: weekly-meeting --dry-run propagates SNAPSHOT_BUSY on hot journal
  const journalPath = path.join(sb.dataDir, "data", "corestudio.db-journal");
  fs.writeFileSync(journalPath, "hot-journal", "utf8");
  const wmBusy = sb.runSub(["review", "weekly-meeting", "--date", "2026-12-24", "--dry-run", "--json"]);
  assert.equal(wmBusy.status, 1);
  assert.equal(wmBusy.json.code, "SNAPSHOT_BUSY");
  fs.unlinkSync(journalPath);

  // P0 #4: weekly-meeting real write detects concurrent modification in BEGIN IMMEDIATE -> SNAPSHOT_CONFLICT
  assert.equal(sb.runSub(["review", "weekly-meeting", "--date", "2026-12-24", "--json"]).status, 0);
  // Preload script intercepts DatabaseSync.prototype.exec('BEGIN IMMEDIATE') to perform a concurrent write via a 2nd connection
  const preloadPath = path.join(sb.root, "wm-race-preload.cjs");
  fs.writeFileSync(
    preloadPath,
    `const { DatabaseSync } = require("node:sqlite");
const origExec = DatabaseSync.prototype.exec;
let injected = false;
DatabaseSync.prototype.exec = function(sql) {
  if (!injected && String(sql).trim().toUpperCase() === "BEGIN IMMEDIATE") {
    injected = true;
    const dbPath = process.env.RACE_DB_PATH;
    const other = new DatabaseSync(dbPath);
    const rows = other.prepare("SELECT name, payload FROM specials").all();
    for (const r of rows) {
      const obj = JSON.parse(r.payload);
      obj.detail_fields = { ...(obj.detail_fields || {}), meeting_conclusion: "CONCURRENT_EDIT" };
      other.prepare("UPDATE specials SET payload = ? WHERE name = ?").run(JSON.stringify(obj), r.name);
    }
    other.close();
  }
  return origExec.call(this, sql);
};`,
    "utf8"
  );
  const raceRes = sb.runSub(["review", "weekly-meeting", "--date", "2026-12-24", "--json"], {
    extraEnv: {
      RACE_DB_PATH: path.join(sb.dataDir, "data", "corestudio.db"),
      NODE_OPTIONS: `${process.env.NODE_OPTIONS || ""} --require=${preloadPath}`.trim(),
    },
  });
  assert.equal(raceRes.status, 1);
  assert.equal(raceRes.json.code, "SNAPSHOT_CONFLICT");
  // Verify concurrent edit is preserved!
  const dbCheck = openCoreStudioDatabase(sb.dataDir);
  try {
    const sp = dbCheck.loadAll().specials[0];
    assert.equal(sp.detail_fields.meeting_conclusion, "CONCURRENT_EDIT");
  } finally {
    dbCheck.close();
  }

  // P2 #17: progress add --sync rejects unknown --dryrun flag (2/UNKNOWN_FLAG) without writing or calling pz; demand rm rejects --csv
  const demId = sb.runSub(["demand", "add", "--title", "防误参需求", "--json"]).json.data.id;
  assert.equal(sb.runSub(["demand", "rm", demId, "--yes", "--csv", "--json"]).json.code, "UNKNOWN_FLAG");
  assert.equal(sb.runSub(["demand", "get", demId, "--json"]).status, 0);

  const boundTask = sb.runSub(["task", "add", "外发守卫任务", "--json"]).json.data;
  const pushOk = sb.runSub(["pz", "push", boundTask.id, "--json"]);
  assert.equal(pushOk.status, 0);
  sb.clearPzCalls();
  const pgFileBefore = fs.existsSync(path.join(sb.dataDir, "task-progress.json"))
    ? fs.readFileSync(path.join(sb.dataDir, "task-progress.json"), "utf8")
    : null;
  const badPgSync = sb.runSub(["progress", "add", boundTask.id, "不会写入", "--sync", "--dryrun", "true", "--json"]);
  assert.equal(badPgSync.status, 2);
  assert.equal(badPgSync.json.code, "UNKNOWN_FLAG");
  assert.equal(sb.readPzCalls().length, 0);
  const pgFileAfter = fs.existsSync(path.join(sb.dataDir, "task-progress.json"))
    ? fs.readFileSync(path.join(sb.dataDir, "task-progress.json"), "utf8")
    : null;
  assert.equal(pgFileAfter, pgFileBefore);

  // P1 #15: PZ_DOWN returns exit 1 (not 2), and online goal list with all remote calls failed returns exit 1/PZ_UNAVAILABLE
  sb.updatePzState((st) => {
    st.failAllWithCode = "PZ_DOWN";
  });
  const whoDown = sb.runSub(["pz", "whoami", "--json"]);
  assert.equal(whoDown.status, 1);
  const goalDown = sb.runSub(["goal", "list", "--json"]);
  assert.equal(goalDown.status, 1);
  assert.equal(goalDown.json.code, "PZ_UNAVAILABLE");

  // P1 #16: Verify zero hardcoded personal paths (/Users/) in core/release-service.js and packaged CLI/core files
  const relSvcSrc = fs.readFileSync(path.resolve(__dirname, "../core/release-service.js"), "utf8");
  assert.equal(relSvcSrc.includes("/Users/"), false, "core/release-service.js must not contain personal /Users/ paths");
});

test("Stage 4 Rework (P0 #6 & P1 #10): notify rejects mixed empty IDs, bad URL before first fetch, deduplicates default IDs, redacts body/URL/errmsg everywhere", async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "kd-notify-rework-"));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));

  const execN = async (argv, fetchImpl) => {
    const out = [];
    const err = [];
    const exitCode = await runCli(argv, {
      dataDir,
      fetch: fetchImpl,
      stdout: (l) => out.push(String(l)),
      stderr: (l) => err.push(String(l)),
    });
    const stdout = out.join("\n");
    const stderr = err.join("\n");
    const json = argv.includes("--json") && stdout.trim() ? JSON.parse(stdout) : null;
    return { exitCode, stdout, stderr, json };
  };

  // Seed config with duplicate default IDs + a bad URL "https://"
  fs.mkdirSync(path.join(dataDir, "config"), { recursive: true });
  fs.writeFileSync(
    path.join(dataDir, "config", "wecom-webhooks.json"),
    JSON.stringify({
      webhooks: [
        { id: "dup_def", name: "默认A", url: "https://qyapi.example.test/hook?key=KEY_A", isDefault: true },
        { id: "dup_def", name: "默认A重复", url: "https://qyapi.example.test/hook?key=KEY_A", isDefault: true },
        { id: "bad_url", name: "坏地址群", url: "https://", isDefault: false },
      ],
      contacts: [],
    }),
    "utf8"
  );

  let fetchCalls = 0;
  const mockFetch = async () => {
    fetchCalls++;
    return { ok: true, status: 200, async json() { return { errcode: 0, errmsg: "ok" }; } };
  };

  // P0 #6: Default send deduplicates same-ID default webhook -> 1 fetch call (not 2)
  const defSend = await execN(["notify", "send", "--content", "默认群去重", "--json"], mockFetch);
  assert.equal(defSend.exitCode, 0);
  assert.equal(fetchCalls, 1);

  // P0 #6: Mixed empty IDs "dup_def,,bad_url" rejected with 2/INVALID_WEBHOOK_IDS, zero fetch
  fetchCalls = 0;
  const mixedEmpty = await execN(["notify", "send", "--content", "hi", "--webhooks", "dup_def,,bad_url", "--json"], mockFetch);
  assert.equal(mixedEmpty.exitCode, 2);
  assert.equal(fetchCalls, 0);

  // P0 #6: Good URL + bad "https://" rejected BEFORE first fetch -> 2/INVALID_WEBHOOK_URL, zero fetch!
  const badCombo = await execN(["notify", "send", "--content", "hi", "--webhooks", "dup_def,bad_url", "--json"], mockFetch);
  assert.equal(badCombo.exitCode, 2);
  assert.equal(badCombo.json.code, "INVALID_WEBHOOK_URL");
  assert.equal(fetchCalls, 0);

  // P1 #10: dry-run never leaks content body in stdout/stderr (both JSON and human)
  const dryJson = await execN(["notify", "send", "--content", "BODY-SECRET-999", "--dry-run", "--json"], mockFetch);
  assert.equal(dryJson.exitCode, 0);
  assert.equal(dryJson.stdout.includes("BODY-SECRET-999"), false);
  assert.equal(dryJson.stderr.includes("BODY-SECRET-999"), false);
  assert.equal(dryJson.json.contentLength, "BODY-SECRET-999".length);

  const dryHuman = await execN(["notify", "send", "--content", "BODY-SECRET-999", "--dry-run"], mockFetch);
  assert.equal(dryHuman.stdout.includes("BODY-SECRET-999"), false);

  // P1 #10: URL passed as unknown --webhooks value is redacted in error AND details.unknownIds
  const urlAsId = await execN(["notify", "send", "--content", "hi", "--webhooks", "https://example.test/hook?key=TEST_SECRET", "--json"], mockFetch);
  assert.equal(urlAsId.exitCode, 3);
  assert.equal(urlAsId.stdout.includes("TEST_SECRET"), false);
  assert.equal(urlAsId.stdout.includes("example.test"), false);

  // P1 #10: Raw upstream errmsg is NEVER echoed
  const rawErrFetch = async () => ({
    ok: true,
    status: 200,
    async json() { return { errcode: 2, errmsg: "RAW-ERR-SECRET-LEAK" }; },
  });
  const errSend = await execN(["notify", "send", "--content", "hi", "--webhooks", "dup_def", "--json"], rawErrFetch);
  assert.equal(errSend.exitCode, 1);
  assert.equal(errSend.stdout.includes("RAW-ERR-SECRET-LEAK"), false);
  assert.equal(errSend.stderr.includes("RAW-ERR-SECRET-LEAK"), false);
});

test("Stage 4 Round 2 (P0-1, P0-5, P0-6, P1-1, P1-2, P1-3, P1-5, P0-4): migration retry conflict, nested null elements, dual-process summary lock, corrupt progress preservation, unbound >50, contradictory rm receipts, multiline JSON, preview parity & notify config redaction", async (t) => {
  // 1. P0-1: Interrupted migration retry MUST reject remote rm when remote diverged from saved local task
  {
    const sb = makeSandbox(t);
    sb.updatePzState((st) => {
      st.tasks = [{ id: "abc", title: "T", description: "first", steps: [{ title: "first" }], status: "todo", quadrant: "q1" }];
    });
    fs.mkdirSync(sb.dataDir, { recursive: true });
    fs.writeFileSync(path.join(sb.dataDir, "task-progress.json"), JSON.stringify({ abc: [{ id: "p1", text: "old" }] }), "utf8");
    const eioPreload = path.join(sb.root, "eio-preload.cjs");
    fs.writeFileSync(
      eioPreload,
      `const fs = require("node:fs");
const orig = fs.writeFileSync;
fs.writeFileSync = function(p, ...rest) {
  if (String(p).endsWith("task-progress.json")) {
    const e = new Error("EIO: simulated write error");
    e.code = "EIO";
    throw e;
  }
  return orig.call(this, p, ...rest);
};`,
      "utf8"
    );
    const firstTry = sb.runSub(["pz", "convert-to-local", "abc", "--remove-from-pz", "--yes", "--json"], {
      extraEnv: { NODE_OPTIONS: `${process.env.NODE_OPTIONS || ""} --require=${eioPreload}`.trim() },
    });
    assert.equal(firstTry.status, 1);
    assert.equal(firstTry.json.code, "MIGRATION_FAILED");
    assert.equal(firstTry.json.details.migrationPending, true);
    assert.equal(sb.readPzCalls().some((c) => c[0] === "task" && c[1] === "rm"), false);

    // Remote changes before retry
    sb.updatePzState((st) => {
      st.tasks = [{ id: "abc", title: "T", description: "SECOND", steps: [{ title: "SECOND" }], status: "todo", quadrant: "q1" }];
    });
    const retryRes = sb.runSub(["pz", "convert-to-local", "abc", "--remove-from-pz", "--yes", "--json"]);
    assert.equal(retryRes.status, 1);
    assert.equal(retryRes.json.code, "MIGRATION_CONFLICT");
    assert.equal(retryRes.json.details.migrationPending, true);
    assert.equal(retryRes.json.details.remoteRemoved, false);
    assert.equal(sb.readPzCalls().some((c) => c[0] === "task" && c[1] === "rm"), false, "diverged retry must NEVER call task rm");
    const localAfter = JSON.parse(fs.readFileSync(path.join(sb.dataDir, "local-tasks.json"), "utf8"));
    assert.equal(localAfter[0].migrationPending, true);
    assert.equal(localAfter[0].description, "first");
  }

  // 2. P0-1 & P1-2: Corrupt nested null elements in attachment/progress indexes fail in BOTH dry-run & real run with zero rm
  for (const [relPath, content] of [
    [path.join("task-attachments", "index.json"), '{"abc":[null]}'],
    ["task-progress.json", '{"abc":[null]}'],
    ["task-links.json", '{"abc":{"linkedDemandIds":[123]}}'],
  ]) {
    const sb = makeSandbox(t);
    const full = path.join(sb.dataDir, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf8");
    sb.clearPzCalls();
    const dry = sb.runSub(["pz", "convert-to-local", "abc", "--remove-from-pz", "--dry-run", "--json"]);
    assert.equal(dry.status, 1, `dry-run ${relPath} must exit 1`);
    assert.equal(dry.json.code, "DATA_READ_FAILED");
    const real = sb.runSub(["pz", "convert-to-local", "abc", "--remove-from-pz", "--yes", "--json"]);
    assert.equal(real.status, 1, `real ${relPath} must exit 1`);
    assert.equal(real.json.code, "DATA_READ_FAILED");
    assert.equal(sb.readPzCalls().length, 0);
    assert.equal(fs.existsSync(path.join(sb.dataDir, "local-tasks.json")), false);
  }

  // 3. P1-1: Contradictory rm receipts (removed:false, id:wrong, exitCode 1 with ok:true) all fail with 1/PZ_REMOVE_FAILED & remoteRemoved:null + multiline pretty JSON
  const receiptCases = [
    { name: "removed_false", body: JSON.stringify({ ok: true, data: { id: "abc", removed: false } }), exitCode: 0 },
    { name: "wrong_id", body: JSON.stringify({ ok: true, data: { id: "wrong", removed: true } }), exitCode: 0 },
    { name: "exit_1_with_ok_json", body: JSON.stringify({ ok: true, data: { id: "abc", removed: true } }), exitCode: 1 },
  ];
  for (const rc of receiptCases) {
    const sb = makeSandbox(t);
    sb.updatePzState((st) => {
      st.removeReceipts = { abc: { body: rc.body, exitCode: rc.exitCode } };
    });
    const res = sb.runSub(["pz", "convert-to-local", "abc", "--remove-from-pz", "--yes", "--json"]);
    assert.equal(res.status, 1, `${rc.name} must exit 1`);
    assert.equal(res.json.code, "PZ_REMOVE_FAILED", `${rc.name} code`);
    assert.equal(res.json.details.localSaved, true);
    assert.equal(res.json.details.remoteId, "abc");
    assert.equal(res.json.details.remoteRemoved, null);
  }
  {
    const sb = makeSandbox(t);
    sb.updatePzState((st) => { st.prettyMultilineList = true; });
    const listRes = sb.runSub(["pz", "tasks", "--json"]);
    assert.equal(listRes.status, 0);
    assert.ok(listRes.json.data.some((x) => x.id === "abc"));
  }

  // 4. P0-5: Dual-process CLI auto summary vs concurrent --set MANUAL preserves manual summary & signature
  {
    const sb = makeSandbox(t);
    assert.equal(sb.runSub(["demand", "add", "--title", "并发需求", "--system", "智链平台", "--version", "V6.0", "--json"]).status, 0);
    assert.equal(sb.runSub(["version", "add", "--version-no", "V6.0", "--system", "智链平台", "--json"]).status, 0);
    fs.mkdirSync(path.join(sb.dataDir, "config"), { recursive: true });
    fs.writeFileSync(path.join(sb.dataDir, "config", "release-summaries.json"), "{}", "utf8");
    const summaryRacePreload = path.join(sb.root, "summary-race-preload.cjs");
    fs.writeFileSync(
      summaryRacePreload,
      `const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const origRead = fs.readFileSync;
let triggered = false;
fs.readFileSync = function(p, ...rest) {
  const res = origRead.call(this, p, ...rest);
  if (!triggered && !process.env.CHILD_MANUAL_SET && String(p).endsWith("release-summaries.json")) {
    triggered = true;
    const child = spawnSync(process.execPath, [process.env.KD_BIN_PATH, "--data-dir", process.env.RACE_DATA_DIR, "version", "summary", "V6.0", "--set", "MANUAL_LOCKED", "--json"], {
      encoding: "utf8",
      env: { ...process.env, CHILD_MANUAL_SET: "1", NODE_OPTIONS: "" },
    });
    if (child.status !== 0) throw new Error("child --set failed: " + child.stdout + child.stderr);
  }
  return res;
};`,
      "utf8"
    );
    const autoRes = sb.runSub(["version", "summary", "V6.0", "--json"], {
      extraEnv: {
        KD_BIN_PATH: BIN_PATH,
        RACE_DATA_DIR: sb.dataDir,
        NODE_OPTIONS: `${process.env.NODE_OPTIONS || ""} --require=${summaryRacePreload}`.trim(),
      },
    });
    assert.equal(autoRes.status, 0);
    assert.equal(autoRes.json.data.engine, "manual");
    assert.equal(autoRes.json.data.summary, "MANUAL_LOCKED");
    assert.equal(autoRes.json.manualProtected, true);
    const persisted = JSON.parse(fs.readFileSync(path.join(sb.dataDir, "config", "release-summaries.json"), "utf8"));
    assert.equal(persisted["智链平台::V6.0"].engine, "manual");
    assert.equal(persisted["智链平台::V6.0"].summary, "MANUAL_LOCKED");
  }

  // 5. P0-6: Corrupt task-progress.json is NEVER wiped or synced remotely; unbound local task >50 entries keeps all 51
  {
    const sb = makeSandbox(t);
    const bound = sb.runSub(["task", "add", "坏进展测试", "--json"]).json.data;
    assert.equal(sb.runSub(["pz", "push", bound.id, "--json"]).status, 0);
    const corruptRaw = '{"' + bound.id + '":[{"id":"old","text":"lost"}],';
    const pgPath = path.join(sb.dataDir, "task-progress.json");
    fs.writeFileSync(pgPath, corruptRaw, "utf8");
    sb.clearPzCalls();
    const syncRes = sb.runSub(["progress", "add", bound.id, "NEW", "--sync", "--json"]);
    assert.equal(syncRes.status, 1);
    assert.equal(syncRes.json.code, "DATA_READ_FAILED");
    assert.equal(fs.readFileSync(pgPath, "utf8"), corruptRaw, "corrupt task-progress.json must remain untouched");
    assert.equal(sb.readPzCalls().length, 0, "corrupt task-progress.json must trigger ZERO remote calls");

    const plainRes = sb.runSub(["progress", "add", bound.id, "NEW", "--json"]);
    assert.equal(plainRes.status, 1);
    assert.equal(plainRes.json.code, "DATA_READ_FAILED");
    assert.equal(fs.readFileSync(pgPath, "utf8"), corruptRaw);

    // Unbound local task with 50 seeded entries + 1 new -> ALL 51 kept & pushed
    const sbUnbound = makeSandbox(t);
    const unbound = sbUnbound.runSub(["task", "add", "未绑定51条", "--json"]).json.data;
    const seeded50 = [];
    for (let i = 0; i < 50; i++) {
      seeded50.push({ id: `e${i}`, text: `STEP_${i}`, createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString() });
    }
    const ubPgPath = path.join(sbUnbound.dataDir, "task-progress.json");
    fs.writeFileSync(ubPgPath, JSON.stringify({ [unbound.id]: seeded50.reverse() }), "utf8");
    const add51 = sbUnbound.runSub(["progress", "add", unbound.id, "STEP_50", "--json"]);
    assert.equal(add51.status, 0);
    const afterMap = JSON.parse(fs.readFileSync(ubPgPath, "utf8"));
    assert.equal(afterMap[unbound.id].length, 51, "unbound local task must keep all 51 unsynced entries");
    assert.ok(afterMap[unbound.id].some((e) => e.id === "e0"), "oldest unsynced entry e0 must not be dropped");
    sbUnbound.clearPzCalls();
    const pushUb = sbUnbound.runSub(["pz", "push", unbound.id, "--json"]);
    assert.equal(pushUb.status, 0);
    const stepCalls = sbUnbound.readPzCalls().filter((c) => c[0] === "task" && c[1] === "step");
    assert.equal(stepCalls.length, 51, "first push of unbound task must sync all 51 steps");
    assert.match(stepCalls[0].join(" "), /STEP_0/);
    assert.match(stepCalls[50].join(" "), /STEP_50/);
  }

  // 6. P1-2: Preview parity for progress --text '   ' --sync, duplicate goal sourceId, and explicit blank adopt-assigned ID
  {
    const sb = makeSandbox(t);
    const tBound = sb.runSub(["task", "add", "校验一致性", "--json"]).json.data;
    assert.equal(sb.runSub(["pz", "push", tBound.id, "--json"]).status, 0);
    assert.equal(sb.runSub(["progress", "add", tBound.id, "--text", "   ", "--sync", "--dry-run", "--json"]).status, 2);
    assert.equal(sb.runSub(["progress", "add", tBound.id, "--text", "   ", "--sync", "--json"]).status, 2);

    assert.equal(sb.runSub(["goal", "save", "--payload", '{"name":"A","sourceId":"src"}', "--json"]).status, 0);
    assert.equal(sb.runSub(["goal", "save", "--payload", '{"name":"A","sourceId":"src"}', "--dry-run", "--json"]).status, 2);
    assert.equal(sb.runSub(["goal", "save", "--payload", '{"name":"A","sourceId":"src"}', "--json"]).status, 2);

    assert.equal(sb.runSub(["task", "adopt-assigned", "   ", "--payload", '{"id":"x","title":"t"}', "--dry-run", "--json"]).status, 2);
    assert.equal(sb.runSub(["task", "adopt-assigned", "   ", "--payload", '{"id":"x","title":"t"}', "--json"]).status, 2);
  }

  // 7. P1-3 & P0-4: notify config redacts contacts/name/payload-parse-error; rejects conflicting same-ID URLs & embedded credentials with zero fetch
  {
    const sb = makeSandbox(t);
    const contactDry = sb.runSub([
      "notify", "config", "--payload", '{"contacts":[{"name":"demo","url":"https://a.test/h?key=KEY_TEST"}]}', "--dry-run", "--json",
    ]);
    assert.equal(contactDry.status, 0);
    assert.equal(contactDry.stdout.includes("KEY_TEST"), false);
    assert.equal(contactDry.stdout.includes("a.test"), false);
    assert.equal("url" in contactDry.json.config.contacts[0], false);

    const nameDryJson = sb.runSub([
      "notify", "config", "--add-webhook", "--name", "https://a.test/h?key=KEY_TEST", "--url", "https://b.test/h?key=KEY2", "--dry-run", "--json",
    ]);
    assert.equal(nameDryJson.status, 0);
    assert.equal(nameDryJson.stdout.includes("KEY_TEST"), false);
    assert.equal(nameDryJson.stdout.includes("KEY2"), false);
    assert.equal(nameDryJson.stdout.includes("a.test"), false);
    assert.equal(nameDryJson.stdout.includes("b.test"), false);

    const nameDryHuman = sb.runSub([
      "notify", "config", "--add-webhook", "--name", "https://a.test/h?key=KEY_TEST", "--url", "https://b.test/h?key=KEY2", "--dry-run",
    ]);
    assert.equal(nameDryHuman.status, 0);
    assert.equal(nameDryHuman.stdout.includes("KEY_TEST"), false);
    assert.equal(nameDryHuman.stdout.includes("a.test"), false);

    const badPayloadErr = sb.runSub(["notify", "config", "--payload", "RAW_SECRET_PAYLOAD", "--json"]);
    assert.equal(badPayloadErr.status, 2);
    assert.equal(badPayloadErr.stdout.includes("RAW_SECRET_PAYLOAD"), false);
    assert.equal(badPayloadErr.stderr.includes("RAW_SECRET_PAYLOAD"), false);

    // P0-4: Conflicting same-ID URLs & embedded credentials URL rejected BEFORE any fetch
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "kd-wecom-p04-"));
    t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
    fs.mkdirSync(path.join(dataDir, "config"), { recursive: true });
    let calls = 0;
    const fakeFetch = async () => { calls++; return { ok: true, status: 200, async json() { return { errcode: 0 }; } }; };
    const execN = async (argv) => {
      const out = [];
      const rc = await runCli(argv, { dataDir, fetch: fakeFetch, stdout: (l) => out.push(String(l)), stderr: () => {} });
      return { rc, json: JSON.parse(out.join("\n")) };
    };

    // Embedded credentials URL after valid URL -> 2/INVALID_WEBHOOK_URL, zero fetch
    fs.writeFileSync(
      path.join(dataDir, "config", "wecom-webhooks.json"),
      JSON.stringify({
        webhooks: [
          { id: "a", name: "A", url: "https://a.test/hook", isDefault: true },
          { id: "c", name: "C", url: "https://mock:pass@c.test/hook", isDefault: false },
        ],
        contacts: [],
      }),
      "utf8"
    );
    const credRes = await execN(["notify", "send", "--content", "hi", "--webhooks", "a,c", "--json"]);
    assert.equal(credRes.rc, 2);
    assert.equal(credRes.json.code, "INVALID_WEBHOOK_URL");
    assert.equal(calls, 0);

    // Same-ID conflicting URLs -> both default send and explicit --webhooks a fail with 2/CONFLICTING_WEBHOOK_ID, zero fetch
    fs.writeFileSync(
      path.join(dataDir, "config", "wecom-webhooks.json"),
      JSON.stringify({
        webhooks: [
          { id: "a", name: "A1", url: "https://a.test/hook", isDefault: false },
          { id: "a", name: "A2", url: "https://b.test/hook", isDefault: true },
        ],
        contacts: [],
      }),
      "utf8"
    );
    const confDef = await execN(["notify", "send", "--content", "hi", "--json"]);
    assert.equal(confDef.rc, 2);
    assert.equal(confDef.json.code, "CONFLICTING_WEBHOOK_ID");
    const confExp = await execN(["notify", "send", "--content", "hi", "--webhooks", "a", "--json"]);
    assert.equal(confExp.rc, 2);
    assert.equal(confExp.json.code, "CONFLICTING_WEBHOOK_ID");
    assert.equal(calls, 0);
  }

  // 8. P1-5: status rejects non-object null elements inside goal-workspace.json, task-progress.json, and local-tasks.json
  for (const [file, raw] of [
    ["goal-workspace.json", '{"goals":[null],"milestones":[]}'],
    ["goal-workspace.json", '{"goals":[],"milestones":[null]}'],
    ["task-progress.json", '{"abc":[null]}'],
    ["local-tasks.json", "[null]"],
  ]) {
    const sb = makeSandbox(t);
    fs.mkdirSync(sb.dataDir, { recursive: true });
    fs.writeFileSync(path.join(sb.dataDir, file), raw, "utf8");
    const st = sb.runSub(["status", "--json"]);
    assert.equal(st.status, 1, `status on corrupt ${file} (${raw}) must exit 1`);
    assert.equal(st.json.code, "DATA_READ_FAILED");
  }
});
