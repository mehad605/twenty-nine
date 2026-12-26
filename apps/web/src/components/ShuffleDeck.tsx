import { useEffect, useState } from 'preact/hooks';
import { playRiffleShuffle } from '../audioFx.js';

interface ShuffleDeckProps {
  soundOn: boolean;
  onComplete?: () => void;
}

const CARD_COUNT = 16;

/**
 * 3D Perspective Riffle Shuffle + Casino Bridge animation synced with real recorded card-shuffle SFX:
 * - Double-RAF ensures initial stacked deck paints cleanly before split.
 * - Splits into two angled 3D halves, cascades cards in an alternating waterfall arch,
 *   flexes into a bridge, and squares up cleanly before dealing.
 */
export function ShuffleDeck({ soundOn, onComplete }: ShuffleDeckProps) {
  const [stage, setStage] = useState<'stack' | 'split' | 'riffle' | 'bridge' | 'square'>('stack');

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let raf1 = 0;
    let raf2 = 0;

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setStage('split');
      });
    });

    // Play authentic recorded riffle shuffle SFX as the cards begin cascading
    timers.push(
      setTimeout(() => {
        setStage('riffle');
        playRiffleShuffle(soundOn);
      }, 240)
    );

    // Classic casino bridge arch
    timers.push(setTimeout(() => setStage('bridge'), 760));

    // Square up the deck neatly
    timers.push(setTimeout(() => setStage('square'), 980));

    // Finish & hand off to card deal wave
    timers.push(setTimeout(() => onComplete?.(), 1180));

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      for (const id of timers) clearTimeout(id);
    };
  }, [soundOn]);

  return (
    <div class="riffle-stage" aria-hidden="true">
      <div class="riffle-deck-3d">
        {Array.from({ length: CARD_COUNT }, (_, idx) => {
          const isLeft = idx % 2 === 0;
          const halfIdx = Math.floor(idx / 2);
          const halfTotal = CARD_COUNT / 2;
          const arch = Math.sin((idx / (CARD_COUNT - 1)) * Math.PI);
          const archLift = Math.round(arch * 26);

          let transform = `translate3d(0px, ${-idx * 0.75}px, ${idx * 0.5}px) rotateX(18deg) rotateZ(0deg)`;
          let delay = '0ms';
          let zIndex = idx;

          if (stage === 'split') {
            const sign = isLeft ? -1 : 1;
            const xPct = sign * (82 + halfIdx * 1.5);
            const yPx = -halfIdx * 1.5;
            const ry = sign * -18;
            const rz = sign * (12 + halfIdx * 0.5);
            transform = `translate3d(${xPct}%, ${yPx}px, ${halfIdx * 1.2}px) rotateX(20deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(1.04)`;
            delay = `${halfIdx * 10}ms`;
            zIndex = isLeft ? halfIdx : halfTotal + halfIdx;
          } else if (stage === 'riffle') {
            const sign = isLeft ? -1 : 1;
            const xPx = sign * (4 + (1 - arch) * 10);
            const yPx = -idx * 0.85 - archLift;
            const ry = sign * -8 * arch;
            const rz = sign * 3;
            transform = `translate3d(${xPx.toFixed(1)}px, ${yPx.toFixed(1)}px, ${idx + archLift * 0.4}px) rotateX(16deg) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz}deg) scale(${(1 + arch * 0.08).toFixed(3)})`;
            delay = `${idx * 22}ms`;
            zIndex = idx;
          } else if (stage === 'bridge') {
            const sign = isLeft ? -1 : 1;
            const yPx = -idx * 0.7 - archLift * 0.6;
            transform = `translate3d(${sign * 2}px, ${yPx.toFixed(1)}px, ${idx * 0.8}px) rotateX(10deg) rotateZ(${sign * 1.2}deg) scale(1.02)`;
            delay = `${idx * 8}ms`;
            zIndex = idx;
          } else if (stage === 'square') {
            transform = `translate3d(0px, ${-idx * 0.65}px, ${idx * 0.4}px) rotateX(8deg) rotateZ(0deg) scale(1)`;
            delay = '0ms';
            zIndex = idx;
          }

          return (
            <div
              key={idx}
              class={`riffle-card ${stage === 'split' || stage === 'riffle' || stage === 'bridge' ? 'lifted' : ''}`}
              style={{
                transform,
                transitionDelay: delay,
                zIndex
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
