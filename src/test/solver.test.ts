import { describe, expect, it } from 'vitest';
import { solvePhysics } from '../lib/solver';

const solve = (text: string) => {
  const result = solvePhysics(text, 'brief');
  if (!result) throw new Error(`No solution for: ${text}`);
  return result;
};

describe('offline physics reasoning core', () => {
  it('solves final velocity from rest', () => {
    const result = solve('A car starts from rest and accelerates uniformly at 2 m/s² for 5 s. What is its final velocity?');
    expect(result.answer?.value).toBe(10);
    expect(result.answer?.unit).toBe('m/s');
    expect(result.steps.length).toBeGreaterThanOrEqual(3);
    expect(result.why).toContain('Acceleration');
  });

  it('solves braking acceleration with the correct sign', () => {
    const result = solve('A car travelling at 20 m/s brakes uniformly and stops in 5 s. Find its acceleration.');
    expect(result.answer?.value).toBe(-4);
    expect(result.answer?.display).toContain('deceleration 4');
  });

  it('solves free-fall time', () => {
    const result = solve('A ball is dropped from rest from a height of 20 m. How long does it take to reach the ground? Use g = 9.8 m/s².');
    expect(result.answer?.value).toBeCloseTo(2.0203, 3);
    expect(result.answer?.unit).toBe('s');
  });

  it('solves horizontal projectile range', () => {
    const result = solve('A ball is thrown horizontally at 10 m/s from a height of 5 m. How far does it travel horizontally before hitting the ground? Use g = 9.8 m/s².');
    expect(result.answer?.value).toBeCloseTo(10.1015, 3);
    expect(result.answer?.unit).toBe('m');
  });

  it('includes friction in net force', () => {
    const result = solve('A 5 kg block on a rough horizontal surface is pushed by a horizontal force of 20 N. The coefficient of kinetic friction is 0.2. Find its acceleration. Use g = 9.8 m/s².');
    expect(result.answer?.value).toBeCloseTo(2.04, 3);
    expect(result.steps.some((step) => step.formula?.includes('μmg'))).toBe(true);
  });

  it('solves kinetic energy', () => {
    const result = solve('What is the kinetic energy of a 2 kg ball moving at 3 m/s?');
    expect(result.answer?.value).toBe(9);
    expect(result.answer?.unit).toBe('J');
  });

  it('conserves momentum but not kinetic energy in a sticking collision', () => {
    const result = solve('A 2 kg cart moving at 3 m/s collides and sticks to a stationary 1 kg cart. What is their common final velocity?');
    expect(result.answer?.value).toBe(2);
    expect(result.why).toContain('kinetic energy');
  });

  it('solves series resistance and current', () => {
    const result = solve('Two resistors of 4 Ω and 6 Ω are connected in series to a 12 V battery. Find the current in the circuit.');
    expect(result.answer?.value).toBe(1.2);
    expect(result.answer?.unit).toBe('A');
  });

  it('solves current and resistance from power', () => {
    const result = solve('A 60 W bulb operates at 120 V. Find the current and resistance.');
    expect(result.answer?.value).toBe(0.5);
    expect(result.answer?.display).toContain('240');
  });

  it('solves wave speed', () => {
    const result = solve('A wave has a frequency of 5 Hz and a wavelength of 2 m. What is the speed of the wave?');
    expect(result.answer?.value).toBe(10);
  });

  it('solves pendulum period', () => {
    const result = solve('A simple pendulum has length 1 m. Find its period for small oscillations. Use g = 9.8 m/s².');
    expect(result.answer?.value).toBeCloseTo(2.00709, 3);
  });

  it('never exposes the answer or worked steps in hint mode', () => {
    const result = solvePhysics('A car starts from rest and accelerates uniformly at 2 m/s² for 5 s. What is its final velocity?', 'hint');
    expect(result).not.toBeNull();
    expect(result?.answer).toBeNull();
    expect(result?.steps).toHaveLength(0);
    expect(result?.why).toBe('');
    expect(result?.hints.length).toBeGreaterThanOrEqual(3);
    expect(result?.hints.join(' ')).not.toContain('10 m/s');
  });

  it('handles worksheet headers, trailing instructions, and common OCR superscript errors', () => {
    const result = solve('PHYSICS - CONSTANT ACCELERATION\n1. A car starts from rest and accelerates uniformly at 2 m/s? for 5 s.\nWhat is its final velocity?\nShow your reasoning and include the unit.');
    expect(result.answer?.value).toBe(10);
  });

  it('returns null rather than inventing an answer for unsupported questions', () => {
    expect(solvePhysics('Explain why the sky appears blue using Rayleigh scattering.', 'brief')).toBeNull();
  });
});
