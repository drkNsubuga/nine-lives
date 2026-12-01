import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { BIKE_TYPES, consume, initEnergy, limit, PUSH_SPEED, refill, regenerate, gauge, type BikeType } from './energy';
import { DEFAULT_LEVEL, LEVELS, type Level } from './levels';
import { DEFAULT_LOADOUT, type Loadout } from './loadout';
import { scoreRide } from './score';
import { FIXED_DT, init, run, step, type Input } from './sim';
import { brakeDistanceOnGrade, elevationAt, gradeAccel, gradeAt, gradeBrake } from './surface';

const bikeArb = fc.constantFrom(...BIKE_TYPES);
const inputArb: fc.Arbitrary<Input> = fc.record({
  lane: fc.constantFrom(-1, 0, 1) as fc.Arbitrary<-1 | 0 | 1>,
  throttle: fc.constantFrom('go', 'slow', 'none') as fc.Arbitrary<'go' | 'slow' | 'none'>,
  flash: fc.boolean(),
  sos: fc.boolean(),
});

/** An empty road: no traffic, stations or ambushes, so only the rule under test acts. */
const clear = (over: Partial<Level> = {}): Level => ({
  ...DEFAULT_LEVEL,
  zones: [], signals: [], checkpoints: [], stations: [], ambushes: [],
  sections: [{ from: 0, to: 9000, surface: 'tarmac', curve: 0 }],
  spawnWeights: { ...DEFAULT_LEVEL.spawnWeights, pothole: 0, overloaded: 0, wrongway: 0, pedestrian: 0, helmet: 1, matatu: 0, bus: 0, truck: 0, tractor: 0, taxi: 0, police: 0, animal: 0 },
  length: 9000,
  ...over,
});
const loadout = (o: Partial<Loadout> = {}): Loadout => ({ ...DEFAULT_LOADOUT, ...o });

describe('energy model', () => {
  it('stays within 0..1, never rises when only consuming, and empties eventually', () => {
    fc.assert(fc.property(bikeArb, fc.double({ min: 0, max: 30, noNaN: true }), fc.double({ min: -9, max: 9, noNaN: true }), (bike, v, g) => {
      let e = initEnergy(bike);
      let last = e.fuel + e.charge;
      for (let i = 0; i < 1500; i++) {
        e = consume(e, bike, v, g, FIXED_DT);
        expect(e.fuel).toBeGreaterThanOrEqual(0);
        expect(e.charge).toBeGreaterThanOrEqual(0);
        expect(e.fuel + e.charge).toBeLessThanOrEqual(last + 1e-12);
        last = e.fuel + e.charge;
      }
      expect(gauge(e, bike)).toBeLessThan(1);
    }), { numRuns: 20 });
  });

  it('climbing costs more than descending, and faster costs more than slower', () => {
    for (const bike of BIKE_TYPES) {
      const a = consume(initEnergy(bike), bike, 20, 8, 1), b = consume(initEnergy(bike), bike, 20, -8, 1);
      expect(a.fuel + a.charge).toBeLessThan(b.fuel + b.charge);
      const f = consume(initEnergy(bike), bike, 30, 0, 1), sl = consume(initEnergy(bike), bike, 10, 0, 1);
      expect(f.fuel + f.charge).toBeLessThan(sl.fuel + sl.charge);
    }
  });

  it('electric and hybrid regain charge by braking and descending; petrol never does', () => {
    const half = { fuel: 0.5, charge: 0.5 };
    expect(regenerate(half, 'fuel', 20, -8, true, 1)).toEqual(half);
    for (const bike of ['electric', 'hybrid'] as BikeType[]) {
      expect(regenerate(half, bike, 20, 0, true, 1).charge).toBeGreaterThan(0.5);
      expect(regenerate(half, bike, 20, -8, false, 1).charge).toBeGreaterThan(0.5);
      expect(regenerate({ fuel: 0.5, charge: 1 }, bike, 20, -8, true, 1).charge).toBeLessThanOrEqual(1);
    }
  });

  it('a hybrid uses its battery before its petrol; refilling respects the bike', () => {
    let e = initEnergy('hybrid');
    e = consume(e, 'hybrid', 20, 0, 1);
    expect(e.fuel).toBe(1);
    expect(e.charge).toBeLessThan(1);
    expect(refill({ fuel: 0, charge: 0 }, 'electric', 'fuel', 5)).toEqual({ fuel: 0, charge: 0 });
    expect(refill({ fuel: 0, charge: 0 }, 'fuel', 'charge', 5)).toEqual({ fuel: 0, charge: 0 });
    expect(refill({ fuel: 0, charge: 0 }, 'hybrid', 'both', 3).fuel).toBeGreaterThan(0.9);
  });

  it('running low: petrol coughs then stalls, electric limps then cuts out, hybrid is gentlest', () => {
    const lowFuel = { fuel: 0.05, charge: 0 };
    const coughed = Array.from({ length: 60 }, (_, i) => limit(lowFuel, 'fuel', i / 20).coughing);
    expect(coughed.some(Boolean)).toBe(true);
    expect(coughed.some((c) => !c)).toBe(true);
    expect(limit({ fuel: 0, charge: 0 }, 'fuel', 1).cap).toBe(PUSH_SPEED);
    expect(limit({ fuel: 0, charge: 0.1 }, 'electric', 1)).toMatchObject({ coughing: false, low: true });
    expect(limit({ fuel: 0, charge: 0.1 }, 'electric', 1).cap).toBeLessThan(30);
    expect(limit({ fuel: 0, charge: 0 }, 'electric', 1)).toMatchObject({ empty: true, cap: PUSH_SPEED });
    const hybridCough = Array.from({ length: 600 }, (_, i) => limit({ fuel: 0.05, charge: 0 }, 'hybrid', i / 200).coughing).filter(Boolean).length;
    const fuelCough = Array.from({ length: 600 }, (_, i) => limit(lowFuel, 'fuel', i / 200).coughing).filter(Boolean).length;
    expect(hybridCough).toBeLessThan(fuelCough);
    expect(limit({ fuel: 1, charge: 0.05 }, 'hybrid', 1).cap).toBe(30);
  });

  it('a bike with an empty tank cannot exceed push speed', () => {
    for (const bike of BIKE_TYPES) {
      let s = init(1, clear(), loadout({ bike }));
      s = { ...s, fuel: 0, charge: 0, speed: 25 };
      for (let i = 0; i < 600; i++) s = step(s, { lane: 0, throttle: 'go' }, FIXED_DT, clear()).state;
      expect(s.speed).toBeLessThanOrEqual(PUSH_SPEED + 1e-6);
    }
  });

  it('keeps energy in bounds and only refuels inside a station, for any input', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 ** 31 }), bikeArb, fc.constantFrom(...LEVELS), fc.array(inputArb, { minLength: 1, maxLength: 900 }), (seed, bike, level, log) => {
      let s = init(seed, level, loadout({ bike }));
      for (const input of log) {
        const before = s;
        s = step(s, input, FIXED_DT, level).state;
        for (const v of [s.fuel, s.charge]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
        const inStation = level.stations.some((st) => s.z >= st.at && s.z <= st.at + st.length);
        if (bike === 'fuel' && !inStation && !(before.reserveLeft !== s.reserveLeft)) expect(s.fuel).toBeLessThanOrEqual(before.fuel + 1e-12);
        expect(s.sos).toBeGreaterThanOrEqual(0);
        expect(s.lives).toBeGreaterThanOrEqual(0);
        expect(s.lives).toBeLessThanOrEqual(9);
      }
    }), { numRuns: 25 });
  });

  it('refuels only after stopping at a station for the full swap time', () => {
    const lv = clear({ stations: [{ at: 100, length: 60, kind: 'both' }] });
    let s = { ...init(1, lv, loadout({ bike: 'fuel' })), fuel: 0.2, z: 105, speed: 8 };
    const ev: string[] = [];
    for (let i = 0; i < Math.round(9 / FIXED_DT); i++) { const r = step(s, { lane: 0, throttle: 'stop' }, FIXED_DT, lv); s = r.state; ev.push(...r.events.map((e) => e.type)); }
    expect(ev).toContain('swap_start');
    expect(ev).not.toContain('refuel_done');
    for (let i = 0; i < Math.round(3 / FIXED_DT); i++) { const r = step(s, { lane: 0, throttle: 'stop' }, FIXED_DT, lv); s = r.state; ev.push(...r.events.map((e) => e.type)); }
    expect(ev).toContain('refuel_done');
    expect(s.fuel).toBeGreaterThan(0.95);
    // crawling through without stopping does not count
    let c = { ...init(1, lv, loadout({ bike: 'electric' })), charge: 0.2, z: 95, speed: 8 };
    for (let i = 0; i < 400; i++) c = step(c, { lane: 0, throttle: 'slow' }, FIXED_DT, lv).state;
    expect(c.charge).toBeLessThan(0.25);
  });

  it('a reserve can saves a dry tank once', () => {
    const lv = clear();
    let s = { ...init(1, lv, loadout({ bike: 'fuel', reserve: true })), fuel: 0.0005 };
    const events: string[] = [];
    for (let i = 0; i < 300; i++) { const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, lv); s = r.state; events.push(...r.events.map((e) => e.type)); }
    expect(events).toContain('reserve');
    expect(s.fuel).toBeGreaterThan(0.1);
    expect(s.reserveLeft).toBe(false);
  });
});

describe('grade', () => {
  it('braking distance rises downhill; elevation integrates grades', () => {
    fc.assert(fc.property(fc.double({ min: 5, max: 30, noNaN: true }), fc.double({ min: 0.3, max: 1, noNaN: true }), fc.double({ min: -9, max: 9, noNaN: true }), fc.double({ min: 0.1, max: 9, noNaN: true }), (v, grip, g, dg) => {
      expect(brakeDistanceOnGrade(v, grip, g - dg)).toBeGreaterThanOrEqual(brakeDistanceOnGrade(v, grip, g) - 1e-9);
      expect(gradeAccel(g)).toBeGreaterThan(0);
      expect(gradeBrake(g)).toBeGreaterThan(0);
    }));
    for (const l of LEVELS) {
      let prev = 0;
      for (let z = 0; z <= l.length; z += 10) {
        const y = elevationAt(l, z);
        expect(Math.abs(y - prev)).toBeLessThanOrEqual(10 * 0.1 + 1e-9);
        prev = y;
      }
      expect(gradeAt(l, 0)).toBe(0);
    }
  });
});

describe('criminals and remedies', () => {
  const noTraffic = (extra: Partial<Level>) => clear({ length: 4000, ...extra });
  const hold = (s: ReturnType<typeof init>, lv: Level, secs: number, input: Input) => {
    const events: string[] = [];
    let st = s;
    for (let i = 0; i < secs * 60; i++) { const r = step(st, input, FIXED_DT, lv); st = r.state; events.push(...r.events.map((e) => e.type)); }
    return { st, events };
  };

  it('a snatcher pulls alongside and robs the rider unless stopped', () => {
    const lv = noTraffic({ ambushes: [{ at: 120, kind: 'snatcher' }] });
    const s = init(5, lv, loadout());
    const { st, events } = hold(s, lv, 22, { lane: 0, throttle: 'none' });
    expect(events).toContain('snatcher_near');
    expect(events).toContain('robbed');
    expect(st.stats.robbed).toBe(1);
    expect(st.sos).toBe(0);
  });

  it('flashing the headlight scares a close snatcher and counts as a remedy', () => {
    const lv = noTraffic({ ambushes: [{ at: 120, kind: 'snatcher' }] });
    let s = init(5, lv, loadout());
    const events: string[] = [];
    for (let i = 0; i < 60 * 22; i++) {
      const sn = s.hazards.find((h) => h.kind === 'snatcher' && !h.done);
      const input: Input = { lane: 0, throttle: 'none', flash: !!sn && Math.abs(sn.z - s.z) < 10 };
      const r = step(s, input, FIXED_DT, lv);
      s = r.state;
      events.push(...r.events.map((e) => e.type));
    }
    expect(events).toContain('remedy');
    expect(s.stats.robbed).toBe(0);
    expect(s.lives).toBe(9);
  });

  it('a reflective vest gives more time; SOS also drives the snatcher off', () => {
    const lv = noTraffic({ ambushes: [{ at: 120, kind: 'snatcher' }] });
    const firstRobbed = (l: Loadout) => {
      let s = init(5, lv, l);
      for (let i = 0; i < 60 * 30; i++) { const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, lv); s = r.state; if (r.events.some((e) => e.type === 'robbed')) return s.t; }
      return Infinity;
    };
    expect(firstRobbed(loadout({ vest: true }))).toBeGreaterThan(firstRobbed(loadout()));
    let s = init(5, lv, loadout());
    let used = false;
    for (let i = 0; i < 60 * 22; i++) {
      const sn = s.hazards.find((h) => h.kind === 'snatcher' && !h.done);
      const r = step(s, { lane: 0, throttle: 'none', sos: !used && !!sn && Math.abs(sn.z - s.z) < 8 }, FIXED_DT, lv);
      if (r.events.some((e) => e.type === 'sos')) used = true;
      s = r.state;
    }
    expect(used).toBe(true);
    expect(s.stats.robbed).toBe(0);
    expect(s.sos).toBe(1);
  });

  it('slowing near a roadblock arms a robbery; keeping speed or entering a safe zone defuses it', () => {
    const lv = noTraffic({ ambushes: [{ at: 200, kind: 'roadblock' }] });
    // slow crawl in lane 2 (the first oncoming lane, free) beside the block
    let s = { ...init(2, lv, loadout()), z: 180, lane: 2, x: 1.5, speed: 8 };
    const slow = hold(s, lv, 8, { lane: 0, throttle: 'slow' });
    expect(slow.events).toContain('ambush_warning');
    expect(slow.events).toContain('robbed');
    s = { ...init(2, lv, loadout()), z: 180, lane: 2, x: 1.5, speed: 22 };
    const fast = hold(s, lv, 4, { lane: 0, throttle: 'go' });
    expect(fast.events).not.toContain('robbed');
    const safe = noTraffic({ ambushes: [{ at: 200, kind: 'roadblock' }], stations: [{ at: 150, length: 100, kind: 'police' }] });
    const s2 = { ...init(2, safe, loadout()), z: 180, lane: 2, x: 1.5, speed: 8 };
    expect(hold(s2, safe, 8, { lane: 0, throttle: 'slow' }).events).not.toContain('robbed');
  });

  it('a good helmet absorbs one hit; there is always a free lane past a roadblock', () => {
    const lv = noTraffic({ ambushes: [{ at: 100, kind: 'roadblock' }] });
    const roadblocks = init(1, lv).hazards.filter((h) => h.kind === 'roadblock');
    expect(roadblocks.map((h) => h.x).sort((a, b) => a - b)).toEqual([-4.5, -1.5]); // both forward lanes; the oncoming side stays open
    const withHelmet = hold({ ...init(1, lv, loadout({ helmet: true })), z: 90, lane: 0, x: -4.5, speed: 20 }, lv, 3, { lane: 0, throttle: 'go' });
    expect(withHelmet.events).toContain('helmet_saved');
    expect(withHelmet.st.lives).toBe(9);
  });

  it('determinism holds with the new inputs', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 ** 31 }), bikeArb, fc.array(inputArb, { minLength: 1, maxLength: 700 }), (seed, bike, log) => {
      expect(run(seed, DEFAULT_LEVEL, log, FIXED_DT, loadout({ bike }))).toEqual(run(seed, DEFAULT_LEVEL, log, FIXED_DT, loadout({ bike })));
    }), { numRuns: 15 });
  });
});

describe('score', () => {
  it('rewards a clean win more than a loss', () => {
    const base = { lives: 5, distance: 1000, helmets: 1, remedies: 1, violations: 0, robbed: 0, refuels: 1 };
    expect(scoreRide({ ...base, won: true })).toBeGreaterThan(scoreRide({ ...base, won: false }));
    expect(scoreRide({ ...base, won: true, remedies: 2 })).toBeGreaterThan(scoreRide({ ...base, won: true }));
  });
  it('is never negative and grows with distance, lives, helmets and remedies', () => {
    fc.assert(fc.property(
      fc.record({ won: fc.boolean(), lives: fc.integer({ min: 0, max: 9 }), distance: fc.integer({ min: 0, max: 2000 }), helmets: fc.integer({ min: 0, max: 9 }), remedies: fc.integer({ min: 0, max: 9 }), violations: fc.integer({ min: 0, max: 20 }), robbed: fc.integer({ min: 0, max: 5 }), refuels: fc.integer({ min: 0, max: 5 }) }),
      fc.integer({ min: 1, max: 100 }),
      (r, d) => {
        expect(scoreRide(r)).toBeGreaterThanOrEqual(0);
        expect(scoreRide({ ...r, distance: r.distance + d })).toBeGreaterThanOrEqual(scoreRide(r));
        expect(scoreRide({ ...r, remedies: r.remedies + 1 })).toBeGreaterThanOrEqual(scoreRide(r));
        expect(scoreRide({ ...r, violations: r.violations + 1 })).toBeLessThanOrEqual(scoreRide(r));
      }));
  });
});
