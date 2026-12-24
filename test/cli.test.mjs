import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { runCli } = require("../core/cli/index.js");
const { openCoreStudioDatabase } = require("../core/database.js");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BIN_PATH = path.resolve(__dirname, "../bin/kd.mjs");

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "kd-cli-test-"));
}

async function execInProcess(argv, { dataDir, pzService, fetch } = {}) {
  const out = [];
  const err = [];
  const exitCode = await runCli(argv, {
    dataDir,
    pzService,
    fetch,
    stdout: (line) => out.push(String(line)),
    stderr: (line) => err.push(String(line)),
  });
  const stdoutText = out.join("\n");
  const stderrText = err.join("\n");
  let json = null;
  if (argv.includes("--json") && stdoutText.trim()) {
    json = JSON.parse(stdoutText);
  }
  return { exitCode, stdout: stdoutText, stderr: stderrText, json };
}

test("kd status --json via bin/kd.mjs returns dataDir, dbPath and counts", () => {
  const dataDir = makeTempDir();
  try {
    const res = spawnSync(process.execPath, [BIN_PATH, "status", "--data-dir", dataDir, "--json"], {
      encoding: "utf8",
    });
    assert.equal(res.status, 0, res.stderr);
    const parsed = JSON.parse(res.stdout);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.dataDir, path.resolve(dataDir));
    assert.equal(parsed.dbPath, path.join(path.resolve(dataDir), "data", "corestudio.db"));
    assert.equal(parsed.counts.demands, 0);
    assert.equal(parsed.counts.versions, 0);
    assert.equal(parsed.counts.tasks, 0);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("kd demand full lifecycle: add -> list -> get -> edit -> link -> rm --yes and 1-level hierarchy", async () => {
  const dataDir = makeTempDir();
  try {
    // Add parent demand
    const addParent = await execInProcess(
      [
        "demand",
        "add",
        "--title",
        "Token 计费体系",
        "--system",
        "智链平台",
        "--priority",
        "P0",
        "--milestone",
        "M4 商业化结算闭环",
        "--json",
      ],
      { dataDir }
    );
    assert.equal(addParent.exitCode, 0);
    assert.equal(addParent.json.ok, true);
    const parentId = addParent.json.data.id;
    assert.ok(parentId);
    assert.match(addParent.json.data.created_at, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(addParent.json.data.created_time, /^\d{2}:\d{2}$/);

    // Add child demand linked to parent
    const addChild = await execInProcess(
      [
        "demand",
        "add",
        "--title",
        "账单明细导出",
        "--system",
        "智链平台",
        "--priority",
        "P1",
        "--parent",
        parentId,
        "--json",
      ],
      { dataDir }
    );
    assert.equal(addChild.exitCode, 0);
    const childId = addChild.json.data.id;
    assert.equal(addChild.json.data.demand_fields.parent_id, parentId);

    // 1-level hierarchy constraint: cannot attach grandchild under child
    const addGrandchild = await execInProcess(
      ["demand", "add", "--title", "三级子需求", "--parent", childId, "--json"],
      { dataDir }
    );
    assert.equal(addGrandchild.exitCode, 2);
    assert.equal(addGrandchild.json.ok, false);
    assert.equal(addGrandchild.json.code, "MAX_DEPTH_EXCEEDED");

    // List with filters
    const listAll = await execInProcess(["demand", "list", "--system", "智链平台", "--subview", "unscheduled", "--json"], {
      dataDir,
    });
    assert.equal(listAll.exitCode, 0);
    assert.equal(listAll.json.total, 2);

    // Get parent includes children
    const getParent = await execInProcess(["demand", "get", parentId, "--json"], { dataDir });
    assert.equal(getParent.exitCode, 0);
    assert.equal(getParent.json.children.length, 1);
    assert.equal(getParent.json.children[0].id, childId);

    // Edit child
    const editChild = await execInProcess(
      ["demand", "edit", childId, "--status", "开发中", "--version", "V2.1", "--acceptance-date", "2027-01-20", "--json"],
      { dataDir }
    );
    assert.equal(editChild.exitCode, 0);
    assert.equal(editChild.json.data.status, "开发中");
    assert.equal(editChild.json.data.demand_fields.iteration_version, "V2.1");

    // Unlink & re-link child
    const unlinkRes = await execInProcess(["demand", "link", childId, "--clear", "--json"], { dataDir });
    assert.equal(unlinkRes.exitCode, 0);
    assert.equal(unlinkRes.json.data.demand_fields.parent_id, "");

    const relinkRes = await execInProcess(["demand", "link", childId, "--parent", parentId, "--json"], { dataDir });
    assert.equal(relinkRes.exitCode, 0);
    assert.equal(relinkRes.json.data.demand_fields.parent_id, parentId);

    // Remove without --yes must fail
    const rmNoYes = await execInProcess(["demand", "rm", parentId, "--json"], { dataDir });
    assert.equal(rmNoYes.exitCode, 2);
    assert.equal(rmNoYes.json.ok, false);

    // Remove parent with --yes must clear child's parent_id
    const rmParent = await execInProcess(["demand", "rm", parentId, "--yes", "--json"], { dataDir });
    assert.equal(rmParent.exitCode, 0);
    assert.deepEqual(rmParent.json.clearedChildIds, [childId]);

    const getChildAfter = await execInProcess(["demand", "get", childId, "--json"], { dataDir });
    assert.equal(getChildAfter.exitCode, 0);
    assert.equal(getChildAfter.json.data.demand_fields.parent_id, "");

    // Remove last remaining demand (verifies replaceRows anti-empty guard passes via deletedKeys)
    const rmChild = await execInProcess(["demand", "rm", childId, "--yes", "--json"], { dataDir });
    assert.equal(rmChild.exitCode, 0);

    // Verify DB consistency
    const db = openCoreStudioDatabase(dataDir);
    try {
      assert.equal(db.loadAll().records.length, 0);
    } finally {
      db.close();
    }
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("kd version full lifecycle: add -> list -> get -> edit -> rm --yes", async () => {
  const dataDir = makeTempDir();
  try {
    // Seed one demand linked to V2.1
    await execInProcess(
      [
        "demand",
        "add",
        "--title",
        "权限中心升级",
        "--system",
        "智链平台",
        "--version",
        "V2.1",
        "--acceptance-date",
        "2027-02-10",
        "--launch-date",
        "2027-02-15",
        "--json",
      ],
      { dataDir }
    );

    const addVer = await execInProcess(
      [
        "version",
        "add",
        "--version-no",
        "V2.1",
        "--system",
        "智链平台",
        "--uat-date",
        "2027-02-05",
        "--launch-date",
        "2027-02-12",
        "--uat-manual",
        "--json",
      ],
      { dataDir }
    );
    assert.equal(addVer.exitCode, 0);
    const verId = addVer.json.data.id;
    assert.equal(addVer.json.data.linkedDemandCount, 1);
    assert.equal(addVer.json.data.uatManual, true);
    assert.equal(addVer.json.data.effectiveUatDate, "2027-02-05");

    const listVer = await execInProcess(["version", "list", "--system", "智链平台", "--json"], { dataDir });
    assert.equal(listVer.exitCode, 0);
    assert.equal(listVer.json.total, 1);

    const getVer = await execInProcess(["version", "get", "V2.1", "--json"], { dataDir });
    assert.equal(getVer.exitCode, 0);
    assert.equal(getVer.json.data.id, verId);
    assert.equal(getVer.json.linkedDemands.length, 1);

    const editVer = await execInProcess(
      ["version", "edit", verId, "--status", "测试中", "--no-uat-manual", "--json"],
      { dataDir }
    );
    assert.equal(editVer.exitCode, 0);
    assert.equal(editVer.json.data.status, "测试中");
    assert.equal(editVer.json.data.uatManual, false);
    // When uat_manual is false, falls back to linked demand acceptance_date
    assert.equal(editVer.json.data.effectiveUatDate, "2027-02-10");

    // Remove without --yes fails
    const rmNoYes = await execInProcess(["version", "rm", verId, "--json"], { dataDir });
    assert.equal(rmNoYes.exitCode, 2);

    // Remove with --yes succeeds
    const rmVer = await execInProcess(["version", "rm", verId, "--yes", "--json"], { dataDir });
    assert.equal(rmVer.exitCode, 0);

    const db = openCoreStudioDatabase(dataDir);
    try {
      assert.equal(db.loadAll().versions.length, 0);
    } finally {
      db.close();
    }
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("kd task & progress lifecycle: inheritance, task-links.json, task-progress.json", async () => {
  const dataDir = makeTempDir();
  try {
    const addParent = await execInProcess(
      [
        "task",
        "add",
        "推进计费中心上线",
        "--quadrant",
        "q1",
        "--deadline",
        "2027-03-01",
        "--stakeholders",
        "天眼,控制塔",
        "--okr-name",
        "商业化闭环",
        "--json",
      ],
      { dataDir }
    );
    assert.equal(addParent.exitCode, 0);
    const parentId = addParent.json.data.id;

    // Add subtask without quadrant/deadline/stakeholders -> inherits from parent
    const addSub1 = await execInProcess(["task", "add-sub", parentId, "核对价格配置", "--json"], { dataDir });
    assert.equal(addSub1.exitCode, 0);
    const sub1 = addSub1.json.data;
    assert.equal(sub1.quadrant, "urgent_important");
    assert.equal(sub1.deadline, "2027-03-01");
    assert.deepEqual(sub1.stakeholders, ["天眼", "控制塔"]);
    assert.equal(sub1.okrName, "商业化闭环");

    // Add subtask with explicit deadline -> does NOT get overwritten by parent
    const addSub2 = await execInProcess(
      ["task", "add-sub", parentId, "准备验收用例", "--deadline", "2027-02-20", "--json"],
      { dataDir }
    );
    assert.equal(addSub2.exitCode, 0);
    assert.equal(addSub2.json.data.deadline, "2027-02-20");

    // Edit, move, done, undo, block, meeting, materials
    const editRes = await execInProcess(["task", "edit", parentId, "--description", "核心里程碑任务", "--json"], { dataDir });
    assert.equal(editRes.exitCode, 0);
    assert.equal(editRes.json.data.description, "核心里程碑任务");

    const moveRes = await execInProcess(["task", "move", parentId, "q2", "--json"], { dataDir });
    assert.equal(moveRes.exitCode, 0);
    assert.equal(moveRes.json.data.quadrant, "important_not_urgent");

    const doneRes = await execInProcess(["task", "done", sub1.id, "--json"], { dataDir });
    assert.equal(doneRes.exitCode, 0);
    assert.equal(doneRes.json.data.status, "done");

    const undoRes = await execInProcess(["task", "undo", sub1.id, "--json"], { dataDir });
    assert.equal(undoRes.exitCode, 0);
    assert.equal(undoRes.json.data.status, "todo");

    const blockRes = await execInProcess(
      ["task", "block", parentId, "--reasons", "等待财务确认", "--type", "waiting", "--json"],
      { dataDir }
    );
    assert.equal(blockRes.exitCode, 0);
    assert.deepEqual(blockRes.json.data.blockedReasons, ["等待财务确认"]);

    const linkRes = await execInProcess(
      [
        "task",
        "link",
        parentId,
        "--milestones",
        "M4 商业化结算闭环",
        "--versions",
        "V2.1",
        "--demands",
        "d_1001,d_1002",
        "--json",
      ],
      { dataDir }
    );
    assert.equal(linkRes.exitCode, 0);
    const linksFile = JSON.parse(fs.readFileSync(path.join(dataDir, "task-links.json"), "utf8"));
    assert.deepEqual(linksFile[parentId].linkedMilestones, ["M4 商业化结算闭环"]);
    assert.deepEqual(linksFile[parentId].linkedDemandIds, ["d_1001", "d_1002"]);
    assert.equal(linksFile[parentId].linkedVersionNo, "V2.1");

    // Progress add -> list -> rm
    const pgAdd = await execInProcess(["progress", "add", parentId, "已完成接口评审", "--json"], { dataDir });
    assert.equal(pgAdd.exitCode, 0);
    const entryId = pgAdd.json.data.id;

    const pgList = await execInProcess(["progress", "list", parentId, "--json"], { dataDir });
    assert.equal(pgList.exitCode, 0);
    assert.equal(pgList.json.total, 1);

    // P0-2: progress rm without --yes rejected, entry preserved, then deleted with --yes
    const pgRmNoYes = await execInProcess(["progress", "rm", parentId, entryId, "--json"], { dataDir });
    assert.equal(pgRmNoYes.exitCode, 2);
    assert.equal(pgRmNoYes.json.ok, false);
    assert.equal(pgRmNoYes.json.code, "CONFIRM_REQUIRED");
    const pgStillThere = await execInProcess(["progress", "list", parentId, "--json"], { dataDir });
    assert.equal(pgStillThere.json.total, 1);

    const pgRm = await execInProcess(["progress", "rm", parentId, entryId, "--yes", "--json"], { dataDir });
    assert.equal(pgRm.exitCode, 0);

    const pgListAfter = await execInProcess(["progress", "list", parentId, "--json"], { dataDir });
    assert.equal(pgListAfter.json.total, 0);

    // Task rm without --yes rejected, with --yes succeeds
    const rmNoYes = await execInProcess(["task", "rm", sub1.id, "--json"], { dataDir });
    assert.equal(rmNoYes.exitCode, 2);

    const rmYes = await execInProcess(["task", "rm", sub1.id, "--yes", "--json"], { dataDir });
    assert.equal(rmYes.exitCode, 0);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("kd goal & kd pz push with mock pzService syncs progress chronologically", async () => {
  const dataDir = makeTempDir();
  const addedSteps = [];
  let archivedOkrId = null;

  const mockPz = {
    async listOkrs() {
      return { ok: true, data: [] };
    },
    async listTeamMilestones() {
      return { ok: true, data: { okrs: [] } };
    },
    async listMilestones() {
      return { ok: true, data: [] };
    },
    async addOkr(payload) {
      return { ok: true, data: { id: "okr_remote_1", ...payload } };
    },
    async archiveOkr({ id }) {
      archivedOkrId = id;
      return { ok: true };
    },
    async addTask(payload) {
      return { ok: true, data: { id: "pz_task_1", title: payload.text } };
    },
    async editTask() {
      return { ok: true };
    },
    async moveQuadrant() {
      return { ok: true };
    },
    async toggleDone() {
      return { ok: true };
    },
    async stepAction(payload) {
      if (payload.action === "add") addedSteps.push(payload.title);
      return { ok: true };
    },
  };

  try {
    // Save goal offline
    const saveGoal = await execInProcess(
      ["goal", "save", "--kind", "goal", "--name", "年度商业化目标", "--weight", "50", "--year", "2027", "--json"],
      { dataDir, pzService: mockPz }
    );
    assert.equal(saveGoal.exitCode, 0);
    const goalId = saveGoal.json.data.id;

    // List goals offline
    const listOffline = await execInProcess(["goal", "list", "--offline", "--json"], { dataDir, pzService: mockPz });
    assert.equal(listOffline.exitCode, 0);
    assert.equal(listOffline.json.okrs.length, 1);

    // Publish goal
    const pubGoal = await execInProcess(["goal", "publish", goalId, "--json"], { dataDir, pzService: mockPz });
    assert.equal(pubGoal.exitCode, 0);

    // Add local task + 2 progress entries
    const addTask = await execInProcess(["task", "add", "同步测试任务", "--quadrant", "q1", "--json"], {
      dataDir,
      pzService: mockPz,
    });
    const taskId = addTask.json.data.id;

    // Write progress entries with distinct timestamps to test chronological ordering
    await execInProcess(["progress", "add", taskId, "第一步：完成方案", "--json"], { dataDir, pzService: mockPz });
    await new Promise((r) => setTimeout(r, 10));
    await execInProcess(["progress", "add", taskId, "第二步：完成联调", "--json"], { dataDir, pzService: mockPz });

    // Push to PlanZeal
    const pushRes = await execInProcess(["pz", "push", taskId, "--json"], { dataDir, pzService: mockPz });
    assert.equal(pushRes.exitCode, 0);
    assert.equal(pushRes.json.remoteId, "pz_task_1");
    assert.equal(addedSteps.length, 2);
    assert.match(addedSteps[0], /第一步：完成方案/);
    assert.match(addedSteps[1], /第二步：完成联调/);

    // Progress add with --sync pushes only the new entry
    const pgSync = await execInProcess(["progress", "add", taskId, "第三步：已上线", "--sync", "--json"], {
      dataDir,
      pzService: mockPz,
    });
    assert.equal(pgSync.exitCode, 0);
    assert.equal(pgSync.json.synced, true);
    assert.equal(addedSteps.length, 3);
    assert.match(addedSteps[2], /第三步：已上线/);

    // Goal rm without --yes rejected, with --yes archives remote OKR
    const rmNoYes = await execInProcess(["goal", "rm", goalId, "--json"], { dataDir, pzService: mockPz });
    assert.equal(rmNoYes.exitCode, 2);

    const rmGoal = await execInProcess(["goal", "rm", goalId, "--yes", "--json"], { dataDir, pzService: mockPz });
    assert.equal(rmGoal.exitCode, 0);
    assert.equal(archivedOkrId, "okr_remote_1");
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("kd dict get / set reads and writes meta-dict.json", async () => {
  const dataDir = makeTempDir();
  try {
    const setRes = await execInProcess(
      ["dict", "set", "--systems", "智链平台,业务中台", "--stakeholders", "天眼,控制塔", "--json"],
      { dataDir }
    );
    assert.equal(setRes.exitCode, 0);
    assert.equal(setRes.json.data.systems.length, 2);

    const getRes = await execInProcess(["dict", "get", "--json"], { dataDir });
    assert.equal(getRes.exitCode, 0);
    assert.deepEqual(getRes.json.data.stakeholders, ["天眼", "控制塔"]);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("dry-run never mutates DB or JSON, and error cases return expected exit codes", async () => {
  const dataDir = makeTempDir();
  try {
    // dry-run on demand add, task add, dict set
    const drDemand = await execInProcess(["demand", "add", "--title", "不会落盘", "--dry-run", "--json"], { dataDir });
    assert.equal(drDemand.exitCode, 0);
    assert.equal(drDemand.json.dryRun, true);

    const drTask = await execInProcess(["task", "add", "不会落盘任务", "--dry-run", "--json"], { dataDir });
    assert.equal(drTask.exitCode, 0);
    assert.equal(drTask.json.dryRun, true);
    assert.equal(fs.existsSync(path.join(dataDir, "local-tasks.json")), false);

    const listDemands = await execInProcess(["demand", "list", "--json"], { dataDir });
    assert.equal(listDemands.json.total, 0);

    // Unknown command -> exit 2
    const unknown = await execInProcess(["nonexistent", "--json"], { dataDir });
    assert.equal(unknown.exitCode, 2);
    assert.equal(unknown.json.ok, false);
    assert.equal(unknown.json.code, "UNKNOWN_COMMAND");

    // Missing required arg -> exit 2
    const missingArg = await execInProcess(["demand", "add", "--json"], { dataDir });
    assert.equal(missingArg.exitCode, 2);
    assert.equal(missingArg.json.ok, false);

    // Non-existent ID -> exit 3
    const notFound = await execInProcess(["demand", "get", "does-not-exist", "--json"], { dataDir });
    assert.equal(notFound.exitCode, 3);
    assert.equal(notFound.json.ok, false);
    assert.equal(notFound.json.code, "NOT_FOUND");

    // Ambiguous prefix -> exit 3
    const db = openCoreStudioDatabase(dataDir);
    try {
      db.saveAll({
        records: [
          { id: "dup_001", title: "需求A", tags: "智链平台", status: "规划中", demand_fields: { system: "智链平台" } },
          { id: "dup_002", title: "需求B", tags: "智链平台", status: "规划中", demand_fields: { system: "智链平台" } },
        ],
        specials: [],
        versions: [],
      });
    } finally {
      db.close();
    }
    const ambiguous = await execInProcess(["demand", "get", "dup_", "--json"], { dataDir });
    assert.equal(ambiguous.exitCode, 3);
    assert.equal(ambiguous.json.ok, false);
    assert.equal(ambiguous.json.code, "AMBIGUOUS_PREFIX");
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("M2: kd roadmap add -> list -> edit -> sync -> rm --yes", async () => {
  const dataDir = makeTempDir();
  const htmlFile = path.join(dataDir, "plan-2027.html");
  try {
    fs.writeFileSync(htmlFile, "<html><head><title>2027 规划</title></head><body><h1>2027 产品规划</h1></body></html>", "utf8");

    const addRes = await execInProcess(
      ["roadmap", "add", htmlFile, "--system", "智链平台", "--year", "2027", "--tags", "年度,AI", "--json"],
      { dataDir }
    );
    assert.equal(addRes.exitCode, 0);
    const id = addRes.json.data.id;
    assert.equal(addRes.json.data.title, "2027 产品规划");

    const listRes = await execInProcess(["roadmap", "list", "--year", "2027", "--json"], { dataDir });
    assert.equal(listRes.exitCode, 0);
    assert.ok(listRes.json.data.some((r) => r.id === id));

    const editRes = await execInProcess(["roadmap", "edit", id, "--summary", "已补充 Q2 节奏", "--json"], { dataDir });
    assert.equal(editRes.exitCode, 0);
    assert.equal(editRes.json.data.summary, "已补充 Q2 节奏");

    fs.writeFileSync(htmlFile, "<html><body><h1>2027 产品规划 V2</h1><p>更新内容</p></body></html>", "utf8");
    const syncRes = await execInProcess(["roadmap", "sync", id, "--json"], { dataDir });
    assert.equal(syncRes.exitCode, 0);
    assert.ok(syncRes.json.data.sizeBytes > 0);

    const rmNoYes = await execInProcess(["roadmap", "rm", id, "--json"], { dataDir });
    assert.equal(rmNoYes.exitCode, 2);

    const rmYes = await execInProcess(["roadmap", "rm", id, "--yes", "--json"], { dataDir });
    assert.equal(rmYes.exitCode, 0);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("M2: kd review save -> list -> rm --yes and weekly-meeting --dry-run", async () => {
  const dataDir = makeTempDir();
  try {
    const saveRes = await execInProcess(
      [
        "review",
        "save",
        "--week",
        "2026-W52",
        "--rag",
        "on_track",
        "--launched-summary",
        "本周核心版本按期上线，暂无阻断。",
        "--json",
      ],
      { dataDir }
    );
    assert.equal(saveRes.exitCode, 0);
    assert.equal(saveRes.json.data.weekKey, "2026-W52");

    const listRes = await execInProcess(["review", "list", "--week", "2026-W52", "--json"], { dataDir });
    assert.equal(listRes.exitCode, 0);
    assert.equal(listRes.json.total, 1);

    // Ensure corestudio.db exists before generating weekly meeting
    openCoreStudioDatabase(dataDir).close();
    const wmRes = await execInProcess(["review", "weekly-meeting", "--date", "2026-12-24", "--dry-run", "--json"], {
      dataDir,
    });
    assert.equal(wmRes.exitCode, 0);
    assert.equal(wmRes.json.ok, true);
    assert.equal(wmRes.json.dryRun, true);

    const rmNoYes = await execInProcess(["review", "rm", "2026-W52", "--json"], { dataDir });
    assert.equal(rmNoYes.exitCode, 2);

    const rmYes = await execInProcess(["review", "rm", "2026-W52", "--yes", "--json"], { dataDir });
    assert.equal(rmYes.exitCode, 0);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("M2: kd notify config and send with mock fetch", async () => {
  const dataDir = makeTempDir();
  const sentRequests = [];
  const mockFetch = async (url, opts) => {
    sentRequests.push({ url, body: JSON.parse(opts.body) });
    return {
      ok: true,
      status: 200,
      async json() {
        return { errcode: 0, errmsg: "ok" };
      },
    };
  };

  try {
    const addWh = await execInProcess(
      [
        "notify",
        "config",
        "--add-webhook",
        "--id",
        "wh_test",
        "--name",
        "测试协同群",
        "--url",
        "https://example.test/webhook",
        "--default",
        "--json",
      ],
      { dataDir, fetch: mockFetch }
    );
    assert.equal(addWh.exitCode, 0);
    assert.equal(addWh.json.config.webhooks.length, 1);

    const drySend = await execInProcess(
      ["notify", "send", "--content", "预览消息", "--dry-run", "--json"],
      { dataDir, fetch: mockFetch }
    );
    assert.equal(drySend.exitCode, 0);
    assert.equal(sentRequests.length, 0);

    const sendRes = await execInProcess(
      ["notify", "send", "--content", "V2.1 发版通知", "--webhooks", "wh_test", "--mentions", "easton,13800138000", "--json"],
      { dataDir, fetch: mockFetch }
    );
    assert.equal(sendRes.exitCode, 0);
    assert.equal(sendRes.json.sentCount, 1);
    assert.equal(sentRequests.length, 1);
    assert.deepEqual(sentRequests[0].body.text.mentioned_list, ["easton"]);
    assert.deepEqual(sentRequests[0].body.text.mentioned_mobile_list, ["13800138000"]);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("M2: kd demand export (--csv/--md/--xlsx) and import-wecom round-trip", async () => {
  const dataDir = makeTempDir();
  const importDir = makeTempDir();
  try {
    await execInProcess(
      [
        "demand",
        "add",
        "--title",
        "多租户配额校验",
        "--system",
        "智链平台",
        "--priority",
        "P0",
        "--version",
        "V2.2",
        "--milestone",
        "M3 Web 端正式上线",
        "--json",
      ],
      { dataDir }
    );

    const mdRes = await execInProcess(["demand", "export", "--md", "--json"], { dataDir });
    assert.equal(mdRes.exitCode, 0);
    assert.match(mdRes.json.content, /多租户配额校验/);

    const csvPath = path.join(dataDir, "out.csv");
    const csvRes = await execInProcess(["demand", "export", "--csv", "--out", csvPath, "--json"], { dataDir });
    assert.equal(csvRes.exitCode, 0);
    assert.ok(fs.existsSync(csvPath));

    const xlsxPath = path.join(dataDir, "out.xlsx");
    const xlsxRes = await execInProcess(["demand", "export", "--xlsx", "--out", xlsxPath, "--json"], { dataDir });
    assert.equal(xlsxRes.exitCode, 0);
    assert.ok(fs.existsSync(xlsxPath));

    // Import exported xlsx into a fresh dataDir
    const impDry = await execInProcess(["demand", "import-wecom", xlsxPath, "--dry-run", "--json"], {
      dataDir: importDir,
    });
    assert.equal(impDry.exitCode, 0);
    assert.equal(impDry.json.toCreateCount, 1);

    const impRes = await execInProcess(["demand", "import-wecom", xlsxPath, "--json"], { dataDir: importDir });
    assert.equal(impRes.exitCode, 0);
    assert.equal(impRes.json.createdCount, 1);

    // Re-importing same file skips duplicate
    const impDup = await execInProcess(["demand", "import-wecom", xlsxPath, "--json"], { dataDir: importDir });
    assert.equal(impDup.exitCode, 0);
    assert.equal(impDup.json.createdCount, 0);
    assert.equal(impDup.json.skippedCount, 1);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
    fs.rmSync(importDir, { recursive: true, force: true });
  }
});

test("M2: kd version docs and kd version summary", async () => {
  const dataDir = makeTempDir();
  const docsDir = path.join(dataDir, "release-out");
  try {
    await execInProcess(
      [
        "demand",
        "add",
        "--title",
        "客户端账单中心",
        "--system",
        "智链平台",
        "--version",
        "V2.5",
        "--json",
      ],
      { dataDir }
    );
    await execInProcess(
      [
        "version",
        "add",
        "--version-no",
        "V2.5",
        "--system",
        "智链平台",
        "--launch-date",
        "2027-03-15",
        "--json",
      ],
      { dataDir }
    );

    const docsRes = await execInProcess(
      ["version", "docs", "V2.5", "--out", docsDir, "--unpack", "--json"],
      { dataDir }
    );
    assert.equal(docsRes.exitCode, 0);
    assert.ok(fs.existsSync(docsRes.json.zipPath));
    assert.equal(docsRes.json.files.length, 3);
    for (const p of docsRes.json.unpackedPaths) {
      assert.ok(fs.existsSync(p), `expected ${p} to exist`);
    }

    const sumGen = await execInProcess(["version", "summary", "V2.5", "--json"], { dataDir });
    assert.equal(sumGen.exitCode, 0);
    assert.equal(sumGen.json.cached, false);
    assert.ok(sumGen.json.data.summary.length > 0);

    const sumCached = await execInProcess(["version", "summary", "V2.5", "--json"], { dataDir });
    assert.equal(sumCached.exitCode, 0);
    assert.equal(sumCached.json.cached, true);

    const sumSet = await execInProcess(
      ["version", "summary", "V2.5", "--set", "完成客户端账单中心全量交付", "--json"],
      { dataDir }
    );
    assert.equal(sumSet.exitCode, 0);
    assert.equal(sumSet.json.data.summary, "完成客户端账单中心全量交付");
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("C0: roadmap store never touches personal seed path or initializes directory on read", async () => {
  const dataDir = makeTempDir();
  try {
    const roadmapSource = fs.readFileSync(path.resolve(__dirname, "../core/roadmap-store.js"), "utf8");
    assert.equal(roadmapSource.includes("/Users/"), false, "roadmap-store.js must not hardcode personal paths");
    assert.equal(roadmapSource.includes("DEFAULT_SEED_PATH"), false, "roadmap-store.js must not contain DEFAULT_SEED_PATH");

    const listRes = await execInProcess(["roadmap", "list", "--json"], { dataDir });
    assert.equal(listRes.exitCode, 0);
    assert.deepEqual(listRes.json.data, []);
    assert.equal(fs.existsSync(path.join(dataDir, "roadmaps")), false, "roadmap list must not mkdir or initialize index");
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("P0-5a & P1-5: non-demand records stay excluded from demand queries/deletes and preserved verbatim on save; status reports records vs demands and fails on corrupt files", async () => {
  const dataDir = makeTempDir();
  try {
    await execInProcess(["dict", "set", "--systems", "智链平台,自定义域", "--json"], { dataDir });
    const db = openCoreStudioDatabase(dataDir);
    try {
      db.saveAll({
        records: [
          {
            id: "plan_1",
            title: "季度计划项",
            tags: "__demandPlan",
            plan_fields: { target: "Q1" },
            unknown_ext: { keep: 1 },
          },
          { id: "note_1", title: "随手记", tags: "智链平台", special_type: "随手杂记", type: "quickNote" },
          { id: "mat_1", title: "业务手册", tags: "智链平台", special_type: "资料记录" },
          { id: "adm_1", title: "行政事项", tags: "行政" },
          { id: "dem_custom", title: "自定义域需求", tags: "自定义域", status: "规划中", custom_extra: "preserve-me", demand_fields: { system: "自定义域", priority: "P0" } },
          { id: "dem_legacy", title: "智驱别名需求", tags: "智驱平台", status: "开发中", demand_fields: { system: "智驱平台", priority: "P1" } },
        ],
        specials: [{ name: "sp_1", title: "会议" }],
        versions: [],
      });
    } finally {
      db.close();
    }

    // List only returns real demands (custom + legacy alias)
    const listRes = await execInProcess(["demand", "list", "--json"], { dataDir });
    assert.equal(listRes.exitCode, 0);
    assert.equal(listRes.json.total, 2);
    assert.deepEqual(listRes.json.data.map((r) => r.id).sort(), ["dem_custom", "dem_legacy"]);

    // Non-demand ID rejected with 3/NOT_FOUND
    for (const nonId of ["plan_1", "note_1", "mat_1", "adm_1"]) {
      const getBad = await execInProcess(["demand", "get", nonId, "--json"], { dataDir });
      assert.equal(getBad.exitCode, 3);
      const rmBad = await execInProcess(["demand", "rm", nonId, "--yes", "--json"], { dataDir });
      assert.equal(rmBad.exitCode, 3);
    }

    // Invalid / non-demand system rejected on add & edit with 2/INVALID_SYSTEM
    for (const badSys of ["__demandPlan", "行政", "随手记", "未知系统XYZ"]) {
      const addBad = await execInProcess(["demand", "add", "--title", "坏系统", "--system", badSys, "--json"], { dataDir });
      assert.equal(addBad.exitCode, 2);
      assert.equal(addBad.json.code, "INVALID_SYSTEM");
    }

    // Add a new demand and verify non-demand records, order, plan_fields, unknown_ext are preserved
    const addOk = await execInProcess(["demand", "add", "--title", "新增自定义需求", "--system", "自定义域", "--json"], { dataDir });
    assert.equal(addOk.exitCode, 0);

    const dbCheck = openCoreStudioDatabase(dataDir);
    try {
      const all = dbCheck.loadAll().records;
      assert.equal(all.length, 7);
      const planRec = all.find((r) => r.id === "plan_1");
      assert.deepEqual(planRec.plan_fields, { target: "Q1" });
      assert.deepEqual(planRec.unknown_ext, { keep: 1 });
      const customRec = all.find((r) => r.id === "dem_custom");
      assert.equal(customRec.custom_extra, "preserve-me");
    } finally {
      dbCheck.close();
    }

    // kd status reports counts.demands=3, counts.records=7, roadmaps, reviews, enginesNode, sqliteAvailable
    const statusRes = await execInProcess(["status", "--json"], { dataDir });
    assert.equal(statusRes.exitCode, 0);
    assert.equal(statusRes.json.counts.demands, 3);
    assert.equal(statusRes.json.counts.records, 7);
    assert.equal(statusRes.json.counts.roadmaps, 0);
    assert.equal(statusRes.json.counts.reviews, 0);
    assert.equal(statusRes.json.sqliteAvailable, true);
    assert.equal(statusRes.json.nodeCompatible, true);
    assert.ok(statusRes.json.enginesNode);

    // Corrupted JSON store -> status fails with 1/DATA_READ_FAILED instead of 0
    fs.writeFileSync(path.join(dataDir, "goal-workspace.json"), "{corrupt", "utf8");
    const corruptStatus = await execInProcess(["status", "--json"], { dataDir });
    assert.equal(corruptStatus.exitCode, 1);
    assert.equal(corruptStatus.json.code, "DATA_READ_FAILED");
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("P1-4: version-demand bidirectional linking, V2.1 vs V2.10 isolation, canceled date exclusion, manual summary protection", async () => {
  const dataDir = makeTempDir();
  try {
    // Seed demands: V2.1 active, V2.1 canceled (later date), V2.10 active, 业务中台 V2.1 active
    const d1 = (await execInProcess(["demand", "add", "--title", "V2.1核心功能", "--system", "智链平台", "--version", "V2.1", "--acceptance-date", "2027-02-10", "--launch-date", "2027-02-15", "--json"], { dataDir })).json.data;
    const dCanceled = (await execInProcess(["demand", "add", "--title", "V2.1已取消功能", "--system", "智链平台", "--version", "V2.1", "--status", "已取消", "--acceptance-date", "2027-05-01", "--launch-date", "2027-05-10", "--json"], { dataDir })).json.data;
    const d210 = (await execInProcess(["demand", "add", "--title", "V2.10功能", "--system", "智链平台", "--version", "V2.10", "--acceptance-date", "2027-03-01", "--launch-date", "2027-03-05", "--json"], { dataDir })).json.data;
    const dBiz = (await execInProcess(["demand", "add", "--title", "中台V2.1功能", "--system", "业务中台", "--version", "V2.1", "--acceptance-date", "2027-04-01", "--launch-date", "2027-04-05", "--json"], { dataDir })).json.data;

    // Demand list --version V2.1 must NOT match V2.10
    const listV21 = await execInProcess(["demand", "list", "--system", "智链平台", "--version", "V2.1", "--json"], { dataDir });
    assert.equal(listV21.json.total, 2);
    assert.equal(listV21.json.data.some((d) => d.id === d210.id), false);

    // Create two versions with same version_no in different systems
    const vIchain = (await execInProcess(["version", "add", "--version-no", "V2.1", "--system", "智链平台", "--json"], { dataDir })).json.data;
    const vBiz = (await execInProcess(["version", "add", "--version-no", "V2.1", "--system", "业务中台", "--json"], { dataDir })).json.data;

    // Ambiguous lookup by bare V2.1 -> exit 3
    const amb = await execInProcess(["version", "get", "V2.1", "--json"], { dataDir });
    assert.equal(amb.exitCode, 3);
    assert.equal(amb.json.code, "AMBIGUOUS_PREFIX");

    // Get vIchain: includes canceled demand in linkedDemands, excludes V2.10 & 业务中台, ignores canceled demand's later date!
    const getIc = await execInProcess(["version", "get", vIchain.id, "--json"], { dataDir });
    assert.equal(getIc.exitCode, 0);
    assert.equal(getIc.json.linkedDemands.length, 2);
    assert.equal(getIc.json.linkedDemands.some((d) => d.id === dCanceled.id), true);
    assert.equal(getIc.json.data.effectiveUatDate, "2027-02-10");
    assert.equal(getIc.json.data.effectiveLaunchDate, "2027-02-15");

    // Manual summary protection & signature recompute
    const s1 = await execInProcess(["version", "summary", vIchain.id, "--json"], { dataDir });
    assert.equal(s1.json.cached, false);
    // Changing demand title (same count!) invalidates auto-generated summary cache
    await execInProcess(["demand", "edit", d1.id, "--title", "V2.1新标题能力", "--json"], { dataDir });
    const s2 = await execInProcess(["version", "summary", vIchain.id, "--json"], { dataDir });
    assert.equal(s2.json.cached, false);
    assert.match(s2.json.data.summary, /V2\.1新标题能力/);

    // Different system V2.1 has separate cache key (no cross-system summary bleed)
    const sBiz = await execInProcess(["version", "summary", vBiz.id, "--json"], { dataDir });
    assert.equal(sBiz.json.cached, false);
    assert.match(sBiz.json.data.summary, /中台V2\.1功能/);

    // Manual --set is protected across demand changes until explicit --refresh
    const sManual = await execInProcess(["version", "summary", vIchain.id, "--set", "手工锁定总结", "--json"], { dataDir });
    assert.equal(sManual.json.data.engine, "manual");
    await execInProcess(["demand", "edit", d1.id, "--title", "再次改名", "--json"], { dataDir });
    const sStillManual = await execInProcess(["version", "summary", vIchain.id, "--json"], { dataDir });
    assert.equal(sStillManual.json.cached, true);
    assert.equal(sStillManual.json.data.summary, "手工锁定总结");
    const sRefreshed = await execInProcess(["version", "summary", vIchain.id, "--refresh", "--json"], { dataDir });
    assert.equal(sRefreshed.json.cached, false);
    assert.match(sRefreshed.json.data.summary, /再次改名/);

    // Rename vIchain V2.1 -> V2.1.1 updates d1 & dCanceled, leaves dBiz untouched!
    const ren = await execInProcess(["version", "edit", vIchain.id, "--version-no", "V2.1.1", "--json"], { dataDir });
    assert.equal(ren.exitCode, 0);
    assert.equal((await execInProcess(["demand", "get", d1.id, "--json"], { dataDir })).json.data.demand_fields.iteration_version, "V2.1.1");
    assert.equal((await execInProcess(["demand", "get", dBiz.id, "--json"], { dataDir })).json.data.demand_fields.iteration_version, "V2.1");

    // Delete vIchain clears d1's version fields, keeps dBiz untouched
    const rmV = await execInProcess(["version", "rm", vIchain.id, "--yes", "--json"], { dataDir });
    assert.equal(rmV.exitCode, 0);
    assert.equal((await execInProcess(["demand", "get", d1.id, "--json"], { dataDir })).json.data.demand_fields.iteration_version, "");
    assert.equal((await execInProcess(["demand", "get", dBiz.id, "--json"], { dataDir })).json.data.demand_fields.iteration_version, "V2.1");

    // Delete dBiz clears linked_demand_ids on vBiz
    await execInProcess(["version", "edit", vBiz.id, "--demands", dBiz.id, "--json"], { dataDir });
    await execInProcess(["demand", "rm", dBiz.id, "--yes", "--json"], { dataDir });
    const vBizAfter = (await execInProcess(["version", "get", vBiz.id, "--json"], { dataDir })).json.data;
    assert.deepEqual(vBizAfter.linked_demand_ids, []);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("P1-2: kd progress add --sync only appends steps and rejects unknown/unlinked tasks without writing", async () => {
  const dataDir = makeTempDir();
  const calls = [];
  const mockPz = {
    async addTask() { calls.push("addTask"); return { ok: true, data: { id: "pz_1" } }; },
    async editTask() { calls.push("editTask"); return { ok: true }; },
    async moveQuadrant() { calls.push("moveQuadrant"); return { ok: true }; },
    async toggleDone() { calls.push("toggleDone"); return { ok: true }; },
    async stepAction(p) { calls.push(`step:${p.title}`); return { ok: true }; },
  };
  try {
    // Unknown task -> 3/NOT_FOUND, zero progress file created
    const badTask = await execInProcess(["progress", "add", "missing_id", "进展", "--sync", "--json"], { dataDir, pzService: mockPz });
    assert.equal(badTask.exitCode, 3);
    assert.equal(fs.existsSync(path.join(dataDir, "task-progress.json")), false);

    // Unlinked local task -> 2/PZ_NOT_LINKED, zero progress written
    const t = (await execInProcess(["task", "add", "未推送任务", "--json"], { dataDir, pzService: mockPz })).json.data;
    const unlinked = await execInProcess(["progress", "add", t.id, "不会写入", "--sync", "--json"], { dataDir, pzService: mockPz });
    assert.equal(unlinked.exitCode, 2);
    assert.equal(unlinked.json.code, "PZ_NOT_LINKED");
    assert.equal(fs.existsSync(path.join(dataDir, "task-progress.json")), false);

    // Push once, clear calls, then progress add --sync must ONLY call stepAction!
    await execInProcess(["pz", "push", t.id, "--json"], { dataDir, pzService: mockPz });
    calls.length = 0;
    const synced = await execInProcess(["progress", "add", t.id, "增量步骤A", "--sync", "--json"], { dataDir, pzService: mockPz });
    assert.equal(synced.exitCode, 0);
    assert.equal(synced.json.synced, true);
    assert.equal(calls.length, 1);
    assert.match(calls[0], /^step:.*增量步骤A/);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("P0 #3: exact non-demand ID never prefix-matches another demand, and dict default system skips non-demand categories", async () => {
  const dataDir = makeTempDir();
  try {
    const db = openCoreStudioDatabase(dataDir);
    try {
      db.saveAll({
        records: [
          { id: "z", title: "行政项", tags: "行政" },
          { id: "a", title: "资料项", tags: "智链平台", special_type: "资料记录" },
          { id: "a1", title: "真实需求A1", tags: "智链平台", status: "规划中", demand_fields: { system: "智链平台" } },
        ],
        specials: [],
        versions: [],
      });
    } finally {
      db.close();
    }

    // Exact non-demand ID 'a' MUST return 3/NOT_FOUND and NEVER delete 'a1'
    const rmNonDemand = await execInProcess(["demand", "rm", "a", "--yes", "--json"], { dataDir });
    assert.equal(rmNonDemand.exitCode, 3);
    assert.equal(rmNonDemand.json.code, "NOT_FOUND");
    const listAfter = await execInProcess(["demand", "list", "--json"], { dataDir });
    assert.equal(listAfter.json.total, 1);
    assert.equal(listAfter.json.data[0].id, "a1");

    // Dict first system is non-demand '行政' -> default system skips '行政' and picks '智链平台'
    await execInProcess(["dict", "set", "--systems", "行政,智链平台", "--json"], { dataDir });
    const addDem = await execInProcess(["demand", "add", "--title", "默认系统测试", "--json"], { dataDir });
    assert.equal(addDem.exitCode, 0);
    assert.equal(addDem.json.data.tags, "智链平台");
    const addVer = await execInProcess(["version", "add", "--version-no", "V8.0", "--json"], { dataDir });
    assert.equal(addVer.exitCode, 0);
    assert.equal(addVer.json.data.system, "智链平台");
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test("P1 #11, #12, #13, #15: unsynced >50 protection, remoteId milestone publish, version relink & composite version removal, status corrupt schemas", async () => {
  const dataDir = makeTempDir();
  try {
    // P1 #11: 50 pre-existing unsynced progress entries + 1 new entry -> ALL 51 kept & synced
    const steps = [];
    const mockPz = {
      async addTask(p) { return { ok: true, data: { id: "pz_51", title: p.text } }; },
      async editTask() { return { ok: true }; },
      async moveQuadrant() { return { ok: true }; },
      async toggleDone() { return { ok: true }; },
      async stepAction(p) { steps.push(p.title); return { ok: true }; },
      async addOkr(p) { return { ok: true, data: { id: "okr_R", ...p } }; },
      async addMilestone(p) { return { ok: true, data: { id: "ms_R", ...p } }; },
    };
    const t = (await execInProcess(["task", "add", "50条进展测试", "--json"], { dataDir, pzService: mockPz })).json.data;
    await execInProcess(["pz", "push", t.id, "--json"], { dataDir, pzService: mockPz });
    const seededEntries = [];
    for (let i = 0; i < 50; i++) {
      seededEntries.push({
        id: `pg_seed_${i}`,
        text: `N${i}`,
        createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(),
      });
    }
    fs.writeFileSync(path.join(dataDir, "task-progress.json"), JSON.stringify({ [t.id]: seededEntries.reverse() }), "utf8");
    const add51 = await execInProcess(["progress", "add", t.id, "NEW51", "--sync", "--json"], { dataDir, pzService: mockPz });
    assert.equal(add51.exitCode, 0);
    assert.equal(steps.length, 51, "all 50 unsynced + 1 new progress entries must be preserved and synced");
    assert.match(steps[0], /N0/);
    assert.match(steps[50], /NEW51/);

    // P1 #12: Goal published -> remoteId 'okr_R' -> milestone saved with --goal-id okr_R -> publish dry-run & real both sync it
    const addedMilestones = [];
    mockPz.addMilestone = async (p) => { addedMilestones.push(p); return { ok: true, data: { id: "ms_R", ...p } }; };
    const g = (await execInProcess(["goal", "save", "--kind", "goal", "--name", "主目标", "--weight", "50", "--year", "2027", "--json"], { dataDir, pzService: mockPz })).json.data;
    await execInProcess(["goal", "publish", g.id, "--json"], { dataDir, pzService: mockPz });
    const m = await execInProcess(["goal", "save", "--kind", "milestone", "--goal-id", "okr_R", "--title", "远端ID里程碑", "--year", "2027", "--quarter", "1", "--json"], { dataDir, pzService: mockPz });
    assert.equal(m.exitCode, 0);
    assert.equal(m.json.data.goalId, g.id);
    const pubDry = await execInProcess(["goal", "publish", "okr_R", "--dry-run", "--json"], { dataDir, pzService: mockPz });
    assert.equal(pubDry.json.dirtyMilestoneCount, 1);
    assert.equal(pubDry.json.unchanged, false);
    const pubReal = await execInProcess(["goal", "publish", "okr_R", "--json"], { dataDir, pzService: mockPz });
    assert.equal(pubReal.exitCode, 0);
    assert.equal(pubReal.json.unchanged, false);
    assert.equal(addedMilestones.length, 1);
    assert.equal(addedMilestones[0].okr, "okr_R");
    const gwAfter = JSON.parse(fs.readFileSync(path.join(dataDir, "goal-workspace.json"), "utf8"));
    assert.equal(gwAfter.milestones.find((x) => x.id === m.json.data.id).dirty, false);

    // P0-3 & P1 #13: Re-submitting --demands & re-linking V1.0 -> V2.0 MUST preserve unrelated version=V8.0 & planned_version=V9.0!
    const demRelink = (await execInProcess(["demand", "add", "--title", "改挂需求", "--system", "智链平台", "--version", "V1.0", "--json"], { dataDir })).json.data;
    // Inject unrelated version=V8.0 and planned_version=V9.0 on demRelink
    const { openCoreStudioDatabase } = require("../core/database.js");
    const dbSeed = openCoreStudioDatabase(dataDir);
    try {
      const snap = dbSeed.loadAll();
      const nextRecs = snap.records.map((r) =>
        r.id === demRelink.id
          ? { ...r, demand_fields: { ...r.demand_fields, iteration_version: "V1.0", version: "V8.0", planned_version: "V9.0" } }
          : r
      );
      dbSeed.saveAll({ records: nextRecs, specials: snap.specials, versions: snap.versions, baseRevision: snap.revision });
    } finally {
      dbSeed.close();
    }
    const v1 = (await execInProcess(["version", "add", "--version-no", "V1.0", "--system", "智链平台", "--demands", demRelink.id, "--json"], { dataDir })).json.data;
    assert.ok((await execInProcess(["version", "get", v1.id, "--json"], { dataDir })).json.data.linked_demand_ids.includes(demRelink.id));
    // Re-submit identical --demands on v1 -> V8.0 & V9.0 MUST stay untouched
    await execInProcess(["version", "edit", v1.id, "--demands", demRelink.id, "--json"], { dataDir });
    const dAfterResubmit = (await execInProcess(["demand", "get", demRelink.id, "--json"], { dataDir })).json.data.demand_fields;
    assert.equal(dAfterResubmit.iteration_version, "V1.0");
    assert.equal(dAfterResubmit.version, "V8.0");
    assert.equal(dAfterResubmit.planned_version, "V9.0");

    // Re-link to v2 (V2.0) -> V1.0 becomes V2.0, v1 count drops to 0, V8.0 & V9.0 STILL untouched!
    const v2 = (await execInProcess(["version", "add", "--version-no", "V2.0", "--system", "智链平台", "--json"], { dataDir })).json.data;
    await execInProcess(["version", "edit", v2.id, "--demands", demRelink.id, "--json"], { dataDir });
    const dAfterRelink = (await execInProcess(["demand", "get", demRelink.id, "--json"], { dataDir })).json.data.demand_fields;
    assert.equal(dAfterRelink.iteration_version, "V2.0");
    assert.equal(dAfterRelink.version, "V8.0");
    assert.equal(dAfterRelink.planned_version, "V9.0");
    assert.equal((await execInProcess(["version", "get", v1.id, "--json"], { dataDir })).json.data.linkedDemandCount, 0);
    assert.equal((await execInProcess(["version", "get", v2.id, "--json"], { dataDir })).json.data.linkedDemandCount, 1);

    const demComp = (await execInProcess(["demand", "add", "--title", "组合版本需求", "--system", "智链平台", "--version", "V2.1 / V2.10", "--json"], { dataDir })).json.data;
    const v21 = (await execInProcess(["version", "add", "--version-no", "V2.1", "--system", "智链平台", "--json"], { dataDir })).json.data;
    const rmV21 = await execInProcess(["version", "rm", v21.id, "--yes", "--json"], { dataDir });
    assert.equal(rmV21.exitCode, 0);
    assert.deepEqual(rmV21.json.clearedDemandIds, [demComp.id]);
    assert.equal((await execInProcess(["demand", "get", demComp.id, "--json"], { dataDir })).json.data.demand_fields.iteration_version, "V2.10");

    // P1 #15: status rejects structural JSON corruption & corrupt SQLite with 1/DATA_READ_FAILED
    const badGoalDir = makeTempDir();
    try {
      fs.writeFileSync(path.join(badGoalDir, "goal-workspace.json"), JSON.stringify({ goals: "bad", milestones: [] }), "utf8");
      const r1 = await execInProcess(["status", "--json"], { dataDir: badGoalDir });
      assert.equal(r1.exitCode, 1);
      assert.equal(r1.json.code, "DATA_READ_FAILED");
    } finally {
      fs.rmSync(badGoalDir, { recursive: true, force: true });
    }
    const badPgDir = makeTempDir();
    try {
      fs.writeFileSync(path.join(badPgDir, "task-progress.json"), JSON.stringify({ abc: "no" }), "utf8");
      const r2 = await execInProcess(["status", "--json"], { dataDir: badPgDir });
      assert.equal(r2.exitCode, 1);
      assert.equal(r2.json.code, "DATA_READ_FAILED");
    } finally {
      fs.rmSync(badPgDir, { recursive: true, force: true });
    }
    const badDbDir = makeTempDir();
    try {
      fs.mkdirSync(path.join(badDbDir, "data"), { recursive: true });
      fs.writeFileSync(path.join(badDbDir, "data", "corestudio.db"), "corrupt-bytes", "utf8");
      const r3 = await execInProcess(["status", "--json"], { dataDir: badDbDir });
      assert.equal(r3.exitCode, 1);
      assert.equal(r3.json.code, "DATA_READ_FAILED");
    } finally {
      fs.rmSync(badDbDir, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
