function toRadians(deg) {
  return (Number(deg) * Math.PI) / 180;
}

function haversineKm({ lat1, lon1, lat2, lon2 }) {
  const a1 = Number(lat1);
  const b1 = Number(lon1);
  const a2 = Number(lat2);
  const b2 = Number(lon2);

  if ([a1, b1, a2, b2].some((x) => Number.isNaN(x))) return null;

  const R = 6371;
  const dLat = toRadians(a2 - a1);
  const dLon = toRadians(b2 - b1);

  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLon / 2);

  const aa = s1 * s1 + Math.cos(toRadians(a1)) * Math.cos(toRadians(a2)) * s2 * s2;
  const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
  return R * c;
}

function distanceScoreFromKm(distanceKm) {
  if (distanceKm == null) return 0;
  if (distanceKm < 5) return 20;
  if (distanceKm < 15) return 15;
  if (distanceKm < 30) return 10;
  return 0;
}

module.exports = { haversineKm, distanceScoreFromKm };
