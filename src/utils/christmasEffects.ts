export interface SnowflakeSpec {
  id: number;
  leftPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  driftPx: number;
}

export interface ClickGlowBurst {
  id: number;
  x: number;
  y: number;
  createdAt: number;
  isInteractiveTarget: boolean;
}

export const CLICK_GLOW_DURATION_MS = 520;
export const MAX_ACTIVE_GLOW_BURSTS = 12;

export function buildSnowflakes(count = 22): SnowflakeSpec[] {
  const safeCount = Math.max(0, Math.min(40, Math.floor(count)));
  const flakes: SnowflakeSpec[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    // Deterministic distribution across viewport width & staggered animation phases
    const leftPercent = Number((((i * 37 + 13) % 96) + 2).toFixed(2));
    const sizePx = 2 + (i % 3);
    const durationSec = 12 + (i % 6) * 2.5;
    const delaySec = -Number(((i * 1.73) % durationSec).toFixed(2));
    const opacity = Number((0.14 + (i % 4) * 0.05).toFixed(2));
    const driftPx = ((i % 5) - 2) * 14;
    flakes.push({
      id: i,
      leftPercent,
      sizePx,
      durationSec,
      delaySec,
      opacity,
      driftPx,
    });
  }
  return flakes;
}

export function appendClickGlowBurst(
  bursts: ClickGlowBurst[],
  nextBurst: ClickGlowBurst,
  nowMs = nextBurst.createdAt
): ClickGlowBurst[] {
  const active = bursts.filter((b) => nowMs - b.createdAt < CLICK_GLOW_DURATION_MS);
  const appended = [...active, nextBurst];
  if (appended.length > MAX_ACTIVE_GLOW_BURSTS) {
    return appended.slice(appended.length - MAX_ACTIVE_GLOW_BURSTS);
  }
  return appended;
}

export function pruneExpiredGlowBursts(
  bursts: ClickGlowBurst[],
  nowMs: number
): ClickGlowBurst[] {
  return bursts.filter((b) => nowMs - b.createdAt < CLICK_GLOW_DURATION_MS);
}
