import { useEffect, useState } from 'preact/hooks';
import { playCardToss } from '../audioFx.js';

interface ShuffleDeckProps {
  soundOn: boolean;
  onComplete?: () => void;
}

const CARD_COUNT = 12;

/**
 * Smooth, GPU-composited Riffle Shuffle animation tuned for both Android WebView and Web:
 * - Uses double-RAF so the initial stacked frame always commits before animating.
 * - Uses 2D translate3d + rotate + scale (no preserve-3d Z-fighting on mobile GPUs).
 * - Scales split distance responsively so it never clips in portrait or landscape.
 */
export function ShuffleDeck({ soundOn, onComplete }: ShuffleDeckProps) {
  const [stage, setStage] = useState<'stack' | 'split' | 'riffle' | 'square'>('stack');

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let raf1 = 0;
    let raf2 = 0;

    // Double-RAF guarantees initial 'stack' layout paints on Android WebView before transitioning
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setStage('split');
      });
    });

    // Begin riffle cascade + soft rapid wooden riffle ticks
    timers.push(
      setTimeout(() => {
        setStage('riffle');
        if (soundOn) {
          for (let i = 0; i < 6; i++) {
            timers.push(setTimeout(() => playCardToss(240 + i * 16, true), i * 48));
          }
        }
      }, 300)
    );

    // Square up the deck
    timers.push(setTimeout(() => setStage('square'), 820));

    // Finish
    timers.push(setTimeout(() => onComplete?.(), 1040));

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      for (const id of timers) clearTimeout(id);
    };
  }, [soundOn]);

  return (
    <div class="riffle-stage" aria-hidden="true">
      <div class="riffle-deck">
        {Array.from({ length: CARD_COUNT }, (_, idx) => {
          const isLeft = idx % 2 === 0;
          const halfIdx = Math.floor(idx / 2);
          const halfTotal = CARD_COUNT / 2;
          const archLift = Math.round(Math.sin((idx / (CARD_COUNT - 1)) * Math.PI) * 18);

          let transform = `translate3d(0px, ${-idx * 0.7}px, 0px) rotate(0deg) scale(1)`;
          let delay = '0ms';
          let zIndex = idx;

          if (stage === 'split') {
            const sign = isLeft ? -1 : 1;
            const xPct = sign * (72 + halfIdx * 2);
            const yPx = -halfIdx * 1.4;
            const rz = sign * (10 + halfIdx * 0.6);
            transform = `translate3d(${xPct}%, ${yPx}px, 0px) rotate(${rz}deg) scale(1.03)`;
            delay = `${halfIdx * 14}ms`;
            zIndex = isLeft ? halfIdx : halfTotal + halfIdx;
          } else if (stage === 'riffle') {
            const jitterX = (isLeft ? -3 : 3) + ((idx % 3) - 1) * 1.5;
            const yPx = -idx * 0.8 - archLift;
            const rz = isLeft ? -2 : 2;
            const scale = 1 + archLift * 0.004;
            transform = `translate3d(${jitterX}px, ${yPx}px, 0px) rotate(${rz}deg) scale(${scale.toFixed(3)})`;
            delay = `${idx * 28}ms`;
            zIndex = idx;
          } else if (stage === 'square') {
            transform = `translate3d(0px, ${-idx * 0.6}px, 0px) rotate(0deg) scale(1)`;
            delay = '0ms';
            zIndex = idx;
          }

          return (
            <div
              key={idx}
              class={`riffle-card ${stage === 'split' || stage === 'riffle' ? 'lifted' : ''}`}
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
