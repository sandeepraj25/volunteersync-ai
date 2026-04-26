function normalizeList(list) {
  return (list || [])
    .map((s) => String(s).trim().toLowerCase())
    .filter(Boolean);
}

const { haversineKm, distanceScoreFromKm } = require('./distance');

function computeMatchScore({ volunteer, task }) {
  const vSkills = new Set(normalizeList(volunteer.skills));
  const tSkills = normalizeList(task.requiredSkills);
  const overlap = tSkills.filter((s) => vSkills.has(s));

  const skillScore = tSkills.length === 0 ? 0 : Math.round((overlap.length / tSkills.length) * 50);

  const distanceKm = haversineKm({
    lat1: volunteer.latitude,
    lon1: volunteer.longitude,
    lat2: task.latitude,
    lon2: task.longitude,
  });
  const locationScore = distanceScoreFromKm(distanceKm);

  const availabilityScore = availabilityCompatible(volunteer.availability, task.date) ? 20 : 0;

  const causeScore =
    String(volunteer.preferredCause || '').trim().toLowerCase() ===
    String(task.category || '').trim().toLowerCase()
      ? 10
      : 0;

  const total = Math.max(0, Math.min(100, skillScore + locationScore + availabilityScore + causeScore));

  return {
    total,
    breakdown: {
      skills: skillScore,
      location: locationScore,
      distanceKm,
      distanceScore: locationScore,
      availability: availabilityScore,
      cause: causeScore,
      overlapSkills: overlap,
    },
  };
}

function availabilityCompatible(volAvailability, taskDate) {
  if (!taskDate) return false;
  const d = new Date(taskDate);
  const day = d.getDay();
  const isWeekend = day === 0 || day === 6;

  if (volAvailability === 'full-time') return true;
  if (volAvailability === 'part-time') return true;
  if (volAvailability === 'weekdays') return !isWeekend;
  if (volAvailability === 'weekends') return isWeekend;

  return false;
}

module.exports = { computeMatchScore };
