const router = require('express').Router();

const Task = require('../models/Task');
const Volunteer = require('../models/Volunteer');
const Application = require('../models/Application');

const { requireAuth, requireRole } = require('../middleware/auth');
const { taskCreateSchema } = require('../validators/task.validators');
const { parseStringOrArray } = require('../utils/parse');
const { computeMatchScore } = require('../utils/matching');
const { getIO } = require('../socket');
const { computePriorityForTask } = require('../utils/priority');
const {
  buildVolunteerEmbeddingText,
  buildTaskEmbeddingText,
  ensureEmbeddingCache,
  scoreVolunteerForTaskHybrid,
} = require('../utils/aiMatching');

router.get('/', async (req, res, next) => {
  try {
    const { category, urgency, location, status, q } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (urgency) filter.urgency = urgency;
    if (status) filter.status = status;
    if (location) filter.location = new RegExp(`^${escapeRegExp(location)}$`, 'i');

    if (q) {
      filter.$or = [
        { title: new RegExp(escapeRegExp(q), 'i') },
        { description: new RegExp(escapeRegExp(q), 'i') },
        { requiredSkills: { $in: [new RegExp(escapeRegExp(q), 'i')] } },
      ];
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const parsed = taskCreateSchema.parse(req.body);

    const requiredSkills = parseStringOrArray(parsed.requiredSkills).map((s) => s.trim()).filter(Boolean);

    const latitude = parsed.latitude !== undefined ? Number(parsed.latitude) : undefined;
    const longitude = parsed.longitude !== undefined ? Number(parsed.longitude) : undefined;
    const geo =
      latitude !== undefined && longitude !== undefined && !Number.isNaN(latitude) && !Number.isNaN(longitude)
        ? { type: 'Point', coordinates: [longitude, latitude] }
        : undefined;

    const taskDoc = new Task({
      createdBy: req.user.id,
      title: parsed.title,
      description: parsed.description,
      requiredSkills,
      location: parsed.location,
      latitude,
      longitude,
      geo,
      date: new Date(parsed.date),
      urgency: parsed.urgency,
      volunteersNeeded: parsed.volunteersNeeded,
      category: parsed.category,
      status: parsed.status || 'open',
    });

    const priority = await computePriorityForTask({ task: taskDoc });
    taskDoc.priorityScore = priority.priorityScore;
    taskDoc.priorityLabel = priority.priorityLabel;
    taskDoc.priorityMeta = priority.priorityMeta;

    const task = await taskDoc.save();

    try {
      const io = getIO();
      let candidates;
      if (task.geo?.coordinates?.length === 2) {
        candidates = await Volunteer.find({
          geo: {
            $near: {
              $geometry: task.geo,
              $maxDistance: 30000,
            },
          },
        }).limit(500);
      } else {
        candidates = await Volunteer.find({}).sort({ createdAt: -1 }).limit(500);
      }

      for (const v of candidates) {
        const score = computeMatchScore({ volunteer: v, task });
        if ((score.breakdown?.skills || 0) === 0) continue;

        io.to(`volunteer:${v._id}`).emit('taskCreated', {
          taskId: task._id,
          title: task.title,
          category: task.category,
          urgency: task.urgency,
          location: task.location,
          distanceKm: score.breakdown?.distanceKm ?? null,
          distanceScore: score.breakdown?.distanceScore ?? 0,
          ruleScore: score.total,
        });
      }
    } catch (_) {
      // Socket notifications are best-effort; do not fail the API request.
    }

    res.status(201).json(task);
  } catch (err) {
    if (err?.name === 'ZodError') return res.status(400).json({ message: err.errors?.[0]?.message || 'Invalid input' });
    next(err);
  }
});

router.get('/mine', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const tasks = await Task.find({ createdBy: req.user.id }).sort({ priorityScore: -1, createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const applications = await Application.find({ task: task._id }).populate('volunteer').sort({ createdAt: -1 });

    res.json({ task, applications });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const existing = await Task.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Task not found' });
    if (String(existing.createdBy) !== String(req.user.id)) return res.status(403).json({ message: 'Forbidden' });

    const parsed = taskCreateSchema.partial().parse(req.body);

    if (parsed.requiredSkills !== undefined) {
      parsed.requiredSkills = parseStringOrArray(parsed.requiredSkills).map((s) => s.trim()).filter(Boolean);
    }
    if (parsed.date !== undefined) parsed.date = new Date(parsed.date);

    if (parsed.latitude !== undefined) parsed.latitude = Number(parsed.latitude);
    if (parsed.longitude !== undefined) parsed.longitude = Number(parsed.longitude);
    if (parsed.latitude !== undefined || parsed.longitude !== undefined) {
      const lat = parsed.latitude !== undefined ? parsed.latitude : existing.latitude;
      const lon = parsed.longitude !== undefined ? parsed.longitude : existing.longitude;
      if (lat !== undefined && lon !== undefined && !Number.isNaN(lat) && !Number.isNaN(lon)) {
        parsed.geo = { type: 'Point', coordinates: [lon, lat] };
      }
    }

    const updated = await Task.findByIdAndUpdate(req.params.id, parsed, { new: true });
    if (!updated) return res.status(404).json({ message: 'Task not found' });

    const priority = await computePriorityForTask({ task: updated });
    const before = updated.priorityScore;
    updated.priorityScore = priority.priorityScore;
    updated.priorityLabel = priority.priorityLabel;
    updated.priorityMeta = priority.priorityMeta;
    await updated.save();

    if (before !== updated.priorityScore) {
      try {
        const io = getIO();
        io.to(`ngo:${updated.createdBy}`).emit('statusUpdated', {
          type: 'taskPriorityUpdated',
          taskId: updated._id,
          priorityScore: updated.priorityScore,
          priorityLabel: updated.priorityLabel,
        });
      } catch (_) {
        // best-effort
      }
    }

    res.json(updated);
  } catch (err) {
    if (err?.name === 'ZodError') return res.status(400).json({ message: err.errors?.[0]?.message || 'Invalid input' });
    next(err);
  }
});

router.delete('/:id', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const existing = await Task.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Task not found' });
    if (String(existing.createdBy) !== String(req.user.id)) return res.status(403).json({ message: 'Forbidden' });

    await Application.deleteMany({ task: existing._id });
    await existing.deleteOne();

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/recommendations', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (String(task.createdBy) !== String(req.user.id)) return res.status(403).json({ message: 'Forbidden' });

    const { limit = 10 } = req.query;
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

    const scored = volunteers
      .map((volunteer) => {
        const score = computeMatchScore({ volunteer, task });
        return {
          volunteer,
          score: score.total,
          distanceKm: score.breakdown?.distanceKm ?? null,
          distanceScore: score.breakdown?.distanceScore ?? 0,
          breakdown: score.breakdown,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, Number(limit) || 10);

    res.json(scored);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/ai-recommendations', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (String(task.createdBy) !== String(req.user.id)) return res.status(403).json({ message: 'Forbidden' });

    const { limit = 10 } = req.query;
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

    const taskText = buildTaskEmbeddingText(task);
    await ensureEmbeddingCache({
      doc: task,
      text: taskText,
      embeddingProvider: process.env.OPENAI_API_KEY ? 'openai' : 'tfidf',
    });

    const scored = [];
    for (const volunteer of volunteers) {
      const volunteerText = buildVolunteerEmbeddingText(volunteer);

      await ensureEmbeddingCache({
        doc: volunteer,
        text: volunteerText,
        embeddingProvider: process.env.OPENAI_API_KEY ? 'openai' : 'tfidf',
      });

      const result = await scoreVolunteerForTaskHybrid({ volunteer, task, ruleWeight: 0.6 });

      const distanceKm = result.explanation?.ruleBreakdown?.distanceKm ?? null;
      const distanceScore = result.explanation?.ruleBreakdown?.distanceScore ?? 0;
      scored.push({
        volunteerId: volunteer._id,
        finalScore: result.finalScore,
        ruleScore: result.ruleScore,
        embeddingScore: result.embeddingScore,
        distanceKm,
        distanceScore,
        explanation: {
          ruleBreakdown: result.explanation.ruleBreakdown,
          semantic: result.explanation.semantic,
          overlapSkills: result.explanation.ruleBreakdown?.overlapSkills || [],
        },
      });
    }

    scored.sort((a, b) => b.finalScore - a.finalScore);
    res.json(scored.slice(0, Number(limit) || 10));
  } catch (err) {
    next(err);
  }
});

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = router;
