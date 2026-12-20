import night from '@/assets/art/night.webp';
import day from '@/assets/art/day.webp';
import { useState } from 'react';
import { PixelIcon, Sparkle } from './Pixel';

// Percentages refer to the landscape, including when it is cropped on a phone.
const stars = [
  [10, 17],
  [28, 8],
  [33, 26],
  [48, 15],
  [64, 8],
  [67.65, 16.8],
  [74.7, 19.9],
  [80.4, 6.2],
  [88, 12.5],
];
const fireflies = [
  [59, 76],
  [65, 87],
  [67, 79],
  [75, 83],
  [87, 66],
  [92, 77],
  [96, 59],
  [89, 83],
];

export function Sky({ light }: { light: boolean }) {
  const [hearts, setHearts] = useState(0);
  return (
    <div className="sky">
      <div className="landscape">
        <img className="landscape-art" fetchPriority="high" src={light ? day : night} alt="" />
        {!light &&
          stars.map(([x, y], i) => (
            <i
              key={i}
              className="star"
              style={{ left: x + '%', top: y + '%', animationDelay: -i * 1.37 + 's' }}
            >
              <Sparkle />
            </i>
          ))}
        {fireflies.map(([x, y], i) => (
          <i
            key={i}
            className="firefly"
            style={{ left: x + '%', top: y + '%', animationDelay: -i * 2.47 + 's' }}
          />
        ))}
        <button
          className="pet"
          type="button"
          aria-label="Pet the cat"
          onClick={() => setHearts((n) => n + 1)}
        >
          {hearts > 0 && (
            <span key={hearts} className="cat-love">
              <PixelIcon name="heart" />
            </span>
          )}
          <span className="sr-only" aria-live="polite">
            {hearts > 0 && 'Purr! ' + '♥'.repeat(1 + ((hearts - 1) % 3))}
          </span>
        </button>
      </div>
    </div>
  );
}
