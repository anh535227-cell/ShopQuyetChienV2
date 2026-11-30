import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendClickGlowBurst,
  buildSnowflakes,
  CLICK_GLOW_DURATION_MS,
  MAX_ACTIVE_GLOW_BURSTS,
  pruneExpiredGlowBursts,
} from './christmasEffects';

test('buildSnowflakes generates bounded deterministic snowflakes across width', () => {
  const flakes = buildSnowflakes(18);
  assert.equal(flakes.length, 18);
  for (const flake of flakes) {
    assert.ok(flake.leftPercent >= 2 && flake.leftPercent <= 98);
    assert.ok(flake.opacity >= 0.14 && flake.opacity <= 0.35);
    assert.ok(flake.durationSec >= 12);
  }
});

test('appendClickGlowBurst prunes expired entries and enforces max cap', () => {
  let bursts = [
    {id: 1, x: 10, y: 20, createdAt: 1000, isInteractiveTarget: true},
  ];
  // Still valid at 1300
  bursts = appendClickGlowBurst(
    bursts,
    {id: 2, x: 50, y: 60, createdAt: 1300, isInteractiveTarget: false},
    1300
  );
  assert.equal(bursts.length, 2);

  // Expired once time passes CLICK_GLOW_DURATION_MS
  const pruned = pruneExpiredGlowBursts(bursts, 1000 + CLICK_GLOW_DURATION_MS + 1);
  assert.equal(pruned.length, 1);
  assert.equal(pruned[0].id, 2);

  // Enforces MAX_ACTIVE_GLOW_BURSTS cap when spammed quickly
  let crowded = pruned;
  for (let i = 0; i < 20; i += 1) {
    crowded = appendClickGlowBurst(
      crowded,
      {id: 10 + i, x: i * 5, y: i * 5, createdAt: 1400 + i, isInteractiveTarget: true},
      1400 + i
    );
  }
  assert.equal(crowded.length, MAX_ACTIVE_GLOW_BURSTS);
});
