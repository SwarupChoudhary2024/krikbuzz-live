const MAX_BALLS = 120;
const overKey = (ball) => `${ball.game}-${ball.innings}-${ball.over}`;

// Drop the first over, which may be incomplete.
export const wholeOvers = (balls) =>
  balls.length ? balls.filter((ball) => overKey(ball) !== overKey(balls[0])) : balls;

// Keep the list short by removing whole overs, never part of one.
export function trimToOvers(balls) {
  let kept = balls;
  while (kept.length > MAX_BALLS) kept = wholeOvers(kept);
  return kept;
}

export function mergeChat(current, incoming) {
  const byId = new Map([...current, ...incoming].map((message) => [message.id, message]));
  return [...byId.values()].sort((a, b) => a.id - b.id).slice(-100);
}
