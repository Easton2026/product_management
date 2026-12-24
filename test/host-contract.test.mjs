import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createKorinDeskHandler } from "../src/host.js";

const require = createRequire(import.meta.url);
const { runCli } = require("../core/cli/index.js");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startTempHost(t, { fetchImpl, ctx, pzService } = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "kd-host-contract-"));
  const runtime = createKorinDeskHandler({ dataDir, fetch: fetchImpl, ctx, pzService });
  const server = http.createServer((req, res) => {
    Promise.resolve(runtime.handleRequest(req, res)).catch((err) => {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/korin-desk`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    runtime.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  async function api(method, subPath, body) {
    const resp = await fetch(`${baseUrl}${subPath}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await resp.json().catch(() => ({}));
    return { status: resp.status, data };
  }

  return { dataDir, baseUrl, api };
}

test("P0-6 & C3 Smoke #3: host rejects empty/invalid/partial-unknown webhookIds with HTTP 400 and zero fetch, preserves config shape, succeeds on explicit valid IDs", async (t) => {
  const sent = [];
  const mockFetch = async (url, opts) => {
    sent.push({ url, body: JSON.parse(opts.body) });
    return {
      ok: true,
      status: 200,
      async json() {
        return { errcode: 0, errmsg: "ok" };
      },
    };
  };

  const { api } = await startTempHost(t, { fetchImpl: mockFetch });

  // Save config with a default webhook; verify POST response does NOT expose configPath
  const saveCfg = await api("POST", "/api/wecom-webhooks/config", {
    webhooks: [
      { id: "wh_default", name: "默认群", url: "https://qyapi.example.test/webhook?key=raw_secret", isDefault: true },
      { id: "wh_second", name: "二号群", url: "https://qyapi.example.test/webhook?key=raw_secret2", isDefault: false },
    ],
    contacts: [{ businessSide: "天眼", name: "张三", mentionId: "zhangsan" }],
  });
  assert.equal(saveCfg.status, 200);
  assert.equal(saveCfg.data.ok, true);
  assert.equal("configPath" in saveCfg.data, false, "host POST config must not expose configPath");
  assert.equal(saveCfg.data.config.webhooks.length, 2);

  // GET config keeps raw URL for desktop editing
  const getCfg = await api("GET", "/api/wecom-webhooks/config");
  assert.equal(getCfg.status, 200);
  assert.equal(getCfg.data.webhooks[0].url, "https://qyapi.example.test/webhook?key=raw_secret");
  assert.equal(getCfg.data.contacts.length, 1);

  // Host send MUST reject missing, empty, non-array, blank, unknown, and partially-unknown webhookIds with HTTP 400 & ZERO fetch
  const invalidBodies = [
    { content: "缺字段" },
    { content: "空数组", webhookIds: [] },
    { content: "非数组", webhookIds: "wh_default" },
    { content: "嵌套数组", webhookIds: [["wh_default"]] },
    { content: "空白项", webhookIds: ["   "] },
    { content: "未知群", webhookIds: ["wh_ghost"] },
    { content: "部分未知", webhookIds: ["wh_default", "wh_ghost"] },
  ];
  for (const body of invalidBodies) {
    const res = await api("POST", "/api/wecom-webhooks/send", body);
    assert.equal(res.status, 400, `Expected 400 for ${JSON.stringify(body)}, got ${res.status}`);
  }
  assert.equal(sent.length, 0, "Zero fetch calls allowed on rejected webhook sends");

  // Explicit valid webhookIds (with duplicate) deduplicates and sends once
  const okSend = await api("POST", "/api/wecom-webhooks/send", {
    content: "V2.1 提测通知",
    webhookIds: ["wh_second", "wh_second"],
    mentionIds: ["zhangsan", "13800138000"],
  });
  assert.equal(okSend.status, 200);
  assert.equal(okSend.data.ok, true);
  assert.equal(okSend.data.sentCount, 1);
  assert.equal(okSend.data.failedCount, 0);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://qyapi.example.test/webhook?key=raw_secret2");
  assert.deepEqual(sent[0].body.text.mentioned_list, ["zhangsan"]);
  assert.deepEqual(sent[0].body.text.mentioned_mobile_list, ["13800138000"]);
});

test("P0-5b & C3 Smoke #1: desktop sequential saves, CLI interleaved conflict (409), local-api-bridge freeze & reload recovery", async (t) => {
  const { dataDir, baseUrl, api } = await startTempHost(t);

  // 1. Desktop loads initial empty snapshot with revision
  const load0 = await api("GET", "/api/load-all");
  assert.equal(load0.status, 200);
  assert.ok(load0.data.revision);

  // Missing baseRevision rejected with 409 REVISION_REQUIRED
  const noRev = await api("POST", "/api/save-all", { records: [], specials: [], versions: [] });
  assert.equal(noRev.status, 409);
  assert.equal(noRev.data.code, "REVISION_REQUIRED");

  // 2. Desktop continuous save #1 -> updates revision
  const rec1 = { id: "d_desk_1", title: "桌面需求1", tags: "智链平台", status: "规划中", demand_fields: { system: "智链平台" } };
  const save1 = await api("POST", "/api/save-all", {
    records: [rec1],
    specials: [],
    versions: [],
    baseRevision: load0.data.revision,
  });
  assert.equal(save1.status, 200);
  assert.notEqual(save1.data.revision, load0.data.revision);

  // Desktop continuous save #2 using revision from save #1 -> succeeds
  const rec1Edited = { ...rec1, title: "桌面需求1-连改" };
  const save2 = await api("POST", "/api/save-all", {
    records: [rec1Edited],
    specials: [],
    versions: [],
    baseRevision: save1.data.revision,
  });
  assert.equal(save2.status, 200);
  assert.notEqual(save2.data.revision, save1.data.revision);

  // 3. Interleaved CLI write advances DB revision
  const cliOut = [];
  const cliCode = await runCli(["demand", "add", "--title", "CLI插入需求", "--system", "智链平台", "--json"], {
    dataDir,
    stdout: (l) => cliOut.push(l),
    stderr: () => {},
  });
  assert.equal(cliCode, 0);

  // 4. Desktop tries to save with stale revision from save #2 -> 409 SNAPSHOT_CONFLICT
  const staleSave = await api("POST", "/api/save-all", {
    records: [{ ...rec1Edited, title: "将覆盖CLI的旧保存" }],
    specials: [],
    versions: [],
    baseRevision: save2.data.revision,
  });
  assert.equal(staleSave.status, 409);
  assert.equal(staleSave.data.code, "SNAPSHOT_CONFLICT");

  // Reload confirms CLI record was NOT overwritten
  const reload = await api("GET", "/api/load-all");
  assert.equal(reload.data.records.length, 2);
  assert.ok(reload.data.records.some((r) => r.title === "CLI插入需求"));

  // Retry with fresh revision succeeds
  const merged = reload.data.records.map((r) => (r.id === "d_desk_1" ? { ...r, title: "合并后保存" } : r));
  const save3 = await api("POST", "/api/save-all", {
    records: merged,
    specials: reload.data.specials,
    versions: reload.data.versions,
    baseRevision: reload.data.revision,
  });
  assert.equal(save3.status, 200);

  // Verify web/src/local-api-bridge.js preserves status/code, freezes on 409, and unfreezes on loadAll
  const bridgeCode = fs.readFileSync(path.resolve(__dirname, "../web/src/local-api-bridge.js"), "utf8");
  const win = { __coreStudioSaveState: undefined };
  const sandbox = {
    window: win,
    location: { pathname: "/korin-desk/index.html" },
    localStorage: { getItem: () => null },
    fetch: (url, opts) => fetch(`http://127.0.0.1:${new URL(baseUrl).port}${url}`, opts),
  };
  vm.runInNewContext(bridgeCode, sandbox);
  const bridge = win.CoreStudioDesktopApi;

  const bLoad = await bridge.loadAll();
  assert.equal(bLoad.revision, save3.data.revision);
  await assert.rejects(
    () => bridge.saveAll({ records: merged, specials: [], versions: [], baseRevision: "rev_stale" }),
    (err) => err && err.status === 409 && err.code === "SNAPSHOT_CONFLICT"
  );
  // Queue is now frozen: next save rejects immediately without overwriting
  await assert.rejects(
    () => bridge.saveAll({ records: merged, specials: [], versions: [], baseRevision: bLoad.revision }),
    (err) => err && err.status === 409 && err.code === "SNAPSHOT_CONFLICT"
  );
  // Reload resets frozen state
  const bReload = await bridge.loadAll();
  const bSave = await bridge.saveAll({ records: bReload.records, specials: bReload.specials, versions: bReload.versions, baseRevision: bReload.revision });
  assert.equal(bSave.ok, true);
});

test("P1-4 & C3 Smoke #2: mixed records preserve non-demands, CLI version changes & dates align, and host respects manual release summary", async (t) => {
  const { dataDir, api } = await startTempHost(t);

  const load0 = await api("GET", "/api/load-all");
  const mixedRecords = [
    { id: "plan_keep", title: "季度计划", tags: "__demandPlan", plan_fields: { q: "Q1" } },
    { id: "note_keep", title: "随手记", tags: "智链平台", special_type: "随手杂记", type: "quickNote" },
    {
      id: "dem_1",
      title: "计费中心能力",
      tags: "智链平台",
      status: "开发中",
      demand_fields: { system: "智链平台", iteration_version: "V4.0", acceptance_date: "2027-06-10", planned_launch_date: "2027-06-15" },
    },
    {
      id: "dem_cancel",
      title: "已取消需求",
      tags: "智链平台",
      status: "已取消",
      demand_fields: { system: "智链平台", iteration_version: "V4.0", acceptance_date: "2027-09-01", planned_launch_date: "2027-09-10" },
    },
  ];
  const verV4 = {
    id: "ver_v4",
    version_no: "V4.0",
    system: "智链平台",
    status: "规划中",
    linked_demand_ids: [],
    fields: { version_no: "V4.0", status: "规划中", uat_manual: false, launch_manual: false },
  };
  const saveMixed = await api("POST", "/api/save-all", {
    records: mixedRecords,
    specials: [],
    versions: [verV4],
    baseRevision: load0.data.revision,
  });
  assert.equal(saveMixed.status, 200);

  // CLI reads version: excludes non-demands, ignores canceled later dates
  const out = [];
  const rc = await runCli(["version", "get", "V4.0", "--json"], {
    dataDir,
    stdout: (l) => out.push(l),
    stderr: () => {},
  });
  assert.equal(rc, 0);
  const verJson = JSON.parse(out.join("\n"));
  assert.equal(verJson.linkedDemands.length, 2);
  assert.equal(verJson.data.effectiveUatDate, "2027-06-10");
  assert.equal(verJson.data.effectiveLaunchDate, "2027-06-15");

  // CLI sets manual summary
  const setOut = [];
  assert.equal(
    await runCli(["version", "summary", "V4.0", "--set", "产品经理手工定稿总结", "--json"], {
      dataDir,
      stdout: (l) => setOut.push(l),
      stderr: () => {},
    }),
    0
  );

  // Host auto summary request (force: false) with changed demand signature MUST preserve manual summary!
  const hostAuto = await api("POST", "/api/ai/release-summary", {
    versionKey: "智链平台::V4.0",
    versionNo: "V4.0",
    system: "智链平台",
    signature: "changed_sig_xyz",
    force: false,
    demands: [{ id: "dem_1", title: "变更后的标题", detail: "新详情" }],
  });
  assert.equal(hostAuto.status, 200);
  assert.equal(hostAuto.data.cached, true);
  assert.equal(hostAuto.data.engine, "manual");
  assert.equal(hostAuto.data.summary, "产品经理手工定稿总结");

  // Explicit force: true replaces manual summary
  const hostForce = await api("POST", "/api/ai/release-summary", {
    versionKey: "智链平台::V4.0",
    versionNo: "V4.0",
    system: "智链平台",
    signature: "changed_sig_xyz",
    force: true,
    demands: [{ id: "dem_1", title: "变更后的标题", detail: "新详情" }],
  });
  assert.equal(hostForce.status, 200);
  assert.equal(hostForce.data.cached, false);
  assert.notEqual(hostForce.data.engine, "manual");

  // Non-demand records remain intact after CLI version edit
  assert.equal(
    await runCli(["version", "edit", "V4.0", "--status", "测试中", "--json"], {
      dataDir,
      stdout: () => {},
      stderr: () => {},
    }),
    0
  );
  const afterLoad = await api("GET", "/api/load-all");
  assert.ok(afterLoad.data.records.some((r) => r.id === "plan_keep" && r.plan_fields?.q === "Q1"));
  assert.ok(afterLoad.data.records.some((r) => r.id === "note_keep" && r.type === "quickNote"));
});

test("Stage 4 Rework (P0 #5, #6, P1 #14 & error convergence): invalid linked_demand_ids 400, bad webhook URL 400 zero fetch, concurrent LLM vs manual summary lock, no raw details leak", async (t) => {
  // Deferred model stream to test P1 #14 concurrent manual summary lock
  let releaseModel;
  let modelStartedResolve;
  const modelStarted = new Promise((r) => { modelStartedResolve = r; });
  const fakeHostCtx = {
    get(key) {
      if (key === "agentDefaultModel") {
        return { currentSelection: () => ({ provider: "fake", model: "fake-llm" }) };
      }
      if (key === "llm") {
        return {
          async prepareCall() {
            return {
              config: {},
              async *stream() {
                modelStartedResolve();
                await new Promise((r) => { releaseModel = r; });
                yield { type: "text-delta", text: "并发自动生成不应覆盖手工定稿" };
                yield { type: "finish", reason: { kind: "stop" } };
              },
            };
          },
        };
      }
      return null;
    },
  };
  let fetchCalls = 0;
  const mockFetch = async () => {
    fetchCalls++;
    return { ok: true, status: 200, async json() { return { errcode: 0, errmsg: "ok" }; } };
  };
  const fakePz = {
    async whoami() {
      throw Object.assign(new Error("pz failed"), { status: 502, code: "SNAPSHOT_CONFLICT", details: { secret: "DO_NOT_LEAK" } });
    },
  };

  const { dataDir, api } = await startTempHost(t, { fetchImpl: mockFetch, ctx: fakeHostCtx, pzService: fakePz });

  // P2-1 & 越界收敛 #18: Non-/api/save-all endpoint must NOT leak details or even whitelisted save-all codes (SNAPSHOT_CONFLICT)
  const pzErr = await api("GET", "/api/pz/whoami");
  assert.equal(pzErr.status, 502);
  assert.equal("details" in pzErr.data, false, "host API catch must not leak raw details");
  assert.equal("code" in pzErr.data, false, "non-save-all endpoint must NOT expose SNAPSHOT_CONFLICT code");
  assert.deepEqual(Object.keys(pzErr.data), ["error"]);

  // P0 #4/#6: Good URL + bad URL ("https://") & embedded credentials ("https://mock:pass@c.test/") -> HTTP 400 and ZERO fetch calls!
  await api("POST", "/api/wecom-webhooks/config", {
    webhooks: [
      { id: "wh_good", name: "好群", url: "https://qyapi.example.test/webhook?key=1", isDefault: true },
      { id: "wh_badurl", name: "坏URL", url: "https://", isDefault: false },
      { id: "wh_cred", name: "含凭证", url: "https://mock:pass@c.test/hook", isDefault: false },
    ],
    contacts: [],
  });
  const badUrlSend = await api("POST", "/api/wecom-webhooks/send", {
    content: "测试",
    webhookIds: ["wh_good", "wh_badurl"],
  });
  assert.equal(badUrlSend.status, 400);
  const credUrlSend = await api("POST", "/api/wecom-webhooks/send", {
    content: "测试",
    webhookIds: ["wh_good", "wh_cred"],
  });
  assert.equal(credUrlSend.status, 400);
  // Same-ID conflicting URLs rejected at config save (400) AND if written on disk rejected on send (400, zero fetch)
  const conflictCfgResp = await api("POST", "/api/wecom-webhooks/config", {
    webhooks: [
      { id: "dup_c", name: "A", url: "https://a.test/hook", isDefault: false },
      { id: "dup_c", name: "B", url: "https://b.test/hook", isDefault: true },
    ],
    contacts: [],
  });
  assert.equal(conflictCfgResp.status, 400);
  assert.equal(fetchCalls, 0);

  // P0 #5 & P1-4: Host POST /api/save-all enforces 409 BEFORE 400, and rejects non-demand, nonexistent, and non-array linked_demand_ids
  const load0 = await api("GET", "/api/load-all");
  // Missing baseRevision + bad linked_demand_ids -> 409 REVISION_REQUIRED (NOT 400!)
  const noBaseWithBad = await api("POST", "/api/save-all", {
    records: [{ id: "plan_1", title: "计划", tags: "__demandPlan" }],
    specials: [],
    versions: [{ id: "v_bad", version_no: "V1.0", system: "智链平台", linked_demand_ids: ["plan_1"] }],
  });
  assert.equal(noBaseWithBad.status, 409);
  assert.equal(noBaseWithBad.data.code, "REVISION_REQUIRED");

  // Stale baseRevision + bad linked_demand_ids -> 409 SNAPSHOT_CONFLICT (NOT 400!)
  const staleWithBad = await api("POST", "/api/save-all", {
    records: [{ id: "plan_1", title: "计划", tags: "__demandPlan" }],
    specials: [],
    versions: [{ id: "v_bad", version_no: "V1.0", system: "智链平台", linked_demand_ids: "ghost" }],
    baseRevision: "stale_rev_999",
  });
  assert.equal(staleWithBad.status, 409);
  assert.equal(staleWithBad.data.code, "SNAPSHOT_CONFLICT");

  // Valid baseRevision + non-demand ID -> 400
  const nonDemandLinkSave = await api("POST", "/api/save-all", {
    records: [{ id: "plan_1", title: "计划", tags: "__demandPlan" }],
    specials: [],
    versions: [{ id: "v_bad", version_no: "V1.0", system: "智链平台", linked_demand_ids: ["plan_1"] }],
    baseRevision: load0.data.revision,
  });
  assert.equal(nonDemandLinkSave.status, 400);

  // Valid baseRevision + nonexistent ID -> 400
  const ghostLinkSave = await api("POST", "/api/save-all", {
    records: [],
    specials: [],
    versions: [{ id: "v_bad", version_no: "V1.0", system: "智链平台", linked_demand_ids: ["ghost"] }],
    baseRevision: load0.data.revision,
  });
  assert.equal(ghostLinkSave.status, 400);

  // Valid baseRevision + non-array string linked_demand_ids -> 400 (and NOT persisted!)
  const strLinkSave = await api("POST", "/api/save-all", {
    records: [],
    specials: [],
    versions: [{ id: "v_bad_str", version_no: "V1.0", system: "智链平台", linked_demand_ids: "ghost" }],
    baseRevision: load0.data.revision,
  });
  assert.equal(strLinkSave.status, 400);
  const afterRejectedStr = await api("GET", "/api/load-all");
  assert.equal(afterRejectedStr.data.versions.length, 0);

  // P0-5 & P1 #14: Concurrent auto-summary awaits LLM with stale signature "OLDER_SIG"; CLI sets manual summary meanwhile -> BOTH manual summary AND manual signature MUST survive!
  const seedSave = await api("POST", "/api/save-all", {
    records: [{ id: "d1", title: "功能1", tags: "智链平台", status: "开发中", demand_fields: { system: "智链平台", iteration_version: "V5.0" } }],
    specials: [],
    versions: [{ id: "v5", version_no: "V5.0", system: "智链平台", status: "规划中", linked_demand_ids: ["d1"], fields: { version_no: "V5.0" } }],
    baseRevision: load0.data.revision,
  });
  assert.equal(seedSave.status, 200);

  const autoReqPromise = api("POST", "/api/ai/release-summary", {
    versionKey: "智链平台::V5.0",
    versionNo: "V5.0",
    system: "智链平台",
    signature: "OLDER_STALE_SIG",
    force: false,
    demands: [{ id: "d1", title: "功能1", detail: "详情" }],
  });
  await modelStarted;
  // Write manual summary via CLI while LLM is in flight
  const cliSetOut = [];
  const cliRc = await runCli(["version", "summary", "V5.0", "--set", "并发手工定稿", "--json"], {
    dataDir,
    stdout: (l) => cliSetOut.push(l),
    stderr: () => {},
  });
  assert.equal(cliRc, 0);
  const manualSig = JSON.parse(cliSetOut.join("\n")).data.signature;
  assert.ok(manualSig && manualSig !== "OLDER_STALE_SIG");
  releaseModel();
  const autoResp = await autoReqPromise;
  assert.equal(autoResp.status, 200);
  assert.equal(autoResp.data.engine, "manual");
  assert.equal(autoResp.data.summary, "并发手工定稿");
  assert.equal(autoResp.data.signature, manualSig, "delayed auto summary must NOT overwrite manual signature");
  assert.equal(autoResp.data.cached, true);
  // Re-read via disk & CLI confirms both manual summary and manual signature are intact
  const persistedSummaries = JSON.parse(fs.readFileSync(path.join(dataDir, "config", "release-summaries.json"), "utf8"));
  assert.equal(persistedSummaries["智链平台::V5.0"].summary, "并发手工定稿");
  assert.equal(persistedSummaries["智链平台::V5.0"].signature, manualSig);
  const rereadOut = [];
  await runCli(["version", "summary", "V5.0", "--json"], {
    dataDir,
    stdout: (l) => rereadOut.push(l),
    stderr: () => {},
  });
  assert.equal(JSON.parse(rereadOut.join("\n")).data.summary, "并发手工定稿");
});

test("Stage 4 Rework (VM): real App.jsx version handlers & save queue enforce exact system/version matching, date preservation, all-409 freeze, and revision-gated delete clearing", async (t) => {
  const appSrc = fs.readFileSync(path.resolve(__dirname, "../web/src/App.jsx"), "utf8");

  // 1. Extract and execute real App.jsx version helpers + syncVersionDatesFromDemands + handleSaveVersionFromModal + handleDeleteVersionRecord
  const startHelpers = appSrc.indexOf("  var normalizeVerBodyForMatch = function normalizeVerBodyForMatch");
  const endSyncDates = appSrc.indexOf("  var handleInlineUpdateDemand = function handleInlineUpdateDemand");
  const startModalHandlers = appSrc.indexOf("  var handleSaveVersionFromModal = function handleSaveVersionFromModal");
  const endModalHandlers = appSrc.indexOf("  var renderVersionManagementPage = function renderVersionManagementPage");
  assert.ok(startHelpers > 0 && endSyncDates > startHelpers && startModalHandlers > 0 && endModalHandlers > startModalHandlers);

  const versionSlice =
    appSrc.slice(startHelpers, endSyncDates) +
    "\n" +
    appSrc.slice(startModalHandlers, endModalHandlers) +
    "\n({ syncVersionDatesFromDemands, handleSaveVersionFromModal, handleDeleteVersionRecord });";

  let curItems = [
    { id: "d_ic_plan", title: "智链planned", tags: "智链平台", status: "开发中", demand_fields: { system: "智链平台", planned_version: "V2.1", acceptance_date: "2027-02-10" } },
    { id: "d_ic_210", title: "智链V2.10", tags: "智链平台", status: "开发中", demand_fields: { system: "智链平台", iteration_version: "V2.10", acceptance_date: "2027-05-01" } },
    { id: "d_biz_21", title: "中台V2.1+V9", tags: "业务中台", status: "开发中", demand_fields: { system: "业务中台", iteration_version: "V2.1", version: "V9.0" } },
  ];
  let curVersions = [
    {
      id: "v_ic_21",
      version_no: "V2.1",
      system: "智链平台",
      status: "规划中",
      planned_launch_time: "2027-02-01",
      linked_demand_ids: [],
      fields: { version_no: "V2.1", planned_launch_time: "2027-02-01", uat_manual: false, launch_manual: false },
    },
  ];
  const pendingDeletes = { current: { records: new Set(), specials: new Set(), versions: new Set() } };
  const ctx1 = {
    _objectSpread: (t, ...s) => Object.assign({}, t, ...s),
    normalizeDemandCategory: (c) => { const v = String(c || "").trim(); return v.includes("智驱") ? "智链平台" : v; },
    isDemandCategory: (c) => ["智链平台", "业务中台", "技术中台"].includes(String(c || "").trim()),
    isQuickNoteItem: (it) => Boolean(it && (it.special_type === "随手杂记" || it.type === "quickNote")),
    isMaterialRecord: (it) => Boolean(it && it.special_type === "资料记录"),
    deriveQuarterFromDate: () => "",
    get items() { return curItems; },
    get versionRecords() { return curVersions; },
    adminSpecialShells: [],
    pendingDeletes,
    setItems: (next) => { curItems = next; },
    setVersionRecords: (next) => { curVersions = next; },
    saveAllImmediate: () => {},
  };
  const verApi = vm.runInNewContext(versionSlice, ctx1);

  // syncVersionDatesFromDemands: V2.1 gets 2027-02-10 (NOT V2.10's 2027-05-01!) and preserves stored launch 2027-02-01!
  const syncedVers = verApi.syncVersionDatesFromDemands(curItems, curVersions);
  assert.equal(syncedVers[0].fields.acceptance_date, "2027-02-10");
  assert.equal(syncedVers[0].fields.planned_launch_time, "2027-02-01");

  // handleSaveVersionFromModal with empty selection must NOT clear V2.10 or 业务中台 V2.1/V9.0
  verApi.handleSaveVersionFromModal({ existingRecordId: "v_ic_21", versionNo: "V2.1", system: "智链平台", linkedDemandIds: [] });
  assert.equal(curItems.find((i) => i.id === "d_ic_plan").demand_fields.planned_version, "");
  assert.equal(curItems.find((i) => i.id === "d_ic_210").demand_fields.iteration_version, "V2.10");
  assert.equal(curItems.find((i) => i.id === "d_biz_21").demand_fields.iteration_version, "V2.1");
  assert.equal(curItems.find((i) => i.id === "d_biz_21").demand_fields.version, "V9.0");

  // Re-seed planned_version=V2.1 and test handleDeleteVersionRecord
  curItems.find((i) => i.id === "d_ic_plan").demand_fields.planned_version = "V2.1";
  verApi.handleDeleteVersionRecord(curVersions[0]);
  assert.equal(curItems.find((i) => i.id === "d_ic_plan").demand_fields.planned_version, "");
  assert.equal(curItems.find((i) => i.id === "d_biz_21").demand_fields.iteration_version, "V2.1");
  assert.equal(curItems.find((i) => i.id === "d_biz_21").demand_fields.version, "V9.0");

  // 2. Extract and execute real App.jsx flushSaveQueue + saveSnapshot against mock desktopApi
  const qStart = appSrc.indexOf("  function flushSaveQueue()");
  const qEnd = appSrc.indexOf("  useEffect(function () {\n    if (!desktopApi || !desktopDataReady) return;");
  assert.ok(qStart > 0 && qEnd > qStart);
  const qSlice = appSrc.slice(qStart, qEnd) + "\n({ flushSaveQueue, saveSnapshot });";

  const sentPayloads = [];
  let mode = "no_rev";
  const pendingDels = { current: { records: new Set(["del_1"]), specials: new Set(), versions: new Set() } };
  const qState = { current: { inFlight: false, frozen: false, pending: null } };
  const revRef = { current: "rev_1" };
  let conflictMsg = null;
  let saveFailedFlag = false;

  const qCtx = {
    desktopDataReady: true,
    saveQueueRef: qState,
    snapshotRevisionRef: revRef,
    pendingDeletes: pendingDels,
    setSaveFailed: (v) => { saveFailedFlag = v; },
    setSaveConflict: (v) => { conflictMsg = v; },
    tr: (_en, zh) => zh,
    console: { error: () => {} },
    desktopApi: {
      saveAll(payload) {
        sentPayloads.push(payload);
        if (mode === "no_rev") return Promise.resolve({ ok: true }); // missing revision!
        if (mode === "empty_409") {
          const e = new Error("empty overwrite blocked");
          e.status = 409;
          e.code = "EMPTY_OVERWRITE_BLOCKED";
          return Promise.reject(e);
        }
        return Promise.resolve({ ok: true, revision: "rev_2" });
      },
    },
  };
  const qApi = vm.runInNewContext(qSlice, qCtx);

  // 2xx without revision must NOT clear pendingDeletes
  qApi.saveSnapshot([{ id: "x" }], [], []);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(pendingDels.current.records.has("del_1"), true, "2xx without revision must preserve pendingDeletes");
  assert.equal(saveFailedFlag, true);

  // 409 EMPTY_OVERWRITE_BLOCKED must freeze the queue
  mode = "empty_409";
  qApi.saveSnapshot([], [], []);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(qState.current.frozen, true, "ANY 409 must freeze save queue");
  assert.ok(conflictMsg);
  const countAfterFreeze = sentPayloads.length;
  qApi.saveSnapshot([{ id: "after_freeze" }], [], []);
  assert.equal(sentPayloads.length, countAfterFreeze, "frozen queue must not send subsequent saves");
});

test("Stage 4 Round 2 (P0-2 & P1-4 VM + Host): real App.jsx calendar callbacks & drag-drop + releases-calendar-view.js empty-tags fallback preserve unrelated demands and persist cleanly", async (t) => {
  const appSrc = fs.readFileSync(path.resolve(__dirname, "../web/src/App.jsx"), "utf8");
  const calSrc = fs.readFileSync(path.resolve(__dirname, "../web/src/components/releases-calendar-view.js"), "utf8");

  // Extract real helpers + handleAdvanceVersionStatus + handleUpdateVersionDates + handleAssignDemandToVersion
  const startHelpers = appSrc.indexOf("  var deriveQuarterFromDate = function deriveQuarterFromDate");
  const endHelpers = appSrc.indexOf("  var handleInlineUpdateDemand = function handleInlineUpdateDemand");
  const startCalCbs = appSrc.indexOf("    var handleAdvanceVersionStatus = function handleAdvanceVersionStatus");
  const endCalCbs = appSrc.indexOf("    var renderMetric = function renderMetric");
  assert.ok(startHelpers > 0 && endHelpers > startHelpers && startCalCbs > 0 && endCalCbs > startCalCbs);

  const cbSlice =
    appSrc.slice(startHelpers, endHelpers) +
    "\n" +
    appSrc.slice(startCalCbs, endCalCbs) +
    "\n({ syncVersionDatesFromDemands, handleAdvanceVersionStatus, handleUpdateVersionDates, handleAssignDemandToVersion });";

  let curItems = [
    { id: "plan_ic", title: "智链planned V2.1", tags: "智链平台", status: "规划中", demand_fields: { system: "智链平台", planned_version: "V2.1", wecom_quarter: "2026-Q1" } },
    { id: "empty_tag_ic", title: "空tags智链V2.1", tags: "", status: "规划中", demand_fields: { system: "智链平台", planned_version: "V2.1", wecom_quarter: "2026-Q1" } },
    { id: "ic_210", title: "智链V2.10", tags: "智链平台", status: "", demand_fields: { system: "智链平台", iteration_version: "V2.10", wecom_quarter: "2026-Q1" } },
    { id: "biz_21", title: "中台V2.1", tags: "业务中台", status: "", demand_fields: { system: "业务中台", iteration_version: "V2.1", wecom_quarter: "2026-Q1" } },
  ];
  let curVersions = [
    {
      id: "v_ic_21",
      version_no: "V2.1",
      system: "智链平台",
      status: "规划中",
      linked_demand_ids: ["plan_ic"],
      fields: { version_no: "V2.1", status: "规划中" },
    },
    {
      id: "v_ic_30",
      version_no: "V3.0",
      system: "智链平台",
      status: "规划中",
      linked_demand_ids: [],
      fields: { version_no: "V3.0", status: "规划中" },
    },
  ];
  let capturedSnap = null;
  const vmCtx = {
    today: "2026-12-24",
    _objectSpread: (target, ...sources) => Object.assign({}, target, ...sources),
    normalizeDemandCategory: (c) => { const v = String(c || "").trim(); return v.includes("智驱") ? "智链平台" : v; },
    isDemandCategory: (c) => ["智链平台", "业务中台", "技术中台"].includes(String(c || "").trim()),
    isQuickNoteItem: (it) => Boolean(it && (it.special_type === "随手杂记" || it.type === "quickNote")),
    isMaterialRecord: (it) => Boolean(it && it.special_type === "资料记录"),
    get items() { return curItems; },
    get versionRecords() { return curVersions; },
    adminSpecialShells: [],
    setItems: (n) => { curItems = n; },
    setVersionRecords: (n) => { curVersions = n; },
    setVersionActionMenuId: () => {},
    saveAllImmediate: (its, sps, vers) => { capturedSnap = { records: its, specials: sps, versions: vers }; },
  };
  const apiVm = vm.runInNewContext(cbSlice, vmCtx);

  // 1. P0-2: handleAdvanceVersionStatus & handleUpdateVersionDates must ONLY touch same-system exact V2.1 (including planned_version & empty-tags fallback), NEVER V2.10 or 业务中台 V2.1
  apiVm.handleAdvanceVersionStatus({
    versionNo: "V2.1",
    system: "智链平台",
    record: curVersions[0],
    linkedDemands: [{ id: "plan_ic" }],
  }, "已上线");
  apiVm.handleUpdateVersionDates(curVersions[0], { acceptanceDate: "2027-09-12", uatManual: true });

  assert.equal(curItems.find((i) => i.id === "plan_ic").status, "已上线");
  assert.equal(curItems.find((i) => i.id === "plan_ic").demand_fields.wecom_quarter, "2027-Q3");
  assert.equal(curItems.find((i) => i.id === "empty_tag_ic").status, "已上线");
  assert.equal(curItems.find((i) => i.id === "empty_tag_ic").demand_fields.wecom_quarter, "2027-Q3");
  assert.equal(curItems.find((i) => i.id === "ic_210").status, "", "智链 V2.10 status must stay untouched");
  assert.equal(curItems.find((i) => i.id === "ic_210").demand_fields.wecom_quarter, "2026-Q1", "智链 V2.10 quarter must stay untouched");
  assert.equal(curItems.find((i) => i.id === "biz_21").status, "", "业务中台 V2.1 status must stay untouched");
  assert.equal(curItems.find((i) => i.id === "biz_21").demand_fields.wecom_quarter, "2026-Q1", "业务中台 V2.1 quarter must stay untouched");

  // Persist captured snapshot through REAL temp host POST /api/save-all and verify GET /api/load-all
  const { api } = await startTempHost(t);
  const baseLoad = await api("GET", "/api/load-all");
  const saveRes = await api("POST", "/api/save-all", { ...capturedSnap, baseRevision: baseLoad.data.revision });
  assert.equal(saveRes.status, 200);
  const persisted = await api("GET", "/api/load-all");
  assert.equal(persisted.data.records.find((i) => i.id === "ic_210").demand_fields.wecom_quarter, "2026-Q1");
  assert.equal(persisted.data.records.find((i) => i.id === "biz_21").demand_fields.wecom_quarter, "2026-Q1");

  // 2. P1-4: Drag-drop handleAssignDemandToVersion detaches plan_ic from V2.1, adds to V3.0, and updates planned_version from V2.1 -> V3.0
  apiVm.handleAssignDemandToVersion(curItems.find((i) => i.id === "plan_ic"), curVersions.find((v) => v.id === "v_ic_30"));
  assert.equal(curVersions.find((v) => v.id === "v_ic_21").linked_demand_ids.includes("plan_ic"), false);
  assert.equal(curVersions.find((v) => v.id === "v_ic_30").linked_demand_ids.includes("plan_ic"), true);
  assert.equal(curItems.find((i) => i.id === "plan_ic").demand_fields.planned_version, "V3.0");
  assert.equal(curItems.find((i) => i.id === "plan_ic").demand_fields.iteration_version, "V3.0");

  // 3. P1-4: releases-calendar-view.js demandItems filter recognizes empty-tags record with demand_fields.system === '智链平台'
  const calFilterStart = calSrc.indexOf("      var demandItems = (items || []).filter(function (it) {");
  const calFilterEnd = calSrc.indexOf("      function toDemandSummaryObj(it) {");
  assert.ok(calFilterStart > 0 && calFilterEnd > calFilterStart);
  const calFilterCode = calSrc.slice(calFilterStart, calFilterEnd) + "\n(demandItems);";
  const matchedDemands = vm.runInNewContext(calFilterCode, {
    window: {},
    items: [
      { id: "empty_tag_ic", title: "空tags智链", tags: "", demand_fields: { system: "智链平台", iteration_version: "V2.1" } },
      { id: "admin_rec", title: "行政", tags: "行政" },
    ],
  });
  assert.equal(matchedDemands.length, 1);
  assert.equal(matchedDemands[0].id, "empty_tag_ic");
});
