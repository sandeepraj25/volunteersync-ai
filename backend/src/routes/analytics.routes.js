const router = require('express').Router();

const Volunteer = require('../models/Volunteer');
const Task = require('../models/Task');
const Application = require('../models/Application');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const [totalVolunteers, totalActiveTasks, totalMatchesMade] = await Promise.all([
      Volunteer.countDocuments({}),
      Task.countDocuments({ status: { $in: ['open', 'matched', 'assigned'] } }),
      Application.countDocuments({}),
    ]);

    const volunteersByCityAgg = await Volunteer.aggregate([
      { $group: { _id: { $toLower: '$city' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const tasksByCategoryAgg = await Task.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const highUrgencyTasks = await Task.find({ urgency: 'high', status: { $ne: 'closed' } })
      .sort({ date: 1 })
      .limit(20);

    res.json({
      totals: {
        totalVolunteers,
        totalActiveTasks,
        totalMatchesMade,
      },
      volunteersByCity: volunteersByCityAgg.map((x) => ({ city: x._id, count: x.count })),
      tasksByCategory: tasksByCategoryAgg.map((x) => ({ category: x._id, count: x.count })),
      highUrgencyTasks,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/advanced', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const now = new Date();

    const [
      volunteersByCause,
      tasksByCategoryOpen,
      supplyDemandByCity,
      avgMatchScoreAgg,
      urgencyResponseAgg,
      categorySuccessAgg,
      highUrgencyUnresolvedCount,
      avgAssignmentTimeAgg,
      highUrgencyTasks,
    ] = await Promise.all([
      Volunteer.aggregate([
        { $group: { _id: '$preferredCause', supply: { $sum: 1 } } },
        { $sort: { supply: -1 } },
      ]),
      Task.aggregate([
        { $match: { status: { $in: ['open', 'matched', 'assigned'] } } },
        { $group: { _id: '$category', demand: { $sum: 1 } } },
        { $sort: { demand: -1 } },
      ]),
      Promise.all([
        Volunteer.aggregate([
          { $group: { _id: { $toLower: '$city' }, supply: { $sum: 1 } } },
        ]),
        Task.aggregate([
          { $match: { status: { $in: ['open', 'matched', 'assigned'] } } },
          { $group: { _id: { $toLower: '$location' }, demand: { $sum: 1 } } },
        ]),
      ]).then(([supply, demand]) => {
        const byCity = new Map();
        for (const s of supply) byCity.set(s._id, { city: s._id, supply: s.supply, demand: 0 });
        for (const d of demand) {
          const existing = byCity.get(d._id) || { city: d._id, supply: 0, demand: 0 };
          existing.demand = d.demand;
          byCity.set(d._id, existing);
        }
        const rows = Array.from(byCity.values()).map((r) => ({
          ...r,
          shortage: Math.max(0, (r.demand || 0) - (r.supply || 0)),
        }));
        rows.sort((a, b) => b.shortage - a.shortage);
        return rows;
      }),
      Application.aggregate([
        { $group: { _id: null, avgMatchScore: { $avg: '$matchScore' } } },
      ]),
      Application.aggregate([
        { $match: { status: 'assigned' } },
        {
          $lookup: {
            from: 'tasks',
            localField: 'task',
            foreignField: '_id',
            as: 'task',
          },
        },
        { $unwind: '$task' },
        {
          $addFields: {
            assignmentTimeHours: {
              $divide: [{ $subtract: ['$updatedAt', '$createdAt'] }, 1000 * 60 * 60],
            },
          },
        },
        {
          $group: {
            _id: '$task.urgency',
            avgAssignmentTimeHours: { $avg: '$assignmentTimeHours' },
            assignedCount: { $sum: 1 },
          },
        },
        { $sort: { assignedCount: -1 } },
      ]),
      Task.aggregate([
        {
          $group: {
            _id: '$category',
            totalTasks: { $sum: 1 },
            successfulTasks: {
              $sum: {
                $cond: [{ $in: ['$status', ['assigned', 'closed']] }, 1, 0],
              },
            },
          },
        },
        {
          $addFields: {
            successRate: {
              $cond: [
                { $eq: ['$totalTasks', 0] },
                0,
                { $divide: ['$successfulTasks', '$totalTasks'] },
              ],
            },
          },
        },
        { $sort: { totalTasks: -1 } },
      ]),
      Task.countDocuments({ urgency: 'high', status: { $in: ['open', 'matched'] } }),
      Application.aggregate([
        { $match: { status: 'assigned' } },
        {
          $group: {
            _id: null,
            avgAssignmentTimeHours: {
              $avg: {
                $divide: [{ $subtract: ['$updatedAt', '$createdAt'] }, 1000 * 60 * 60],
              },
            },
          },
        },
      ]),
      Task.find({ urgency: 'high', status: { $ne: 'closed' } }).sort({ date: 1 }).limit(20),
    ]);

    const supplyByCause = volunteersByCause.map((x) => ({ cause: x._id, supply: x.supply }));
    const demandByCategory = tasksByCategoryOpen.map((x) => ({ category: x._id, demand: x.demand }));

    const supplyCauseMap = new Map(supplyByCause.map((x) => [x.cause, x.supply]));
    const demandCatMap = new Map(demandByCategory.map((x) => [x.category, x.demand]));
    const allKeys = Array.from(new Set([...supplyCauseMap.keys(), ...demandCatMap.keys()]));

    const supplyVsDemand = allKeys
      .map((k) => ({
        name: k,
        volunteerSupply: supplyCauseMap.get(k) || 0,
        taskDemand: demandCatMap.get(k) || 0,
      }))
      .sort((a, b) => b.taskDemand - a.taskDemand);

    const avgMatchScore = avgMatchScoreAgg?.[0]?.avgMatchScore || 0;
    const avgAssignmentTimeHours = avgAssignmentTimeAgg?.[0]?.avgAssignmentTimeHours || 0;

    const urgencyVsResponseTime = urgencyResponseAgg.map((x) => ({
      urgency: x._id,
      avgAssignmentTimeHours: x.avgAssignmentTimeHours || 0,
      assignedCount: x.assignedCount,
    }));

    const categorySuccessRate = categorySuccessAgg.map((x) => ({
      category: x._id,
      totalTasks: x.totalTasks,
      successfulTasks: x.successfulTasks,
      successRate: x.successRate,
    }));

    const cityWiseShortage = supplyDemandByCity.slice(0, 25);

    res.json({
      generatedAt: now.toISOString(),
      kpis: {
        avgMatchScore,
        avgAssignmentTimeHours,
        highUrgencyUnresolvedTasks: highUrgencyUnresolvedCount,
      },
      charts: {
        supplyVsDemand,
        cityWiseShortage,
        urgencyVsResponseTime,
        categorySuccessRate,
      },
      highUrgencyTasks,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
