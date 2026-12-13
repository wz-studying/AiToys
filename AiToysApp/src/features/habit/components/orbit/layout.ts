import { taskStar } from '@/styles/decorTokens';

/** 轨道最多显示 5 颗星 */
export const MAX_TASKS = 5;
export const PLANET_SIZE = 56;
export const CENTER_AVATAR_SIZE = 84;

export const PLANET_COLORS = taskStar.slice(0, 5);

export interface OrbitTaskItem {
  id: number;
  taskName: string;
  icon?: string;
  checkInStatus: 'completed' | 'pending' | 'missed';
}

/** Mulberry32 PRNG：固定种子，保证星星位置不随渲染漂移 */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface NightStar {
  x: number;
  y: number;
  size: number;
  opacity: number;
  flicker: boolean;
}

/** 60 颗星：10 大 + 20 中 + 30 小，边缘留白 5%，前 12 颗参与闪烁 */
export const NIGHT_SKY_STARS: NightStar[] = (() => {
  const rand = mulberry32(20260806);
  const stars: NightStar[] = [];
  const EDGE = 0.05;

  const push = (
    count: number,
    sizeBase: number,
    sizeRange: number,
    opBase: number,
    opRange: number,
    flickerChance: number,
  ) => {
    for (let i = 0; i < count; i++) {
      stars.push({
        x: EDGE + rand() * (1 - EDGE * 2),
        y: EDGE + rand() * (1 - EDGE * 2),
        size: sizeBase + rand() * sizeRange,
        opacity: opBase + rand() * opRange,
        flicker: rand() < flickerChance && stars.filter((s) => s.flicker).length < 12,
      });
    }
  };

  push(10, 2.4, 0.8, 0.55, 0.25, 0.5);
  push(20, 1.6, 0.6, 0.4, 0.3, 0.25);
  push(30, 0.7, 0.5, 0.3, 0.4, 0.1);
  return stars;
})();

/** 6 个轨道位的绝对定位，首颗在正上方 */
export function calcPlanetPositions(
  containerWidth: number,
  containerHeight: number,
  orbitRadiusRatio = 0.7,
) {
  const centerX = containerWidth / 2;
  const centerY = containerHeight / 2;
  const orbitRadius = Math.min(centerX, centerY) * orbitRadiusRatio;

  return Array.from({ length: 6 }, (_, i) => {
    const angleRad = ((i * 60 - 90) * Math.PI) / 180;
    return {
      top: centerY + orbitRadius * Math.sin(angleRad) - PLANET_SIZE / 2,
      left: centerX + orbitRadius * Math.cos(angleRad) - PLANET_SIZE / 2,
    };
  });
}
