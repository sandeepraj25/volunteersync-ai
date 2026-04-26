const router = require('express').Router();

const Application = require('../models/Application');
const Volunteer = require('../models/Volunteer');
const Task = require('../models/Task');

const { computeMatchScore } = require('../utils/matching');
const { getIO } = require('../socket');

router.post('/', async (req, res, next) => {
  try {
    const { taskId, volunteerId } = req.body;
    if (!taskId || !volunteerId) return res.status(400).json({ message: 'taskId and volunteerId are required' });

    const [task, volunteer] = await Promise.all([Task.findById(taskId), Volunteer.findById(volunteerId)]);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    const score = computeMatchScore({ volunteer, task });

    const application = await Application.create({
      task: task._id,
      volunteer: volunteer._id,
      status: 'pending',
      matchScore: score.total,
    });

    try {
      const io = getIO();
      io.to(`ngo:${task.createdBy}`).emit('applicationSubmitted', {
        applicationId: application._id,
        taskId: task._id,
        taskTitle: task.title,
        volunteerId: volunteer._id,
        volunteerName: volunteer.fullName,
        matchScore: application.matchScore,
        distanceKm: score.breakdown?.distanceKm ?? null,
        distanceScore: score.breakdown?.distanceScore ?? 0,
        status: application.status,
      });
    } catch (_) {
      // best-effort
    }

    res.status(201).json(application);
  } catch (err) {
    if (String(err?.message || '').includes('E11000')) return res.status(409).json({ message: 'Already applied' });
    next(err);
  }
});

router.get('/by-volunteer/:volunteerId', async (req, res, next) => {
  try {
    const items = await Application.find({ volunteer: req.params.volunteerId })
      .populate('task')
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.get('/by-task/:taskId', async (req, res, next) => {
  try {
    const items = await Application.find({ task: req.params.taskId }).populate('volunteer').sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.put('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ message: 'status is required' });

    const updated = await Application.findByIdAndUpdate(req.params.id, { status }, { new: true })
      .populate('task')
      .populate('volunteer');
    if (!updated) return res.status(404).json({ message: 'Application not found' });

    try {
      const io = getIO();
      const task = updated.task;
      const volunteer = updated.volunteer;

      io.to(`ngo:${task.createdBy}`).emit('statusUpdated', {
        applicationId: updated._id,
        taskId: task._id,
        volunteerId: volunteer._id,
        status: updated.status,
      });

      io.to(`volunteer:${volunteer._id}`).emit('statusUpdated', {
        applicationId: updated._id,
        taskId: task._id,
        taskTitle: task.title,
        status: updated.status,
      });
    } catch (_) {
      // best-effort
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
