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

    const pgRm = await execInProcess(["progress", "rm", parentId, entryId, "--json"], { dataDir });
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
