import { expect, it } from 'vitest';
import { chapterPosition } from '../apps/web/src/lib/reading-scroll';
import { railPath } from '../apps/web/src/lib/rail-toc';
import { at, follow } from '../apps/web/src/lib/reading-spring';
import { gaugeKeyProgress } from '../apps/web/src/lib/vertical-scroll-gauge';

it('tracks actual section offsets and reaches chapters in the last viewport', () => {
  const offsets = [230, 480, 930, 2000];
  const position = (top: number) =>
    chapterPosition(offsets, top, 700, 1450, 96);
  expect(position(0)).toBe(0);
  expect(position(384)).toBeGreaterThanOrEqual(1);
  expect(position(500)).toBeCloseTo(1.26);
  expect(position(1200)).toBeGreaterThan(2);
  expect(position(1450)).toBe(3);
  expect(chapterPosition([], 0, 700, 0, 96)).toBe(0);
});

it('connects actual row centers at both depths and moves continuously between them', () => {
  const nodes = [
    { x: 6, y: 16 },
    { x: 20, y: 54 },
    { x: 6, y: 126 },
  ];
  const path = railPath(nodes);
  expect(nodes.map((_, i) => path.locate(i))).toEqual(
    nodes.map((point) => expect.objectContaining(point)),
  );
  const bend = path.locate(0.5);
  expect(bend.x).toBeCloseTo(13);
  expect(bend.y).toBeCloseTo(35);
  expect(path.locate(2).length).toBe(path.total);
});

it('retargets a morph in flight and settles at the final size', () => {
  const spring = at(140);
  expect(follow(spring, 300, 0.08, 16, 0.025)).toBe(true);
  expect(spring.position).toBeGreaterThan(140);
  expect(spring.position).toBeLessThan(300);
  for (let i = 0; i < 90; i++) follow(spring, 160, 1 / 60, 16, 0.025);
  expect(spring).toEqual(at(160));
});

it('maps gauge keyboard steps and endpoints to a clamped scroll fraction', () => {
  expect(gaugeKeyProgress('ArrowDown', 0.5)).toBeCloseTo(0.525);
  expect(gaugeKeyProgress('ArrowUp', 0.01)).toBe(0);
  expect(gaugeKeyProgress('PageDown', 0.95)).toBe(1);
  expect(gaugeKeyProgress('PageUp', 0.7)).toBeCloseTo(0.6);
  expect(gaugeKeyProgress('Home', 0.5)).toBe(0);
  expect(gaugeKeyProgress('End', 0.5)).toBe(1);
  expect(gaugeKeyProgress('Enter', 0.5)).toBeUndefined();
});
