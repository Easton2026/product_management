"use strict";

const {
  createLocalTaskStore,
  createTaskProgressStore,
  createTaskAttachmentStore,
  createTaskLinksStore,
} = require("../local-task-store.js");
const { createWorkspace } = require("../workspace.js");
const {
  argError,
  notFoundError,
  runtimeError,
  parseArgs,
  assertMaxPositionals,
  getStringFlag,
  requireYes,
  resolvePrefix,
  formatTable,
  formatDetail,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd pz <subcommand> [options]

前提: 远端操作需本机已安装并登录 PlanZeal CLI (pz)。

子命令:
  whoami            查看当前 PlanZeal 登录身份
  tasks             查看 PlanZeal 远端未绑定任务 [--status all|todo|done]
  assigned          查看主管指派给我的 PlanZeal 任务
  push              将本地任务（含进展记录）推送到 PlanZeal
                    kd pz push <localTaskId>
  pull              从 PlanZeal 拉取远端任务最新字段到本地
                    kd pz pull <localTaskId>
  stage             将 PlanZeal 远端任务暂存到本地任务库
                    kd pz stage <remoteTaskId>
  reconcile         核对并修复不确定的 PlanZeal 创建结果
                    kd pz reconcile <localTaskId> [--remote-id <remoteId>]
  convert-to-local  将 PlanZeal 远端任务转为本地任务（并迁移进展/附件/关联）
                    kd pz convert-to-local <remoteTaskId> [--remove-from-pz --yes] [--payload <json>]
                    注意: 开启 --remove-from-pz 属于破坏性操作，必须额外传入独立 --yes，且会先核实远端清单再删除`;

function unwrapList(res) {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  return [];
}

function validateTaskPayload(raw, positionalId) {
  let obj;
  try {
    obj = JSON.parse(raw);
  } catch (err) {
    throw argError(`--payload JSON 解析失败：${err.message}`, "INVALID_PAYLOAD");
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw argError("--payload 必须是包含 id 与 title 的 JSON 对象", "INVALID_PAYLOAD");
  }
  const id = String(obj.id ?? "").trim();
  const title = String(obj.title ?? "").trim();
  if (!id || !title) {
    throw argError("--payload 对象必须包含非空的 id 和 title 字段", "INVALID_PAYLOAD");
  }
  if (positionalId !== undefined && String(positionalId).trim() !== id) {
    throw argError(`位置参数 ID (${positionalId}) 与 --payload.id (${id}) 不一致`, "INVALID_PAYLOAD");
  }
  return { ...obj, id, title };
}

function detectStalePayloadConflict(payloadTask, remoteTask) {
  const pTitle = String(payloadTask.title || "").trim();
  const rTitle = String(remoteTask.title || "").trim();
  if (pTitle !== rTitle) {
    return `标题不一致 ("${pTitle}" vs 远端 "${rTitle}")`;
  }
  const pDesc = String(payloadTask.description || "").trim();
  const rDesc = String(remoteTask.description || "").trim();
  if (pDesc !== rDesc) {
    return "description 与远端最新描述不一致或已过期";
  }
  const pSteps = Array.isArray(payloadTask.steps) ? payloadTask.steps : [];
  const rSteps = Array.isArray(remoteTask.steps) ? remoteTask.steps : [];
  if (JSON.stringify(pSteps) !== JSON.stringify(rSteps)) {
    return "steps 与远端最新步骤不一致或已过期";
  }
  return "";
}

function isValidRemoveReceipt(rmRes, targetDeleteId) {
  if (!rmRes || typeof rmRes !== "object" || Array.isArray(rmRes)) return false;
  if (rmRes.ok !== true) return false;
  if (Object.prototype.hasOwnProperty.call(rmRes, "removed") && rmRes.removed !== true) return false;
  if (rmRes.data !== undefined) {
    if (typeof rmRes.data !== "object" || rmRes.data === null || Array.isArray(rmRes.data)) return false;
    if (Object.prototype.hasOwnProperty.call(rmRes.data, "removed") && rmRes.data.removed !== true) return false;
    if (rmRes.data.id !== undefined && rmRes.data.id !== null) {
      if (String(rmRes.data.id).trim() !== String(targetDeleteId || "").trim()) return false;
    }
  }
  return true;
}

module.exports = async function handlePz(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const pzService = ctx.pzService;
  const taskStore = createLocalTaskStore(ctx.dataDir);
  const progressStore = createTaskProgressStore(ctx.dataDir);
  const attachmentStore = createTaskAttachmentStore(ctx.dataDir);
  const linksStore = createTaskLinksStore(ctx.dataDir);
  const workspace = createWorkspace(ctx.dataDir, pzService, taskStore, progressStore);

  const allowedBySub = {
    "convert-to-local": ["remove-from-pz", "payload"],
    push: [],
    pull: [],
    stage: [],
    reconcile: ["remote-id", "remoteId"],
  };
  const parseOpts = allowedBySub[sub] ? { allowedFlags: allowedBySub[sub] } : {};
  const { positionals, flags } = parseArgs(argv.slice(1), ["remove-from-pz"], parseOpts);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "whoami") {
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, action: "whoami", remoteValidated: false }, "[dry-run 预览] 将查询 PlanZeal 登录身份（离线预览，未调用远端）");
      return;
    }
    const res = await pzService.whoami();
    const user = res?.data || res;
    const human =
      user && typeof user === "object"
        ? formatDetail([
            ["用户", user.name || user.username || user.email || JSON.stringify(user)],
            ["邮箱", user.email],
            ["ID", user.id],
          ])
        : String(user);
    formatOutput(ctx, { data: user }, human);
    return;
  }

  if (sub === "tasks") {
    const status = getStringFlag(flags, "status") || "all";
    if (!["all", "todo", "done"].includes(status)) {
      throw argError(`无效的 status：${status}（可选 all | todo | done）`, "INVALID_STATUS");
    }
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, action: "tasks", status, remoteValidated: false }, `[dry-run 预览] 将查询 PlanZeal 远端任务 (status=${status}，未调用远端)`);
      return;
    }
    const res = await pzService.listTasks({ status, unlimited: status === "all" });
    const rows = workspace.filterTasks(unwrapList(res));
    const human = formatTable(
      [
        { label: "ID", key: "id", maxWidth: 24 },
        { label: "状态", key: "status", maxWidth: 6 },
        { label: "象限", key: "quadrant", maxWidth: 22 },
        { label: "截止日", get: (t) => t.deadline || "-", maxWidth: 12 },
        { label: "标题", key: "title", maxWidth: 44 },
      ],
      rows
    );
    formatOutput(ctx, { data: rows, total: rows.length }, human);
    return;
  }

  if (sub === "assigned") {
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, action: "assigned", remoteValidated: false }, "[dry-run 预览] 将查询 PlanZeal 指派任务（离线预览，未调用远端）");
      return;
    }
    const res = await pzService.listAssigned();
    const rows = unwrapList(res);
    const human = formatTable(
      [
        { label: "ID", key: "id", maxWidth: 24 },
        { label: "状态", key: "status", maxWidth: 6 },
        { label: "指派人", get: (t) => t.leaderName || t.assignerName || t.assignedBy || "-", maxWidth: 14 },
        { label: "截止日", get: (t) => t.deadline || "-", maxWidth: 12 },
        { label: "标题", key: "title", maxWidth: 44 },
      ],
      rows
    );
    formatOutput(ctx, { data: rows, total: rows.length }, human);
    return;
  }

  if (sub === "push") {
    assertMaxPositionals(positionals, 1, "kd pz push <localTaskId>");
    const rawId = String(positionals[0] || "").trim();
    if (!rawId) throw argError("用法: kd pz push <localTaskId>", "MISSING_ID");
    const task = resolvePrefix(taskStore.list(), rawId, (t) => String(t?.id || ""), "本地任务");
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        { dryRun: true, id: task.id, title: task.title, remoteValidated: false },
        `[dry-run 预览] 将推送任务至 PlanZeal（未校验远端）: ${task.id} | ${task.title}`
      );
      return;
    }
    const res = await workspace.push(task.id);
    formatOutput(ctx, res, `已推送任务至 PlanZeal: ${task.id} -> ${res.remoteId}`);
    return;
  }

  if (sub === "pull") {
    assertMaxPositionals(positionals, 1, "kd pz pull <localTaskId>");
    const rawId = String(positionals[0] || "").trim();
    if (!rawId) throw argError("用法: kd pz pull <localTaskId>", "MISSING_ID");
    const task = resolvePrefix(taskStore.list(), rawId, (t) => String(t?.id || ""), "本地任务");
    if (!task.pzTaskId) {
      throw argError("该本地任务未关联 PlanZeal 远端任务，无法拉取", "PZ_NOT_LINKED");
    }
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        { dryRun: true, id: task.id, pzTaskId: task.pzTaskId, remoteValidated: false },
        `[dry-run 预览] 将从 PlanZeal 拉取任务更新（未校验远端）: ${task.id} (${task.pzTaskId})`
      );
      return;
    }
    const res = await workspace.pull(task.id);
    formatOutput(ctx, { data: res.data || res }, `已从 PlanZeal 拉取任务更新: ${task.id}`);
    return;
  }

  if (sub === "stage") {
    assertMaxPositionals(positionals, 1, "kd pz stage <remoteTaskId>");
    const remoteId = String(positionals[0] || "").trim();
    if (!remoteId) throw argError("用法: kd pz stage <remoteTaskId>", "MISSING_ID");
    if (ctx.dryRun) {
      const existing = taskStore.list().find((t) => String(t.id) === remoteId || String(t.pzTaskId || "") === remoteId);
      formatOutput(
        ctx,
        {
          dryRun: true,
          remoteId,
          alreadyLocal: Boolean(existing),
          localTaskId: existing ? existing.id : null,
          remoteValidated: false,
        },
        `[dry-run 预览] 将暂存远端任务到本地（未校验远端）: ${remoteId}`
      );
      return;
    }
    const remoteList = unwrapList(await pzService.listTasks({ status: "all", unlimited: true }));
    const resolved = resolvePrefix(remoteList, remoteId, (t) => String(t?.id || ""), "远端任务");
    workspace.filterTasks(remoteList);
    const staged = workspace.stage(resolved.id);
    formatOutput(ctx, { data: staged }, `已暂存远端任务到本地: ${staged.id} | ${staged.title}`);
    return;
  }

  if (sub === "reconcile") {
    assertMaxPositionals(positionals, 1, "kd pz reconcile <localTaskId> [--remote-id <remoteId>]");
    const rawId = String(positionals[0] || "").trim();
    if (!rawId) throw argError("用法: kd pz reconcile <localTaskId> [--remote-id <remoteId>]", "MISSING_ID");
    const task = resolvePrefix(taskStore.list(), rawId, (t) => String(t?.id || ""), "本地任务");
    const remoteIdRaw = getStringFlag(flags, "remote-id", "remoteId");
    const remoteId = remoteIdRaw !== undefined ? remoteIdRaw.trim() : "";
    if (remoteIdRaw !== undefined && !remoteId) {
      throw argError("参数 --remote-id 不能为空白", "INVALID_ARGUMENT");
    }
    if (!task.pzUncertain) {
      throw argError("当前任务无需核对", "INVALID_STATE");
    }
    if (ctx.dryRun) {
      formatOutput(
        ctx,
        {
          dryRun: true,
          id: task.id,
          remoteId: remoteId || "",
          remoteValidated: false,
        },
        `[dry-run 预览] 将核对任务 ${task.id} (remoteId=${remoteId || "清空"}，未校验远端)`
      );
      return;
    }
    let resolvedRemoteId = remoteId;
    if (remoteId) {
      const remoteList = unwrapList(await pzService.listTasks({ status: "all", unlimited: true }));
      const matched = resolvePrefix(remoteList, remoteId, (t) => String(t?.id || ""), "远端任务");
      resolvedRemoteId = matched.id;
      workspace.filterTasks(remoteList);
    }
    const res = workspace.reconcile({ id: task.id, remoteId: resolvedRemoteId });
    formatOutput(ctx, { data: res.data || res }, `已完成任务核对: ${task.id}`);
    return;
  }

  if (sub === "convert-to-local") {
    assertMaxPositionals(positionals, 1, "kd pz convert-to-local <remoteTaskId> [--remove-from-pz --yes] [--payload <json>]");
    const rawPositional = positionals[0];
    const remoteIdArg = rawPositional !== undefined ? String(rawPositional).trim() : undefined;
    const payloadRaw = getStringFlag(flags, "payload");
    const removeFromPz = Boolean(flags["remove-from-pz"]);

    let payloadTask = null;
    if (payloadRaw !== undefined) {
      payloadTask = validateTaskPayload(payloadRaw, remoteIdArg);
    } else if (!remoteIdArg) {
      throw argError("用法: kd pz convert-to-local <remoteTaskId> [--remove-from-pz --yes]", "MISSING_ID");
    }

    // Confirm destructive remote deletion BEFORE any remote query or local migration!
    if (removeFromPz && !ctx.dryRun) {
      requireYes(ctx, "从 PlanZeal 删除远端任务 (--remove-from-pz)");
    }

    const candidateRemoteId = payloadTask ? payloadTask.id : remoteIdArg;

    // P0 #1 & P1 #2: Strictly validate local task store & all 3 migration source stores in BOTH dry-run and real run!
    const existingTasks = taskStore.list();
    progressStore.listAll({ strict: true });
    attachmentStore.listAll({ strict: true });
    linksStore.listAll({ strict: true });

    if (ctx.dryRun) {
      const existing = existingTasks.find(
        (t) => String(t.convertedFromPzId || "") === candidateRemoteId || String(t.pzTaskId || "") === candidateRemoteId
      );
      formatOutput(
        ctx,
        {
          dryRun: true,
          targetRemoteId: candidateRemoteId,
          removeFromPz,
          alreadyConverted: Boolean(existing && !existing.migrationPending),
          localTaskId: existing ? existing.id : null,
          preview: payloadTask || { id: candidateRemoteId },
          remoteValidated: false,
        },
        `[dry-run 预览] 将转换远端任务为本地任务（待核对 ID: ${candidateRemoteId}，未校验远端${removeFromPz ? "，计划删除远端" : ""}）`
      );
      return;
    }

    let pzTask = payloadTask;
    let verifiedRemoteTask = null;

    if (!pzTask || removeFromPz) {
      // Must verify against live remote list whenever no payload OR when deleting remote task
      const remoteList = unwrapList(await pzService.listTasks({ status: "all", unlimited: true }));
      verifiedRemoteTask = resolvePrefix(remoteList, candidateRemoteId, (t) => String(t?.id || ""), "远端任务");
      if (!pzTask) {
        pzTask = verifiedRemoteTask;
      } else {
        if (String(verifiedRemoteTask.id) !== String(pzTask.id)) {
          throw notFoundError(`远端清单中未找到与 payload 匹配的精确任务 ID：${pzTask.id}`, "NOT_FOUND");
        }
        // P0 #2: Reject stale/conflicting payload so live remote description/steps are never dropped!
        const conflictMsg = detectStalePayloadConflict(pzTask, verifiedRemoteTask);
        if (conflictMsg) {
          throw argError(
            `传入的 --payload 与远端最新任务冲突（${conflictMsg}），已中止转换与远端删除，请刷新后再操作`,
            "STALE_PAYLOAD"
          );
        }
        // Always convert using the verified full remote task object.
        pzTask = { ...pzTask, ...verifiedRemoteTask };
      }
    }

    const remoteId = String(pzTask.id || "").trim();
    const converted = taskStore.convertFromPz(pzTask, { migrationPending: true });
    const newId = converted.data.id;
    const alreadyExisted = Boolean(converted.alreadyExisted);

    if (alreadyExisted) {
      // Completed conversion already exists: do not re-migrate or automatically delete remote
      formatOutput(
        ctx,
        {
          data: converted.data,
          newTaskId: newId,
          remoteId,
          alreadyExisted: true,
          remoteRemoved: false,
        },
        `该远端任务此前已转换为本地任务（未重复转换或删除远端）: ${newId} | ${converted.data.title}`
      );
      return;
    }

    // P0 #1: On retry of an interrupted migration (migrationPending === true), verify saved local task still matches latest remote!
    if (converted.migrationPending) {
      const retryConflict = detectStalePayloadConflict(converted.data, pzTask);
      if (retryConflict) {
        throw runtimeError(
          `中断迁移任务 (${newId}) 与远端最新内容不一致（${retryConflict}），已拒绝继续迁移与远端删除，请先人工核对合并后再操作`,
          "MIGRATION_CONFLICT",
          {
            localTaskId: newId,
            remoteId,
            localSaved: true,
            migrationPending: true,
            remoteRemoved: false,
            conflict: retryConflict,
          }
        );
      }
    }

    // Run strict migration for all 3 stores; any error aborts BEFORE marking complete or deleting remote.
    try {
      if (remoteId) {
        progressStore.migrateTaskId(remoteId, newId);
        attachmentStore.migrateTaskId(remoteId, newId);
        linksStore.migrateTaskId(remoteId, newId);
      }
      taskStore.patch(newId, { migrationPending: false });
    } catch (migErr) {
      throw runtimeError(
        `本地任务 (${newId}) 关联数据迁移失败（${migErr && migErr.message ? migErr.message : String(migErr)}），已中止远端删除，请修复损坏索引后核对`,
        "MIGRATION_FAILED",
        {
          localTaskId: newId,
          remoteId,
          localSaved: true,
          migrationPending: true,
          remoteRemoved: false,
        }
      );
    }

    const finalTask = taskStore.list().find((t) => String(t.id) === String(newId)) || converted.data;
    let remoteRemoved = false;
    if (removeFromPz) {
      const targetDeleteId = String(verifiedRemoteTask.id);
      let rmRes;
      try {
        rmRes = await pzService.removeTask({ id: targetDeleteId });
      } catch (err) {
        throw runtimeError(
          `本地任务已保存并完成迁移 (${newId})，但删除 PlanZeal 远端任务 (${targetDeleteId}) 失败（${err && err.message ? err.message : String(err)}），请先核对远端状态，切勿自动重试`,
          "PZ_REMOVE_FAILED",
          {
            localTaskId: newId,
            remoteId: targetDeleteId,
            localSaved: true,
            remoteRemoved: null,
          }
        );
      }
      if (!isValidRemoveReceipt(rmRes, targetDeleteId)) {
        throw runtimeError(
          `本地任务已保存并完成迁移 (${newId})，但 PlanZeal 删除回执无效或与目标不一致（${(rmRes && rmRes.error) || "缺少有效确认回执"}），请先核对远端状态`,
          "PZ_REMOVE_FAILED",
          {
            localTaskId: newId,
            remoteId: targetDeleteId,
            localSaved: true,
            remoteRemoved: null,
          }
        );
      }
      remoteRemoved = true;
    }

    formatOutput(
      ctx,
      {
        data: finalTask,
        newTaskId: newId,
        remoteId,
        alreadyExisted: false,
        localSaved: true,
        remoteRemoved,
      },
      `已转换为本地任务: ${newId} | ${finalTask.title}${remoteRemoved ? "（已删除远端任务）" : ""}`
    );
    return;
  }

  throw argError(`未知 pz 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
