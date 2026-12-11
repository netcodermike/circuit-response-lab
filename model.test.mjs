import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acResponse, characteristics, dcResponse } from './model.mjs';

const make = (topology, output, values = {}) => ({ topology, output, R: 2, L: 1, C: 1, volts: 5, ...values });
function near(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, 'Expected ' + expected + ', received ' + actual);
}

test('pure resistor has no reactive transient or AC phase shift', () => {
  const circuit = make('R', 'R');
  assert.deepEqual(acResponse(circuit, 100), { gain: 1, phase: 0, impedance: 2, current: 2.5, currentPhase: 0 });
  assert.deepEqual(dcResponse(circuit, 0), { R: 5, L: 0, C: 0, current: 2.5, output: 5 });
  const stats = characteristics(circuit);
  for (const key of ['resonance', 'cutoff', 'tau', 'quality', 'damping']) assert.equal(stats[key], null);
  assert.ok(stats.timeSpan > 0);
});

test('series RC upper and lower outputs agree with the analytic corner', () => {
  const c = make('RC', 'C', { R: 1000, C: 1e-6 });
  const stats = characteristics(c);
  near(stats.tau, .001);
  near(stats.cutoff, 1000 / (2 * Math.PI));
  const capacitor = acResponse(c, stats.cutoff);
  const resistor = acResponse({ ...c, output: 'R' }, stats.cutoff);
  near(capacitor.gain, Math.SQRT1_2);
  near(resistor.gain, Math.SQRT1_2);
  near(capacitor.phase, -Math.PI / 4);
  near(resistor.phase, Math.PI / 4);
  near(dcResponse(c, stats.tau).C, 5 * (1 - Math.exp(-1)));
  near(dcResponse(c, 0).current, .005);
});

test('series RL matches the OpenStax 2 V, 4 Ω, 4 H example', () => {
  const c = make('RL', 'L', { R: 4, L: 4, volts: 2 });
  const stats = characteristics(c);
  assert.equal(stats.tau, 1);
  const ac = acResponse(c, stats.cutoff);
  near(ac.gain, Math.SQRT1_2);
  near(ac.phase, Math.PI / 4);
  near(ac.currentPhase, -Math.PI / 4);
  near(dcResponse(c, 0).L, 2);
  near(dcResponse(c, 2).current, (1 - Math.exp(-2)) / 2);
  near(dcResponse(c, 2).output, 2 * Math.exp(-2));
});

test('RLC resonance cancels reactance, maximizes current, and can amplify a component voltage', () => {
  const c = make('RLC', 'C', { R: .25 });
  const stats = characteristics(c);
  near(stats.resonance, 1 / (2 * Math.PI));
  assert.equal(stats.damping, 'underdamped');
  near(stats.quality, 4);
  const center = acResponse(c, stats.resonance);
  near(center.impedance, c.R);
  near(center.current, 20);
  near(center.gain, stats.quality);
  near(center.phase, -Math.PI / 2);
  assert.ok(center.current > acResponse(c, 2 * stats.resonance).current);
  assert.ok(center.current > acResponse(c, stats.resonance / 2).current);
});

test('RLC underdamped, critical and overdamped step responses match closed forms', () => {
  const under = make('RLC', 'C', { R: 1 });
  const peakTime = Math.PI / Math.sqrt(.75);
  const peak = dcResponse(under, peakTime);
  near(peak.C, 5 * (1 + Math.exp(-peakTime / 2)));
  near(peak.current, 0);
  assert.ok(dcResponse(under, peakTime * 1.1).current < 0);

  const critical = make('RLC', 'C');
  assert.equal(characteristics(critical).damping, 'critical');
  near(dcResponse(critical, 1).C, 5 * (1 - 2 / Math.E));
  near(dcResponse(critical, 1).current, 5 / Math.E);
  near(dcResponse(critical, 1).L, 0);

  const over = make('RLC', 'C', { R: 5, C: 1 / 6 });
  assert.equal(characteristics(over).damping, 'overdamped');
  near(characteristics(over).tau, .5);
  near(dcResponse(over, 1).C, 5 * (1 - 3 * Math.exp(-2) + 2 * Math.exp(-3)));
  near(dcResponse(over, 1).current, 5 * (Math.exp(-2) - Math.exp(-3)));
});

test('the RLC step is continuous through critical damping and resolves early charge', () => {
  const c = make('RLC', 'C');
  const critical = dcResponse(c, 1);
  for (const R of [2 - 1e-9, 2 + 1e-9]) {
    const response = dcResponse({ ...c, R }, 1);
    near(response.C, critical.C, 1e-8);
    near(response.current, critical.current, 1e-8);
  }
  const time = 1e-12;
  near(dcResponse(c, time).C / (c.volts * time * time / 2), 1, 1e-11);
});

test('voltage drops satisfy DC and AC Kirchhoff laws over the full control range', () => {
  for (const topology of ['R', 'RC', 'RL', 'RLC']) {
    const keys = [...topology];
    for (const R of [1, 100_000]) for (const L of [.0001, 10]) for (const C of [1e-8, .01]) {
      const c = make(topology, 'R', { R, L, C, volts: 12 });
      const { timeSpan, tau } = characteristics(c);
      assert.ok(timeSpan > 0 && Number.isFinite(timeSpan));
      for (const time of [0, timeSpan / 1000, timeSpan, (tau ?? timeSpan) * 50]) {
        const response = dcResponse(c, time);
        assert.ok(Object.values(response).every(Number.isFinite));
        near(response.R + response.L + response.C, 12, 1e-10);
        near(response.R, response.current * R, 1e-10);
      }
      for (const frequency of [.1, 1000, 1e6]) {
        let real = 0, imaginary = 0;
        for (const output of keys) {
          const response = acResponse({ ...c, output }, frequency);
          assert.ok(Object.values(response).every(Number.isFinite));
          real += response.gain * Math.cos(response.phase);
          imaginary += response.gain * Math.sin(response.phase);
        }
        near(real, 1, 1e-9);
        near(imaginary, 0, 1e-9);
      }
    }
  }
});

test('invalid components, outputs, frequency, and time fail clearly', () => {
  const circuit = make('RC', 'C');
  assert.throws(() => acResponse({ ...circuit, L: 1, output: 'L' }, 100), RangeError);
  assert.throws(() => characteristics({ ...circuit, C: 0 }), RangeError);
  for (const frequency of [0, -1, Infinity, NaN]) {
    assert.throws(() => acResponse(circuit, frequency), RangeError);
  }
  for (const time of [-1, Infinity, NaN]) assert.throws(() => dcResponse(circuit, time), RangeError);
});

test('series RLC half-power points bracket resonance and give the analytic bandwidth', () => {
  for (const R of [1, 10, 100_000]) {
    const circuit = make('RLC', 'C', { R, L: .1, C: 1e-5 });
    const {resonance, halfPower: band}=characteristics(circuit);
    const peak=acResponse(circuit,resonance).current;
    assert.ok(band.lower < resonance && resonance < band.upper);
    near((band.upper-band.lower) / band.bandwidth, 1, 1e-12);
    near(band.bandwidth,R/(2*Math.PI*circuit.L),1e-9);
    near(acResponse(circuit,band.lower).current / peak,Math.SQRT1_2,1e-12);
    near(acResponse(circuit,band.upper).current / peak,Math.SQRT1_2,1e-12);
  }
  assert.equal(characteristics(make('RC','C')).halfPower,null);
});
