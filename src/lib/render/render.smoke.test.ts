import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { Object3D, Scene } from 'three';
import { CATALOG, ROAD_HALF_WIDTH, SEGMENT_LENGTH } from '../world/catalog';
import { segmentLayout } from '../world/segments';
import { LEVELS } from '../core/levels';
import { init } from '../core/sim';
import { governorStep, initGovernor, pickTier, HYSTERESIS_MS, MIN_SCALE } from '../perf/governor';
import { DEFAULT_PROGRESS, parse, serialize } from '../core/progress';
import { layersFor, musicState } from '../audio/director';
import { Bike } from './bike';
import { Ghosts, Rain, Sky } from './ghosts';
import { Hazards } from './hazards';
import { PropField } from './props';
import { Road } from './road';
import { Furniture } from './furniture';
import { Spray } from './spray';
import { buildPath } from '../world/path';
import { themeFor } from '../world/themes';

describe('world layout', () => {
  it('is deterministic, in-segment and off the lanes', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 5000 }), fc.constantFrom('stage', 'ridge', 'dawnhwy' as const), (i, theme) => {
      const a = segmentLayout(i, theme), b = segmentLayout(i, theme);
      expect(a).toEqual(b);
      for (const p of a) {
        expect(p.z).toBeGreaterThanOrEqual(0);
        expect(p.z).toBeLessThan(SEGMENT_LENGTH);
        expect(Math.abs(p.x)).toBeGreaterThanOrEqual(ROAD_HALF_WIDTH + 1);
      }
    }));
  });
});

describe('render smoke (no WebGL, no models: procedural fallbacks)', () => {
  it('builds every layer without throwing; draw calls stay in budget', () => {
    const scene = new Scene();
    for (const level of LEVELS) {
      const theme = themeFor(level);
      const path = buildPath(level);
      const field = new PropField(scene, theme.id, 4, path);
      field.update(1234);
      const road = new Road(scene, level, path, theme);
      const hazards = new Hazards(path);
      const ghosts = new Ghosts(scene, level, path, hazards.creatures);
      const furniture = new Furniture(scene, level, path);
      const rain = new Rain(scene, 100);
      const sky = new Sky(scene, 50);
      const spray = new Spray(scene);
      const bike = new Bike();
      const s = init(3, level);
      const base = { vz: 0, dir: 0, walking: false, done: false, variant: 0, latch: false };
      s.hazards.push(
        { id: 1, kind: 'pothole', x: 0, z: 20, ...base },
        { id: 2, kind: 'pedestrian', x: 3, z: 30, ...base, dir: 1, walking: true },
        { id: 3, kind: 'matatu', x: -3, z: 40, ...base, vz: 14 },
        { id: 4, kind: 'overloaded', x: 3, z: 50, ...base, vz: 9 },
        { id: 5, kind: 'animal', x: 1, z: 60, ...base, variant: 2 },
        { id: 6, kind: 'helmet', x: 0, z: 70, ...base },
      );
      hazards.update(s.hazards, 1, 0.016);
      ghosts.update(level.zones[0]!.at - 10, 1, true, 0.016);
      furniture.update(3);
      rain.update(0, 0, 0, 0.016);
      sky.update({ x: 0, z: 0 }, 1, 0);
      spray.emit(0, 0, 0, 1, 20, 'dust', 0.016, false);
      bike.update(0, 0, 0, 0, 1, false, 0);
      expect(field.drawCalls + road.drawCalls + ghosts.drawCalls + furniture.drawCalls + hazards.drawCalls).toBeLessThanOrEqual(120);
      for (const d of [field, road, hazards, ghosts, furniture, rain, sky, spray, bike]) d.dispose();
    }
    expect(Object.keys(CATALOG).length).toBeGreaterThan(8);
    void Object3D;
  });
});
describe('governor', () => {
  it('picks tiers from benchmark time', () => {
    expect(pickTier(6)).toBe('high');
    expect(pickTier(16)).toBe('medium');
    expect(pickTier(30)).toBe('low');
  });
  it('changes at most once per 3 s and never below the min scale', () => {
    fc.assert(fc.property(fc.array(fc.double({ min: 4, max: 80, noNaN: true }), { minLength: 50, maxLength: 800 }), (frames) => {
      let g = initGovernor('medium');
      let lastChange = -Infinity, t = 0;
      for (const ms of frames) {
        const n = governorStep(g, ms);
        t += Math.min(ms, 100);
        if (n.tier !== g.tier || n.scale !== g.scale) {
          expect(t - lastChange).toBeGreaterThanOrEqual(HYSTERESIS_MS - 1e-6);
          lastChange = t;
        }
        expect(n.scale).toBeGreaterThanOrEqual(MIN_SCALE);
        expect(n.scale).toBeLessThanOrEqual(1);
        g = n;
      }
    }));
  });
  it('degrades under sustained slow frames', () => {
    let g = initGovernor('high');
    for (let i = 0; i < 600; i++) g = governorStep(g, 40);
    expect(g.tier === 'high' && g.scale === 1).toBe(false);
  });
});

describe('progress', () => {
  it('round-trips and survives corrupt input', () => {
    const p = { ...DEFAULT_PROGRESS, stars: { 1: 3, 2: 1 }, soundChoice: 'sound' as const };
    expect(parse(serialize(p))).toEqual(p);
    fc.assert(fc.property(fc.string(), (s) => {
      const r = parse(s);
      expect(r.v).toBe(1);
    }));
    expect(parse('{"v":2}')).toEqual(DEFAULT_PROGRESS);
    expect(parse(null)).toEqual(DEFAULT_PROGRESS);
  });
});

describe('audio director', () => {
  it('maps game state to music state', () => {
    expect(musicState({ lives: 9, inZone: false, phase: 'playing' })).toBe('calm');
    expect(musicState({ lives: 9, inZone: true, phase: 'playing' })).toBe('zone');
    expect(musicState({ lives: 3, inZone: true, phase: 'playing' })).toBe('danger');
    expect(musicState({ lives: 4, inZone: false, phase: 'win' })).toBe('dawn');
    expect(layersFor('danger').pulse).toBe(1);
    expect(layersFor('dawn').brightness).toBeGreaterThan(layersFor('calm').brightness);
  });
});
