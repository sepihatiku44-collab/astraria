import { originalLook } from '@astraria/content';
import { describe, expect, it } from 'vitest';
import paintList from '../assets/marks/paints.json';
import { changesFor, recolour, type PaintList } from './recolour';

const list = paintList as unknown as PaintList;

describe('the colours of a character', () => {
  it('stay as drawn for the original look', () => {
    for (const classId of Object.keys(list.heroes)) {
      expect(changesFor(classId, originalLook, list).size).toBe(0);
    }
  });

  it('change only the part that was chosen', () => {
    for (const [classId, hero] of Object.entries(list.heroes)) {
      const changes = changesFor(classId, { ...originalLook, hair: 'ember' }, list);
      const hair = list.paints[hero?.hair ?? ''];
      expect(changes.size, classId).toBe(hair?.colours.length);
      for (const mark of changes.keys()) {
        expect(mark).toBeGreaterThanOrEqual(hair?.first ?? 0);
        expect(mark).toBeLessThan((hair?.first ?? 0) + (hair?.colours.length ?? 0));
      }
    }
  });

  it('keep the shadow of a pixel, its transparency, and pixels without a mark', () => {
    const changes = new Map([[7, { from: [200, 100, 0], to: [100, 200, 50] }]]);
    // Fully lit, in half shadow, transparent, not marked
    const pixels = new Uint8ClampedArray([
      ...[200, 100, 0, 255],
      ...[100, 50, 0, 255],
      ...[200, 100, 0, 0],
      ...[200, 100, 0, 255],
    ]);
    const marks = new Uint8ClampedArray([7, 0, 0, 255, 7, 0, 0, 255, 7, 0, 0, 255, 0, 0, 0, 0]);
    recolour(pixels, marks, changes);
    expect([...pixels]).toEqual([
      ...[100, 200, 50, 255],
      ...[50, 100, 50, 255],
      ...[200, 100, 0, 0],
      ...[200, 100, 0, 255],
    ]);
  });
});
