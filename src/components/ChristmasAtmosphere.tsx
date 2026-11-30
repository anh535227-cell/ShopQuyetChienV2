import {useEffect, useMemo, useRef, useState, type CSSProperties} from 'react';
import {
  appendClickGlowBurst,
  buildSnowflakes,
  CLICK_GLOW_DURATION_MS,
  pruneExpiredGlowBursts,
  type ClickGlowBurst,
} from '../utils/christmasEffects';

const INTERACTIVE_SELECTOR =
  'button, a[href], select, input, textarea, label, [role="button"], [role="tab"], [role="menuitem"]';

export function ChristmasAtmosphere() {
  const snowflakes = useMemo(() => buildSnowflakes(20), []);
  const [bursts, setBursts] = useState<ClickGlowBurst[]>([]);
  const nextIdRef = useRef(1);

  useEffect(() => {
    const activeTimers = new Set<number>();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const interactiveEl = target?.closest(INTERACTIVE_SELECTOR) ?? null;

      if (interactiveEl instanceof HTMLElement) {
        interactiveEl.classList.remove('click-glow-flash');
        // Force reflow so rapid consecutive clicks restart cleanly
        void interactiveEl.offsetWidth;
        interactiveEl.classList.add('click-glow-flash');
        const flashTimer = window.setTimeout(() => {
          interactiveEl.classList.remove('click-glow-flash');
          activeTimers.delete(flashTimer);
        }, 450);
        activeTimers.add(flashTimer);
      }

      const now = Date.now();
      const burstId = nextIdRef.current++;
      const nextBurst: ClickGlowBurst = {
        id: burstId,
        x: event.clientX,
        y: event.clientY,
        createdAt: now,
        isInteractiveTarget: Boolean(interactiveEl),
      };

      setBursts((prev) => appendClickGlowBurst(prev, nextBurst, now));

      const cleanupTimer = window.setTimeout(() => {
        setBursts((prev) => pruneExpiredGlowBursts(prev, Date.now()));
        activeTimers.delete(cleanupTimer);
      }, CLICK_GLOW_DURATION_MS + 40);
      activeTimers.add(cleanupTimer);
    };

    document.addEventListener('pointerdown', handlePointerDown, {passive: true});
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      for (const timer of activeTimers) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  return (
    <>
      {/* Gentle Christmas Snowfall Overlay (non-blocking, low opacity for eye comfort) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-20 overflow-hidden"
      >
        {snowflakes.map((flake) => (
          <span
            key={flake.id}
            className="christmas-snowflake absolute -top-4 rounded-full bg-[#DCEEE3]"
            style={
              {
                left: `${flake.leftPercent}%`,
                width: `${flake.sizePx}px`,
                height: `${flake.sizePx}px`,
                opacity: flake.opacity,
                animationDuration: `${flake.durationSec}s`,
                animationDelay: `${flake.delaySec}s`,
                '--snow-drift': `${flake.driftPx}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Ephemeral Green Click-Glow Overlay */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-[60] overflow-hidden"
      >
        {bursts.map((burst) => {
          const size = burst.isInteractiveTarget ? 160 : 112;
          return (
            <span
              key={burst.id}
              data-testid="click-glow-burst"
              className="animate-green-click-aura fixed rounded-full"
              style={{
                left: `${burst.x}px`,
                top: `${burst.y}px`,
                width: `${size}px`,
                height: `${size}px`,
                background: burst.isInteractiveTarget
                  ? 'radial-gradient(circle, rgba(74,222,128,0.62) 0%, rgba(34,197,94,0.34) 38%, rgba(22,163,74,0) 72%)'
                  : 'radial-gradient(circle, rgba(74,222,128,0.44) 0%, rgba(34,197,94,0.22) 40%, rgba(22,163,74,0) 72%)',
                boxShadow: burst.isInteractiveTarget
                  ? '0 0 36px rgba(74,222,128,0.58)'
                  : '0 0 22px rgba(74,222,128,0.36)',
              }}
            />
          );
        })}
      </div>
    </>
  );
}
