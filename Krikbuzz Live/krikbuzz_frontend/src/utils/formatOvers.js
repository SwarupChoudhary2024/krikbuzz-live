export function formatOvers(legalBalls = 0) {
  const balls = Math.max(0, Number(legalBalls) || 0);
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}
