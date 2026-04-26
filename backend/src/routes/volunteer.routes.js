const router = require('express').Router();

const Volunteer = require('../models/Volunteer');
const Task = require('../models/Task');
const Application = require('../models/Application');
const { volunteerCreateSchema } = require('../validators/volunteer.validators');
const { parseStringOrArray } = require('../utils/parse');
const { computeMatchScore } = require('../utils/matching');
const { computePriorityForTask } = require('../utils/priority');
const { getIO } = require('../socket');

router.get('/', async (req, res, next) => {
  try {
    const { city, skill, cause, availability, q } = req.query;

    const filter = {};
    if (city) filter.city = new RegExp(`^${escapeRegExp(city)}$`, 'i');
    if (cause) filter.preferredCause = cause;
    if (availability) filter.availability = availability;
    if (skill) filter.skills = { $in: [new RegExp(`^${escapeRegExp(skill)}$`, 'i')] };

    if (q) {
      filter.$or = [
        { fullName: new RegExp(escapeRegExp(q), 'i') },
        { email: new RegExp(escapeRegExp(q), 'i') },
        { city: new RegExp(escapeRegExp(q), 'i') },
        { skills: { $in: [new RegExp(escapeRegExp(q), 'i')] } },
      ];
    }

    const volunteers = await Volunteer.find(filter).sort({ createdAt: -1 });
    res.json(volunteers);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = volunteerCreateSchema.parse(req.body);

    const skills = parseStringOrArray(parsed.skills).map((s) => s.trim()).filter(Boolean);

    const latitude = parsed.latitude !== undefined ? Number(parsed.latitude) : undefined;
    const longitude = parsed.longitude !== undefined ? Number(parsed.longitude) : undefined;
    const geo =
      latitude !== undefined && longitude !== undefined && !Number.isNaN(latitude) && !Number.isNaN(longitude)
        ? { type: 'Point', coordinates: [longitude, latitude] }
        : undefined;

    const volunteer = await Volunteer.create({
      fullName: parsed.fullName,
      email: parsed.email,
      phone: parsed.phone,
      city: parsed.city,
      latitude,
      longitude,
      geo,
      skills,
      availability: parsed.availability,
      preferredCause: parsed.preferredCause,
    });

    try {
      // Volunteer count changes can affect inverse-availability priority.
      // Update nearby open tasks in the same preferred cause.
      const Task = require('../models/Task');
      const io = getIO();

      let tasks = [];
      if (volunteer.geo?.coordinates?.length === 2) {
        tasks = await Task.find({
          status: { $in: ['open', 'matched'] },
          category: volunteer.preferredCause,
          geo: {
            $near: {
              $geometry: volunteer.geo,
              $maxDistance: 30000,
            },
          },
        }).limit(50);
      }

      for (const t of tasks) {
        const before = t.priorityScore;
        const p = await computePriorityForTask({ task: t });
        t.priorityScore = p.priorityScore;
        t.priorityLabel = p.priorityLabel;
        t.priorityMeta = p.priorityMeta;
        await t.save();

        if (before !== t.priorityScore) {
          io.to(`ngo:${t.createdBy}`).emit('statusUpdated', {
            type: 'taskPriorityUpdated',
            taskId: t._id,
            priorityScore: t.priorityScore,
            priorityLabel: t.priorityLabel,
          });
        }
      }
    } catch (_) {
      // best-effort
    }

    res.status(201).json(volunteer);
  } catch (err) {
    if (err?.name === 'ZodError') return res.status(400).json({ message: err.errors?.[0]?.message || 'Invalid input' });
    if (String(err?.message || '').includes('E11000')) return res.status(409).json({ message: 'Volunteer email already exists' });
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findById(req.params.id);
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    const applications = await Application.find({ volunteer: volunteer._id })
      .populate('task')
      .sort({ createdAt: -1 });

    res.json({ volunteer, applications });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/recommendations', async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findById(req.params.id);
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    const { limit = 10 } = req.query;
    let tasks;
    if (volunteer.geo?.coordinates?.length === 2) {
      tasks = await Task.find({
        status: { $in: ['open', 'matched'] },
        geo: {
          $near: {
            $geometry: volunteer.geo,
            $maxDistance: 30000,
          },
        },
      }).limit(200);
    } else {
      tasks = await Task.find({ status: { $in: ['open', 'matched'] } }).sort({ createdAt: -1 }).limit(200);
    }

    const scored = tasks
      .map((task) => {
        const score = computeMatchScore({ volunteer, task });
        return {
          task,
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

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = router;
