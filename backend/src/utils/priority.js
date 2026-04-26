const Volunteer = require('../models/Volunteer');

function urgencyPoints(urgency) {
  if (urgency === 'high') return 40;
  if (urgency === 'medium') return 25;
  return 10;
}

function categoryImportancePoints(category) {
  const weights = {
    'disaster-relief': 10,
    health: 9,
    food: 8,
    education: 6,
    community: 5,
    environment: 4,
  };
  return Math.max(0, Math.min(10, weights[category] ?? 5));
}

function timeRemainingPoints(taskDate, now = new Date()) {
  const d = new Date(taskDate);
  if (Number.isNaN(d.getTime())) return { points: 0, hours: 0 };
  const hours = (d.getTime() - now.getTime()) / (1000 * 60 * 60);
  if (hours <= 0) return { points: 20, hours: 0 };

  const days = hours / 24;
  if (days <= 1) return { points: 20, hours };
  if (days <= 3) return { points: 15, hours };
  if (days <= 7) return { points: 10, hours };
  if (days <= 14) return { points: 5, hours };
  return { points: 0, hours };
}

function volunteersInversePoints(count) {
  const c = Number(count) || 0;
  if (c <= 0) return 30;
  if (c <= 2) return 25;
  if (c <= 5) return 15;
  if (c <= 10) return 5;
  return 0;
}

async function estimateAvailableVolunteersCount({ task, maxDistanceMeters = 30000, limitCandidates = 1000 }) {
  if (!task?.geo?.coordinates || task.geo.coordinates.length !== 2) return 0;

  const candidates = await Volunteer.find({
    preferredCause: task.category,
    geo: {
      $near: {
        $geometry: task.geo,
        $maxDistance: maxDistanceMeters,
      },
    },
  }).limit(limitCandidates);

  // Availability compatibility is partly time-based; keep it simple but consistent with matching.js
  const date = new Date(task.date);
  const day = date.getDay();
  const isWeekend = day === 0 || day === 6;

  let count = 0;
  for (const v of candidates) {
    if (v.availability === 'full-time' || v.availability === 'part-time') {
      count += 1;
      continue;
    }
    if (v.availability === 'weekdays' && !isWeekend) count += 1;
    if (v.availability === 'weekends' && isWeekend) count += 1;
  }

  return count;
}

function labelFromScore(score) {
  if (score >= 80) return 'Critical';
  if (score >= 60) return 'High';
  return 'Normal';
}

async function computePriorityForTask({ task, now = new Date() }) {
  const u = urgencyPoints(task.urgency);
  const time = timeRemainingPoints(task.date, now);
  const cat = categoryImportancePoints(task.category);

  const availableCount = await estimateAvailableVolunteersCount({ task });
  const inv = volunteersInversePoints(availableCount);

  const total = Math.max(0, Math.min(100, u + inv + time.points + cat));

  return {
    priorityScore: total,
    priorityLabel: labelFromScore(total),
    priorityMeta: {
      urgencyPoints: u,
      volunteersInversePoints: inv,
      timeRemainingPoints: time.points,
      categoryImportancePoints: cat,
      volunteersAvailableCount: availableCount,
      timeRemainingHours: time.hours,
      updatedAt: new Date(),
    },
  };
}

module.exports = {
  computePriorityForTask,
};
