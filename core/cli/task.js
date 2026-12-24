"use strict";

const {
  QUADRANT_SHORT_TO_KEY,
  createLocalTaskStore,
  createTaskProgressStore,
  createTaskLinksStore,
} = require("../local-task-store.js");
const {
  argError,
  parseArgs,
  assertMaxPositionals,
  getStringFlag,
  getListFlag,
  requireYes,
  resolvePrefix,
  formatTable,
  formatDetail,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd task <subcommand> [options]

子命令:
  list            查看本地任务列表 [--status todo|done|all] [--quadrant q1..q4] [--parent <id|none>] [--search <kw>]
  get             查看任务详情（含子任务、关联与进展） kd task get <id>
  add             新建本地任务
                  kd task add <标题> [--quadrant q1..q4] [--deadline YYYY-MM-DD]
                  [--stakeholders a,b] [--tags a,b] [--description <描述>]
                  [--parent <父任务ID>] [--okr-id <id>] [--okr-name <名称>]
                  [--milestone-id <id>] [--team-milestone <id>]
  add-sub         添加子任务（自动继承父任务象限/截止日/相关方/目标）
                  kd task add-sub <父任务ID> <标题> [--quadrant q1..q4] [--deadline YYYY-MM-DD]
                  [--stakeholders a,b] [--description <描述>]
  edit            编辑任务
                  kd task edit <id> [--title <标题>] [--description <描述>] [--deadline <日期|none>]
                  [--stakeholders a,b] [--tags a,b] [--parent <父任务ID|空>] [--clear]
                  [--okr-id <id>] [--okr-name <名称>] [--milestone-id <id>] [--team-milestone <id>]
  move            调整象限 kd task move <id> <q1|q2|q3|q4>
  done            标记完成 kd task done <id>
  undo            取消完成（重开） kd task undo <id>
  block           设置或清空阻塞/等待状态
                  kd task block <id> [--reasons <原因1,原因2> | --clear] [--type waiting|blocker]
  meeting         设置会议状态 kd task meeting <id> <none|pending|scheduled>
  materials       设置材料状态 kd task materials <id> <pending|received>
  link            关联里程碑/版本/需求（写入 task-links.json）
                  kd task link <id> [--milestones m1,m2] [--versions v1,v2] [--demands d1,d2] [--clear]
  rm              删除任务（需 --yes） kd task rm <id> --yes
  adopt-assigned  承接 PlanZeal 指派任务到本地
                  kd task adopt-assigned <assignedId> [--parent <父任务ID>] [--payload <json>]`;

const QUADRANT_SHORT = {
  urgent_important: "Q1",
  important_not_urgent: "Q2",
  urgent_not_important: "Q3",
  not_urgent_not_important: "Q4",
};

function validateQuadrantOptional(raw) {
  if (raw === undefined || raw === "") return undefined;
  const q = QUADRANT_SHORT_TO_KEY[String(raw).trim().toLowerCase()];
  if (!q) {
    throw argError(`无效的象限值：${raw}（可选 q1 | q2 | q3 | q4）`, "INVALID_QUADRANT");
  }
  return q;
}

function validateDeadlineOptional(raw) {
  if (raw === undefined || raw === "" || raw === "none") return raw;
  const s = String(raw).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    throw argError(`截止日期格式无效：${s}（需为 YYYY-MM-DD）`, "INVALID_DATE");
  }
  const dt = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== s) {
    throw argError(`截止日期不是合法日期：${s}`, "INVALID_DATE");
  }
  return s;
}

function validateAssignedPayload(raw, positionalId) {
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

function renderTaskTable(list) {
  return formatTable(
    [
      { label: "ID", key: "id", maxWidth: 24 },
      { label: "状态", key: "status", maxWidth: 6 },
      { label: "象限", get: (t) => QUADRANT_SHORT[t.quadrant] || t.quadrant || "-", maxWidth: 6 },
      { label: "截止日", get: (t) => t.deadline || "-", maxWidth: 12 },
      { label: "父ID", get: (t) => t.parentId || "", maxWidth: 20 },
      { label: "标题", key: "title", maxWidth: 44 },
    ],
    list
  );
}

function renderTaskDetail(task, children, links, progress) {
  const lines = [
    formatDetail([
      ["ID", task.id],
      ["标题", task.title],
      ["状态", task.status],
      ["象限", `${QUADRANT_SHORT[task.quadrant] || ""} (${task.quadrant || "-"})`],
      ["截止日", task.deadline],
      ["父任务ID", task.parentId],
      ["PlanZeal ID", task.pzTaskId],
      ["相关方", Array.isArray(task.stakeholders) ? task.stakeholders.join("、") : ""],
      ["标签", Array.isArray(task.tags) ? task.tags.join("、") : ""],
      ["OKR", task.okrName || task.okrId],
      ["里程碑ID", task.milestoneId],
      ["团队里程碑", task.teamMilestoneId],
      ["阻塞/等待", Array.isArray(task.blockedReasons) && task.blockedReasons.length ? `${task.blockerType || "waiting"}: ${task.blockedReasons.join("；")}` : ""],
      ["会议状态", ["none", "pending", "scheduled"][Number(task.meetingStage) || 0]],
      ["材料状态", task.materialsPending ? "pending" : "received"],
      ["关联里程碑", links?.linkedMilestones?.join("、")],
      ["关联版本", links?.linkedVersions?.map((v) => v.versionNo || v.id).join("、")],
      ["关联需求", links?.linkedDemandIds?.join(", ")],
      ["描述", task.description],
      ["创建时间", task.createdAt],
      ["更新时间", task.updatedAt],
    ]),
  ];
  if (children.length) {
    lines.push("", `子任务 (${children.length}):`, renderTaskTable(children));
  }
  if (progress.length) {
    lines.push(
      "",
      `进展记录 (${progress.length}):`,
      formatTable(
        [
          { label: "ID", key: "id", maxWidth: 20 },
          { label: "时间", get: (e) => String(e.createdAt || "").slice(0, 16).replace("T", " "), maxWidth: 16 },
          { label: "内容", key: "text", maxWidth: 60 },
        ],
        progress
      )
    );
  }
  return lines.join("\n");
}

function resolveTask(store, idOrPrefix) {
  return resolvePrefix(store.list(), idOrPrefix, (t) => String(t?.id || ""), "任务");
}

module.exports = async function handleTask(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const taskStore = createLocalTaskStore(ctx.dataDir);
  const linksStore = createTaskLinksStore(ctx.dataDir);
  const progressStore = createTaskProgressStore(ctx.dataDir);
  const parseOpts = sub === "rm" ? { allowedFlags: [] } : {};
  const { positionals, flags } = parseArgs(argv.slice(1), ["clear"], parseOpts);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "list") {
    let tasks = taskStore.list();
    const status = (getStringFlag(flags, "status") || "all").toLowerCase();
    const quadrantRaw = getStringFlag(flags, "quadrant");
    const parent = getStringFlag(flags, "parent");
    const search = (getStringFlag(flags, "search") || "").toLowerCase();

    if (status === "todo" || status === "done") {
      tasks = tasks.filter((t) => t.status === status);
    } else if (status !== "all") {
      throw argError(`无效的 status：${status}（可选 todo | done | all）`, "INVALID_STATUS");
    }
    if (quadrantRaw !== undefined) {
      const targetQ = validateQuadrantOptional(quadrantRaw);
      tasks = tasks.filter((t) => t.quadrant === targetQ);
    }
    if (parent !== undefined) {
      if (["none", "root", "top", ""].includes(parent.toLowerCase())) {
        tasks = tasks.filter((t) => !t.parentId);
      } else {
        const p = resolveTask(taskStore, parent);
        tasks = tasks.filter((t) => String(t.parentId || "") === String(p.id));
      }
    }
    if (search) {
      tasks = tasks.filter((t) =>
        [t.id, t.title, t.description, ...(t.tags || []), ...(t.stakeholders || [])]
          .join(" ")
          .toLowerCase()
          .includes(search)
      );
    }

    formatOutput(ctx, { data: tasks, total: tasks.length }, renderTaskTable(tasks));
    return;
  }

  if (sub === "get") {
    const id = positionals[0];
    if (!id) throw argError("请提供任务 ID：kd task get <id>", "MISSING_ID");
    const task = resolveTask(taskStore, id);
    const all = taskStore.list();
    const children = all.filter((t) => String(t.parentId || "") === String(task.id));
    const links = linksStore.listAll()[String(task.id)] || null;
    const progress = progressStore.listAll()[String(task.id)] || [];
    formatOutput(
      ctx,
      { data: task, children, links, progress },
      renderTaskDetail(task, children, links, progress)
    );
    return;
  }

  if (sub === "add") {
    const rawTitle = getStringFlag(flags, "title");
    const title = String(rawTitle !== undefined ? rawTitle : positionals.join(" ")).trim();
    if (!title) throw argError("请提供任务标题：kd task add <标题>", "MISSING_TITLE");
    const quadrantRaw = getStringFlag(flags, "quadrant");
    if (quadrantRaw !== undefined) validateQuadrantOptional(quadrantRaw);
    const deadlineRaw = getStringFlag(flags, "deadline");
    if (deadlineRaw !== undefined) validateDeadlineOptional(deadlineRaw);
    const rawParent = getStringFlag(flags, "parent", "parent-id");
    const parentId = rawParent ? resolveTask(taskStore, rawParent).id : "";
    const payload = {
      title,
      text: title,
      description: getStringFlag(flags, "description") || "",
      quadrant: quadrantRaw,
      deadline: deadlineRaw,
      stakeholders: getListFlag(flags, "stakeholders") || [],
      tags: getListFlag(flags, "tags") || [],
      parentId,
      goal: {
        okrId: getStringFlag(flags, "okr-id") || "",
        okrName: getStringFlag(flags, "okr-name") || "",
        milestoneId: getStringFlag(flags, "milestone-id") || "",
        teamMilestoneId: getStringFlag(flags, "team-milestone") || "",
      },
    };
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: payload }, `[dry-run 预览] 将创建任务: ${payload.title}`);
      return;
    }
    const res = taskStore.add(payload);
    formatOutput(ctx, { data: res.data }, `已创建任务: ${res.data.id} | ${res.data.title}`);
    return;
  }

  if (sub === "add-sub") {
    const rawParent = String(positionals[0] || getStringFlag(flags, "parent", "parent-id") || "").trim();
    if (!rawParent) throw argError("请提供父任务 ID：kd task add-sub <父任务ID> <标题>", "MISSING_PARENT");
    const parent = resolveTask(taskStore, rawParent);
    const rawTitle = getStringFlag(flags, "title");
    const title = String(rawTitle !== undefined ? rawTitle : positionals.slice(1).join(" ")).trim();
    if (!title) throw argError("请提供子任务标题：kd task add-sub <父任务ID> <标题>", "MISSING_TITLE");
    const quadrantRaw = getStringFlag(flags, "quadrant");
    if (quadrantRaw !== undefined) validateQuadrantOptional(quadrantRaw);
    const deadlineRaw = getStringFlag(flags, "deadline");
    if (deadlineRaw !== undefined) validateDeadlineOptional(deadlineRaw);
    const payload = {
      parentId: parent.id,
      title,
      description: getStringFlag(flags, "description") || "",
      quadrant: quadrantRaw,
      deadline: deadlineRaw,
      stakeholders: getListFlag(flags, "stakeholders") || [],
    };
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: payload }, `[dry-run 预览] 将为 ${parent.id} 创建子任务: ${title}`);
      return;
    }
    const res = taskStore.addSubTask(payload);
    formatOutput(ctx, { data: res.data }, `已创建子任务: ${res.data.id} | ${res.data.title} (父任务: ${parent.id})`);
    return;
  }

  if (sub === "edit") {
    const id = positionals[0];
    if (!id) throw argError("请提供任务 ID：kd task edit <id> [options]", "MISSING_ID");
    const task = resolveTask(taskStore, id);
    const patch = { id: task.id };
    const title = getStringFlag(flags, "title");
    if (title !== undefined) {
      if (!title.trim()) throw argError("任务标题不能为空", "EMPTY_TITLE");
      patch.title = title;
    }
    const description = getStringFlag(flags, "description");
    if (description !== undefined) patch.description = description;
    const deadline = getStringFlag(flags, "deadline");
    if (deadline !== undefined) {
      validateDeadlineOptional(deadline);
      patch.deadline = deadline === "none" ? "" : deadline;
    }
    const stakeholders = getListFlag(flags, "stakeholders");
    if (stakeholders !== undefined) patch.stakeholders = stakeholders;
    const tags = getListFlag(flags, "tags");
    if (tags !== undefined) patch.tags = tags;
    const okrId = getStringFlag(flags, "okr-id");
    if (okrId !== undefined) patch.okrId = okrId;
    const okrName = getStringFlag(flags, "okr-name", "okr");
    if (okrName !== undefined) patch.okrName = okrName;
    const milestoneId = getStringFlag(flags, "milestone-id");
    if (milestoneId !== undefined) patch.milestoneId = milestoneId;
    const teamMilestone = getStringFlag(flags, "team-milestone");
    if (teamMilestone !== undefined) patch.teamMilestoneId = teamMilestone;
    if (flags.clear) {
      patch.parentId = "";
    } else {
      const parent = getStringFlag(flags, "parent", "parent-id");
      if (parent !== undefined) {
        patch.parentId = parent ? resolveTask(taskStore, parent).id : "";
      }
    }
    if (Object.keys(patch).length <= 1) {
      throw argError("请至少提供一个需要修改的字段", "EMPTY_PATCH");
    }
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: patch }, `[dry-run 预览] 将更新任务: ${task.id}`);
      return;
    }
    const res = taskStore.edit(patch);
    formatOutput(ctx, { data: res.data }, `已更新任务: ${res.data.id} | ${res.data.title}`);
    return;
  }

  if (sub === "move") {
    const id = positionals[0];
    const quadrant = positionals[1] || getStringFlag(flags, "quadrant");
    if (!id || !quadrant) throw argError("用法: kd task move <id> <q1|q2|q3|q4>", "MISSING_ARGS");
    validateQuadrantOptional(quadrant);
    const task = resolveTask(taskStore, id);
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: task.id, quadrant }, `[dry-run 预览] 将移动任务 ${task.id} 至象限 ${quadrant}`);
      return;
    }
    const res = taskStore.move({ id: task.id, quadrant });
    formatOutput(ctx, { data: res.data }, `已移动任务 ${res.data.id} 至象限 ${QUADRANT_SHORT[res.data.quadrant] || res.data.quadrant}`);
    return;
  }

  if (sub === "done" || sub === "undo") {
    const id = positionals[0];
    if (!id) throw argError(`用法: kd task ${sub} <id>`, "MISSING_ID");
    const task = resolveTask(taskStore, id);
    const done = sub === "done";
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: task.id, done }, `[dry-run 预览] 将标记任务 ${task.id} 为 ${done ? "done" : "todo"}`);
      return;
    }
    const res = taskStore.toggle({ id: task.id, done });
    formatOutput(ctx, { data: res.data }, `已将任务 ${res.data.id} 标记为 ${res.data.status}`);
    return;
  }

  if (sub === "block") {
    const id = positionals[0];
    if (!id) throw argError("用法: kd task block <id> [--reasons <原因> | --clear] [--type waiting|blocker]", "MISSING_ID");
    const task = resolveTask(taskStore, id);
    const reasons = flags.clear
      ? []
      : getListFlag(flags, "reasons", "reason") || positionals.slice(1);
    const blockerType = getStringFlag(flags, "type") || "waiting";
    if (!["waiting", "blocker"].includes(blockerType)) {
      throw argError(`无效的阻塞类型：${blockerType}（可选 waiting | blocker）`, "INVALID_TYPE");
    }
    if (!flags.clear && !reasons.length) {
      throw argError("请提供阻塞原因（--reasons <原因>）或传 --clear 解除阻塞", "MISSING_REASONS");
    }
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: task.id, reasons, blockerType }, `[dry-run 预览] 将更新任务 ${task.id} 阻塞状态`);
      return;
    }
    const res = taskStore.setBlock({ id: task.id, reasons, blockerType });
    const msg = reasons.length ? `已设置任务 ${task.id} 阻塞状态 (${blockerType}): ${reasons.join("；")}` : `已解除任务 ${task.id} 阻塞状态`;
    formatOutput(ctx, { data: res.data }, msg);
    return;
  }

  if (sub === "meeting") {
    const id = positionals[0];
    const stage = (positionals[1] || getStringFlag(flags, "stage") || "").toLowerCase();
    if (!id || !["none", "pending", "scheduled"].includes(stage)) {
      throw argError("用法: kd task meeting <id> <none|pending|scheduled>", "INVALID_STAGE");
    }
    const task = resolveTask(taskStore, id);
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: task.id, stage }, `[dry-run 预览] 将设置任务 ${task.id} 会议状态为 ${stage}`);
      return;
    }
    const res = taskStore.setMeeting({ id: task.id, stage });
    formatOutput(ctx, { data: res.data }, `已设置任务 ${task.id} 会议状态为 ${stage}`);
    return;
  }

  if (sub === "materials") {
    const id = positionals[0];
    const state = (positionals[1] || getStringFlag(flags, "state") || "").toLowerCase();
    if (!id || !["pending", "received"].includes(state)) {
      throw argError("用法: kd task materials <id> <pending|received>", "INVALID_STATE");
    }
    const task = resolveTask(taskStore, id);
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, id: task.id, state }, `[dry-run 预览] 将设置任务 ${task.id} 材料状态为 ${state}`);
      return;
    }
    const res = taskStore.setMaterials({ id: task.id, state });
    formatOutput(ctx, { data: res.data }, `已设置任务 ${task.id} 材料状态为 ${state}`);
    return;
  }

  if (sub === "link") {
    const id = positionals[0];
    if (!id) throw argError("用法: kd task link <id> [--milestones m1,m2] [--versions v1,v2] [--demands d1,d2]", "MISSING_ID");
    const task = resolveTask(taskStore, id);
    const milestones = getListFlag(flags, "milestones", "milestone");
    const versions = getListFlag(flags, "versions", "version");
    const demands = getListFlag(flags, "demands", "demand");
    if (milestones === undefined && versions === undefined && demands === undefined && !flags.clear) {
      throw argError("请至少指定 --milestones / --versions / --demands 或 --clear", "EMPTY_LINKS");
    }
    const payload = {
      taskId: task.id,
      ...(flags.clear ? { linkedMilestones: [], linkedVersions: [], linkedDemandIds: [] } : {}),
      ...(milestones !== undefined ? { linkedMilestones: milestones } : {}),
      ...(versions !== undefined ? { linkedVersions: versions.map((v) => ({ id: v, versionNo: v })) } : {}),
      ...(demands !== undefined ? { linkedDemandIds: demands } : {}),
    };
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, preview: payload }, `[dry-run 预览] 将更新任务 ${task.id} 关联信息`);
      return;
    }
    const res = linksStore.setLinks(payload);
    formatOutput(ctx, { data: res.links, taskId: task.id }, `已更新任务 ${task.id} 的关联信息`);
    return;
  }

  if (sub === "rm") {
    assertMaxPositionals(positionals, 1, "kd task rm <id> --yes");
    const id = positionals[0];
    if (!id) throw argError("用法: kd task rm <id> --yes", "MISSING_ID");
    if (!ctx.dryRun) requireYes(ctx, "删除任务");
    const task = resolveTask(taskStore, id);
    if (ctx.dryRun) {
      formatOutput(ctx, { dryRun: true, removed: task }, `[dry-run 预览] 将删除任务: ${task.id} | ${task.title}`);
      return;
    }
    taskStore.remove({ id: task.id });
    formatOutput(ctx, { removed: task }, `已删除任务: ${task.id} | ${task.title}`);
    return;
  }

  if (sub === "adopt-assigned") {
    assertMaxPositionals(positionals, 1, "kd task adopt-assigned <assignedId> [--parent <父任务ID>] [--payload <json>]");
    const rawAssigned = positionals[0];
    const assignedId = rawAssigned !== undefined ? String(rawAssigned).trim() : undefined;
    if (rawAssigned !== undefined && !assignedId) {
      throw argError("指派任务 ID 不能为空白", "INVALID_ARGUMENT");
    }
    const payloadRaw = getStringFlag(flags, "payload");
    const rawParent = getStringFlag(flags, "parent", "parent-id");
    const parentId = rawParent ? resolveTask(taskStore, rawParent).id : "";
    let assignedTask = null;

    if (payloadRaw !== undefined) {
      assignedTask = validateAssignedPayload(payloadRaw, assignedId);
    } else if (!assignedId) {
      throw argError("用法: kd task adopt-assigned <assignedId> [--payload <json>]", "MISSING_ID");
    }

    if (ctx.dryRun) {
      formatOutput(
        ctx,
        {
          dryRun: true,
          targetAssignedId: assignedTask ? assignedTask.id : assignedId,
          parentId,
          preview: assignedTask || { id: assignedId },
          remoteValidated: false,
        },
        `[dry-run 预览] 将承接指派任务（未校验远端）: ${assignedTask ? assignedTask.title : assignedId}`
      );
      return;
    }

    if (!assignedTask) {
      const res = await ctx.pzService.listAssigned();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      assignedTask = resolvePrefix(list, assignedId, (t) => String(t?.id || ""), "指派任务");
    }

    const adopted = taskStore.adoptAssigned({ task: assignedTask, parentId });
    formatOutput(
      ctx,
      { data: adopted.data, alreadyExisted: adopted.alreadyExisted },
      adopted.alreadyExisted
        ? `指派任务已承接过: ${adopted.data.id} | ${adopted.data.title}`
        : `已承接指派任务: ${adopted.data.id} | ${adopted.data.title}`
    );
    return;
  }

  throw argError(`未知 task 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
