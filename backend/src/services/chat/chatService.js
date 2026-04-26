const Task = require('../../models/Task');
const Volunteer = require('../../models/Volunteer');
const Application = require('../../models/Application');

const { NGO_ASSISTANT_SYSTEM_PROMPT } = require('./systemPrompt');
const { openAIChatJSON, openAIRespond } = require('./openaiClient');
const { fallbackParseIntent } = require('./intentFallback');
const { computeMatchScore } = require('../../utils/matching');
const { scoreVolunteerForTaskHybrid } = require('../../utils/aiMatching');

async function handleChat({ ngoUserId, message }) {
  const question = String(message || '').trim();
  if (!question) return { answer: 'Please type a question.' };

  const intent = await parseIntent(question);

  if (intent.action === 'help') {
    return {
      answer: intent.params.question,
      meta: { examples: intent.params.examples },
    };
  }

  const context = await runAction({ ngoUserId, intent, question });

  if (process.env.OPENAI_API_KEY) {
    const answer = await openAIRespond({ system: NGO_ASSISTANT_SYSTEM_PROMPT, context, question });
    return { answer, context };
  }

  const answer = renderMockAnswer({ intent, context });
  return { answer, context };
}

async function parseIntent(question) {
  if (!process.env.OPENAI_API_KEY) return fallbackParseIntent(question);

  try {
    const obj = await openAIChatJSON({ system: NGO_ASSISTANT_SYSTEM_PROMPT, user: question });

    const action = obj?.action;
    const params = obj?.params || {};

    const allowed = new Set(['highUrgencyTasks', 'cityShortage', 'taskRecommendations', 'supplyVsDemand', 'help']);
    if (!allowed.has(action)) return fallbackParseIntent(question);

    return { action, params };
  } catch (_) {
    return fallbackParseIntent(question);
  }
}

async function runAction({ ngoUserId, intent, question }) {
  const limit = Number(intent.params?.limit || 10);

  if (intent.action === 'highUrgencyTasks') {
    const tasks = await Task.find({ createdBy: ngoUserId, urgency: 'high', status: { $ne: 'closed' } })
      .sort({ date: 1 })
      .limit(Math.min(25, limit));

    return { action: intent.action, tasks };
  }

  if (intent.action === 'cityShortage') {
    const [supply, demand] = await Promise.all([
      Volunteer.aggregate([{ $group: { _id: { $toLower: '$city' }, supply: { $sum: 1 } } }]),
      Task.aggregate([
        { $match: { status: { $in: ['open', 'matched', 'assigned'] } } },
        { $group: { _id: { $toLower: '$location' }, demand: { $sum: 1 } } },
      ]),
    ]);

    const byCity = new Map();
    for (const s of supply) byCity.set(s._id, { city: s._id, supply: s.supply, demand: 0 });
    for (const d of demand) {
      const existing = byCity.get(d._id) || { city: d._id, supply: 0, demand: 0 };
      existing.demand = d.demand;
      byCity.set(d._id, existing);
    }

    const rows = Array.from(byCity.values())
      .map((r) => ({ ...r, shortage: Math.max(0, (r.demand || 0) - (r.supply || 0)) }))
      .sort((a, b) => b.shortage - a.shortage)
      .slice(0, Math.min(25, limit));

    return { action: intent.action, cityShortage: rows };
  }

  if (intent.action === 'supplyVsDemand') {
    const [volunteersByCause, tasksByCategoryOpen] = await Promise.all([
      Volunteer.aggregate([{ $group: { _id: '$preferredCause', supply: { $sum: 1 } } }]),
      Task.aggregate([
        { $match: { status: { $in: ['open', 'matched', 'assigned'] } } },
        { $group: { _id: '$category', demand: { $sum: 1 } } },
      ]),
    ]);

    const supplyMap = new Map(volunteersByCause.map((x) => [x._id, x.supply]));
    const demandMap = new Map(tasksByCategoryOpen.map((x) => [x._id, x.demand]));
    const all = Array.from(new Set([...supplyMap.keys(), ...demandMap.keys()]));

    const rows = all.map((k) => ({ category: k, supply: supplyMap.get(k) || 0, demand: demandMap.get(k) || 0 }));
    rows.sort((a, b) => b.demand - a.demand);

    return { action: intent.action, supplyVsDemand: rows };
  }

  if (intent.action === 'taskRecommendations') {
    const mode = intent.params?.mode === 'ai' ? 'ai' : 'rule';
    let task = null;

    if (intent.params?.taskId) {
      task = await Task.findById(intent.params.taskId);
    }

    if (!task && intent.params?.title) {
      task = await Task.findOne({ title: new RegExp(escapeRegExp(intent.params.title), 'i') }).sort({ createdAt: -1 });
    }

    if (!task) {
      // Attempt to find by a loose quoted phrase in question
      const m = String(question).match(/"([^"]{3,60})"/);
      if (m?.[1]) {
        task = await Task.findOne({ title: new RegExp(escapeRegExp(m[1]), 'i') }).sort({ createdAt: -1 });
      }
    }

    if (!task) {
      const recent = await Task.find({ createdBy: ngoUserId }).sort({ createdAt: -1 }).limit(5);
      return {
        action: intent.action,
        error: 'Task not found. Provide a taskId or a clearer title.',
        recentTasks: recent.map((t) => ({ id: t._id, title: t.title, urgency: t.urgency, category: t.category })),
      };
    }

    let volunteers;
    if (task.geo?.coordinates?.length === 2) {
      volunteers = await Volunteer.find({
        geo: {
          $near: {
            $geometry: task.geo,
            $maxDistance: 30000,
          },
        },
      }).limit(200);
    } else {
      volunteers = await Volunteer.find({}).sort({ createdAt: -1 }).limit(200);
    }

    const scored = [];
    for (const v of volunteers) {
      if (mode === 'ai') {
        const r = await scoreVolunteerForTaskHybrid({ volunteer: v, task, ruleWeight: 0.6 });
        scored.push({
          volunteerId: v._id,
          name: v.fullName,
          finalScore: r.finalScore,
          ruleScore: r.ruleScore,
          embeddingScore: r.embeddingScore,
          distanceKm: r.explanation?.ruleBreakdown?.distanceKm ?? null,
          distanceScore: r.explanation?.ruleBreakdown?.distanceScore ?? 0,
          overlapSkills: r.explanation?.ruleBreakdown?.overlapSkills || [],
        });
      } else {
        const r = computeMatchScore({ volunteer: v, task });
        scored.push({
          volunteerId: v._id,
          name: v.fullName,
          ruleScore: r.total,
          distanceKm: r.breakdown?.distanceKm ?? null,
          distanceScore: r.breakdown?.distanceScore ?? 0,
          overlapSkills: r.breakdown?.overlapSkills || [],
        });
      }
    }

    scored.sort((a, b) => (b.finalScore ?? b.ruleScore) - (a.finalScore ?? a.ruleScore));

    const top = scored.slice(0, Math.min(10, limit));

    const applicationCounts = await Application.countDocuments({ task: task._id });

    return {
      action: intent.action,
      mode,
      task: {
        id: task._id,
        title: task.title,
        urgency: task.urgency,
        category: task.category,
        location: task.location,
        date: task.date,
        applications: applicationCounts,
      },
      recommendations: top,
    };
  }

  return { action: 'help' };
}

function renderMockAnswer({ intent, context }) {
  if (intent.action === 'highUrgencyTasks') {
    const tasks = context.tasks || [];
    if (!tasks.length) return 'You have no high-urgency tasks right now.';
    return `High urgency tasks (top ${tasks.length}):\n- ${tasks.map((t) => `${t.title} (${t.location})`).join('\n- ')}`;
  }

  if (intent.action === 'cityShortage') {
    const rows = context.cityShortage || [];
    if (!rows.length) return 'No shortage data available yet.';
    const top = rows.slice(0, 5);
    return `Top city shortages:\n- ${top.map((r) => `${r.city}: shortage ${r.shortage} (demand ${r.demand}, supply ${r.supply})`).join('\n- ')}`;
  }

  if (intent.action === 'supplyVsDemand') {
    const rows = context.supplyVsDemand || [];
    const top = rows.slice(0, 5);
    return `Supply vs demand (top categories by demand):\n- ${top.map((r) => `${r.category}: demand ${r.demand}, supply ${r.supply}`).join('\n- ')}`;
  }

  if (intent.action === 'taskRecommendations') {
    if (context.error) return `${context.error}`;
    const recs = context.recommendations || [];
    if (!recs.length) return 'No recommendations found.';
    const title = context.task?.title || 'this task';
    return `Top volunteers for ${title}:\n- ${recs
      .map((r) => `${r.name} (score ${r.finalScore ?? r.ruleScore}, distance ${r.distanceKm ? r.distanceKm.toFixed(1) : 'N/A'}km, overlap: ${(r.overlapSkills || []).join(', ') || '—'})`)
      .join('\n- ')}`;
  }

  return 'Ask me about high urgency tasks, city shortage, or volunteer recommendations for a task.';
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { handleChat };
