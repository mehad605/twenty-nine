import { useEffect, useState } from 'preact/hooks';
import { playCardToss } from '../audioFx.js';

interface ShuffleDeckProps {
  soundOn: boolean;
  onComplete?: () => void;
}

const CARD_COUNT = 18;

/**
 * Realistic 3D CSS-perspective Riffle Shuffle animation:
 * 1. Splits into left & right tilted packets with elevated shadows
 * 2. Interleaves cards one-by-one with a 3D translateZ bridge arch & staggered cascade
 * 3. Squares up cleanly before cards deal out
 */
export function ShuffleDeck({ soundOn, onComplete }: ShuffleDeckProps) {
  const [stage, setStage] = useState<'stack' | 'split' | 'riffle' | 'square'>('stack');

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Split almost immediately after mount so CSS transition triggers
    timers.push(setTimeout(() => setStage('split'), 30));

    // Begin riffle cascade + soft rapid wooden riffle ticks
    timers.push(
      setTimeout(() => {
        setStage('riffle');
        if (soundOn) {
          for (let i = 0; i < 8; i++) {
            timers.push(setTimeout(() => playCardToss(240 + i * 14, true), i * 42));
          }
        }
      }, 310)
    );

    // Square up the deck
    timers.push(setTimeout(() => setStage('square'), 860));

    // Finish
    timers.push(setTimeout(() => onComplete?.(), 1060));

    return () => {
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
          const archZ = Math.round(Math.sin((idx / (CARD_COUNT - 1)) * Math.PI) * 52);

          let transform = `translate3d(0px, ${-idx * 0.6}px, ${idx * 0.4}px) rotateZ(0deg)`;
          let delay = '0ms';
          let zIndex = idx;

          if (stage === 'split') {
            const x = isLeft ? -74 - halfIdx * 0.8 : 74 + halfIdx * 0.8;
            const y = -halfIdx * 1.1;
            const rz = isLeft ? -13 : 13;
            const ry = isLeft ? 18 : -18;
            transform = `translate3d(${x}px, ${y}px, 14px) rotateY(${ry}deg) rotateZ(${rz}deg)`;
            delay = `${halfIdx * 12}ms`;
            zIndex = isLeft ? halfIdx : halfTotal + halfIdx;
          } else if (stage === 'riffle') {
            const jitterX = (isLeft ? -3 : 3) + ((idx % 3) - 1) * 1.5;
            const y = -idx * 0.7;
            transform = `translate3d(${jitterX}px, ${y}px, ${archZ}px) rotateY(0deg) rotateZ(${isLeft ? -1.5 : 1.5}deg)`;
            delay = `${idx * 24}ms`;
            zIndex = idx;
          } else if (stage === 'square') {
            transform = `translate3d(0px, ${-idx * 0.5}px, ${idx * 0.4}px) rotateZ(0deg)`;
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
