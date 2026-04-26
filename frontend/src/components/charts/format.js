export function fmtNumber(n) {
  const x = Number(n) || 0;
  return x.toLocaleString();
}

export function fmtHours(n) {
  const x = Number(n) || 0;
  if (x < 1) return `${Math.round(x * 60)} min`;
  return `${x.toFixed(1)} h`;
}

export function fmtPercent(n) {
  const x = Number(n) || 0;
  return `${(x * 100).toFixed(0)}%`;
}
