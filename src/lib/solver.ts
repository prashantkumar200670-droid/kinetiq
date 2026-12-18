import type { GivenValue, Solution, SolutionStep, SolveMode } from '../types';

const N = String.raw`[-+]?(?:\d+(?:\.\d+)?|\.\d+)`;
const G = 9.81;
const GRAVITATIONAL_CONSTANT = 6.6743e-11;

type UnitKind = 'mass' | 'force' | 'velocity' | 'acceleration' | 'time' | 'distance' | 'voltage' | 'current' | 'resistance' | 'power' | 'frequency' | 'area' | 'volume' | 'energy' | 'angle';
interface UnitValue { value: number; unit: string; index: number; raw: string }
interface ProblemDraft {
  title: string;
  topic: string;
  given: GivenValue[];
  answer: { display: string; value: number; unit: string };
  steps: SolutionStep[];
  why: string;
  check: string;
  caution?: string;
  hints: string[];
}

export const OFFLINE_TOPICS = [
  'Motion & free fall',
  'Forces & friction',
  'Work & energy',
  'Momentum & collisions',
  'Circuits & power',
  'Waves & pendulums',
  'Pressure, density & circular motion'
];

export function canonicalizePhysicsText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[−–—]/g, '-')
    .replace(/[²]/g, '2')
    .replace(/[³]/g, '3')
    .replace(/[Ωω]/g, 'ohm')
    .replace(/μ/g, 'mu')
    .replace(/°/g, ' deg ')
    .replace(/(\d+(?:\.\d+)?\s*m\/s)\?(?=\s+(?:for|at|and|then|if|while|after|before)\b)/g, (_match, value: string) => `${value}2`)
    .replace(/\^/g, '')
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/kilometres? per hour|kilometers? per hour/g, 'km/h')
    .replace(/metres? per second squared|meters? per second squared/g, 'm/s2')
    .replace(/metres? per second|meters? per second/g, 'm/s')
    .replace(/kilograms?|kgs\b/g, 'kg')
    .replace(/newtons?/g, 'n')
    .replace(/seconds?|secs?/g, 's')
    .replace(/minutes?|mins?/g, 'min')
    .replace(/hours?|hrs?/g, 'h')
    .replace(/metres?|meters?/g, 'm')
    .replace(/centimetres?|centimeters?/g, 'cm')
    .replace(/kilometres?|kilometers?/g, 'km')
    .replace(/volts?/g, 'v')
    .replace(/amperes?|amps?/g, 'a')
    .replace(/watts?/g, 'w')
    .replace(/joules?/g, 'j')
    .replace(/hertz/g, 'hz')
    .replace(/m\s*s\s*-\s*2\b/g, 'm/s2')
    .replace(/ms\s*-\s*2\b/g, 'm/s2')
    .replace(/m\s*\/\s*s\s*2\b/g, 'm/s2')
    .replace(/m\s*\/\s*s\b/g, 'm/s')
    .replace(/km\s*\/\s*h\b/g, 'km/h')
    .replace(/\s+/g, ' ')
    .trim();
}

function unitPattern(kind: UnitKind): string {
  const patterns: Record<UnitKind, string> = {
    mass: String.raw`(kg)\b`,
    force: String.raw`(n)\b`,
    velocity: String.raw`(m/s|km/h)\b`,
    acceleration: String.raw`(m/s2)\b`,
    time: String.raw`(s|min|h)\b`,
    distance: String.raw`(cm|km|m)\b(?!\s*\/)`,
    voltage: String.raw`(kv|v)\b`,
    current: String.raw`(ka|ma|a)\b`,
    resistance: String.raw`(kohm|ohm)\b`,
    power: String.raw`(kw|w)\b`,
    frequency: String.raw`(khz|hz)\b`,
    area: String.raw`(cm2|km2|m2)\b`,
    volume: String.raw`(cm3|km3|m3|l|ml)\b`,
    energy: String.raw`(kj|j)\b`,
    angle: String.raw`(deg|rad)\b`
  };
  return patterns[kind];
}

function convertUnit(value: number, unit: string, kind: UnitKind): number {
  if (kind === 'velocity' && unit === 'km/h') return value / 3.6;
  if (kind === 'time') return unit === 'min' ? value * 60 : unit === 'h' ? value * 3600 : value;
  if (kind === 'distance') return unit === 'cm' ? value / 100 : unit === 'km' ? value * 1000 : value;
  if (kind === 'voltage' && unit === 'kv') return value * 1000;
  if (kind === 'current') return unit === 'ka' ? value * 1000 : unit === 'ma' ? value / 1000 : value;
  if (kind === 'resistance' && unit === 'kohm') return value * 1000;
  if (kind === 'power' && unit === 'kw') return value * 1000;
  if (kind === 'frequency' && unit === 'khz') return value * 1000;
  if (kind === 'area') return unit === 'cm2' ? value / 10_000 : unit === 'km2' ? value * 1_000_000 : value;
  if (kind === 'volume') return unit === 'cm3' ? value / 1_000_000 : unit === 'km3' ? value * 1e9 : unit === 'ml' ? value / 1_000_000 : unit === 'l' ? value / 1000 : value;
  if (kind === 'energy' && unit === 'kj') return value * 1000;
  if (kind === 'angle' && unit === 'rad') return value * 180 / Math.PI;
  return value;
}

function values(text: string, kind: UnitKind): UnitValue[] {
  const regex = new RegExp(`(${N})\\s*${unitPattern(kind)}`, 'g');
  return [...text.matchAll(regex)].map((match) => ({
    value: convertUnit(Number(match[1]), match[2], kind),
    unit: match[2],
    index: match.index ?? 0,
    raw: match[0]
  }));
}

function fmt(value: number, precision = 3): string {
  if (!Number.isFinite(value)) return 'undefined';
  if (Object.is(value, -0)) value = 0;
  const abs = Math.abs(value);
  if (abs !== 0 && (abs >= 100_000 || abs < 0.001)) {
    return value.toExponential(Math.max(0, precision - 1)).replace('e+', ' × 10^').replace('e-', ' × 10^-');
  }
  return String(Number(value.toPrecision(precision)));
}

function askPart(text: string): string {
  const matches = [...text.matchAll(/\b(what|find|calculate|determine|how)\b/g)];
  const last = matches.at(-1);
  return last?.index === undefined ? text : text.slice(last.index);
}

function wants(ask: string, ...phrases: string[]): boolean {
  return phrases.some((phrase) => ask.includes(phrase));
}

function gravity(text: string, accelerations: UnitValue[]): number {
  const explicit = text.match(new RegExp(`\\bg\\s*(?:=|:|is)?\\s*(${N})\\s*m/s2`));
  if (explicit) return Number(explicit[1]);
  const dueToGravity = accelerations.find((item) => text.slice(Math.max(0, item.index - 45), item.index).includes('gravity'));
  return dueToGravity?.value ?? accelerations.at(-1)?.value ?? G;
}

function frictionCoefficient(text: string): number | null {
  const patterns = [
    new RegExp(`coefficient\\s+of\\s+(?:kinetic\\s+|static\\s+)?friction[^0-9-]{0,24}(${N})`),
    new RegExp(`\\bmu\\s*(?:=|:|is)?\\s*(${N})`),
    new RegExp(`friction\\s+coefficient[^0-9-]{0,24}(${N})`)
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return Number(match[1]);
  }
  return null;
}

function given(symbol: string, label: string, value: string): GivenValue {
  return { symbol, label, value };
}

function solveFreeFall(text: string, ask: string): ProblemDraft | null {
  if (!/(dropped|drop|falls freely|free fall|released from rest)/.test(text) || !/(height|ground|fall)/.test(text)) return null;
  const heights = values(text, 'distance');
  const accelerations = values(text, 'acceleration');
  const times = values(text, 'time');
  const h = heights[0]?.value;
  if (h === undefined || h <= 0) return null;
  const g = gravity(text, accelerations);
  if (g <= 0) return null;
  const commonGiven = [given('h', 'height', `${fmt(h)} m`), given('u', 'initial velocity', '0 m/s'), given('g', 'gravitational acceleration', `${fmt(g)} m/s²`)];
  const hints = [
    'Take downward as positive. The ball starts from rest, so its initial velocity is zero and its acceleration is g.',
    'For the time, use the displacement relationship h = ut + ½gt². Since u = 0, this becomes h = ½gt².',
    'Rearrange to t = √(2h/g), substitute the height and g, then take the positive square root. Keep the unit in seconds.'
  ];
  if (wants(ask, 'how long', 'time', 'when does')) {
    const t = Math.sqrt(2 * h / g);
    return {
      title: 'Time for a free-falling object', topic: 'Kinematics · Free fall', given: commonGiven,
      answer: { display: `${fmt(t)} s`, value: t, unit: 's' },
      steps: [
        { title: 'Choose a sign convention', detail: 'Take downward as positive. The object is released from rest, so u = 0 and a = g.', formula: 'u = 0,  a = g' },
        { title: 'Relate height and time', detail: 'Use the constant-acceleration displacement equation. The initial-velocity term disappears because u = 0.', formula: 'h = ut + ½gt²  →  h = ½gt²' },
        { title: 'Rearrange and substitute', detail: 'Solve for time and use the positive root because elapsed time cannot be negative.', formula: 't = √(2h/g)', result: `t = √(2 × ${fmt(h)} / ${fmt(g)}) = ${fmt(t)} s` }
      ],
      why: 'Near Earth’s surface, gravity gives every freely falling object the same downward acceleration when air resistance is negligible. Mass does not appear in the equation, so a heavy and a light object dropped together take the same time.',
      check: `The result has units of seconds. As a check, the fall distance after this time is ½g t² = ${fmt(0.5 * g * t * t)} m, which matches the given height.`,
      caution: 'Do not use v = u + at unless you already know the final velocity or want to find it separately.',
      hints: wants(ask, 'final velocity', 'final speed', 'how fast') ? [
        'Take downward as positive. The object starts from rest and accelerates at g through the given height.',
        'Use the velocity–displacement relationship v² = u² + 2as, with u = 0, a = g, and s = h.',
        'Substitute v² = 2gh and take the positive square root. The final unit should be m/s.'
      ] : hints
    };
  }
  if (wants(ask, 'final velocity', 'final speed', 'how fast', 'velocity just before', 'speed just before')) {
    const v = Math.sqrt(2 * g * h);
    return {
      title: 'Impact speed in free fall', topic: 'Kinematics · Free fall', given: commonGiven,
      answer: { display: `${fmt(v)} m/s downward`, value: v, unit: 'm/s' },
      steps: [
        { title: 'Identify the motion', detail: 'The object starts from rest and undergoes constant downward acceleration g.', formula: 'u = 0,  a = g,  s = h' },
        { title: 'Choose a time-independent equation', detail: 'The velocity–displacement relation connects final speed directly to height.', formula: 'v² = u² + 2as' },
        { title: 'Substitute and take the positive root', detail: 'Speed is the magnitude of velocity, so use the positive square root.', formula: 'v = √(2gh)', result: `v = √(2 × ${fmt(g)} × ${fmt(h)}) = ${fmt(v)} m/s` }
      ],
      why: 'Gravity continuously transfers gravitational potential energy into kinetic energy. With negligible air resistance, the gain in kinetic energy per unit mass is gh, which leads directly to v² = 2gh.',
      check: `Using v = gt with t = √(2h/g) gives the same speed. The unit √(m/s² × m) simplifies to m/s.`,
      hints: [
        'Take downward as positive. The object starts from rest and accelerates at g through the given height.',
        'Use the velocity–displacement relationship v² = u² + 2as, with u = 0, a = g, and s = h.',
        'Substitute v² = 2gh and take the positive square root. The final unit should be m/s.'
      ]
    };
  }
  if (times[0] && wants(ask, 'height', 'how high', 'distance')) {
    const t = times[0].value;
    const fallen = 0.5 * g * t * t;
    return {
      title: 'Distance fallen under gravity', topic: 'Kinematics · Free fall',
      given: [given('t', 'fall time', `${fmt(t)} s`), given('u', 'initial velocity', '0 m/s'), given('g', 'gravitational acceleration', `${fmt(g)} m/s²`)],
      answer: { display: `${fmt(fallen)} m`, value: fallen, unit: 'm' },
      steps: [
        { title: 'Start from rest', detail: 'For an object released from rest, the initial velocity is zero.', formula: 'u = 0' },
        { title: 'Use constant-acceleration displacement', detail: 'Substitute the known time and gravitational acceleration.', formula: 'h = ut + ½gt² = ½gt²', result: `h = ½ × ${fmt(g)} × (${fmt(t)})² = ${fmt(fallen)} m` }
      ],
      why: 'The object’s velocity increases steadily, so it covers more distance in each successive equal time interval. The ½ factor accounts for that steadily increasing speed.',
      check: 'Doubling the fall time should quadruple the distance because distance is proportional to t².',
      hints
    };
  }
  return null;
}

function solveProjectile(text: string, ask: string): ProblemDraft | null {
  if (!/horizontally|horizontal projectile/.test(text)) return null;
  const heights = values(text, 'distance');
  const speeds = values(text, 'velocity');
  const accelerations = values(text, 'acceleration');
  const h = heights[0]?.value;
  const u = speeds[0]?.value;
  if (h === undefined || u === undefined || h <= 0) return null;
  const g = gravity(text, accelerations);
  const t = Math.sqrt(2 * h / g);
  const range = u * t;
  const isTime = wants(ask, 'how long', 'time');
  const answerValue = isTime ? t : range;
  const unit = isTime ? 's' : 'm';
  return {
    title: isTime ? 'Flight time of a horizontal projectile' : 'Range of a horizontal projectile',
    topic: 'Kinematics · Projectile motion',
    given: [given('h', 'launch height', `${fmt(h)} m`), given('uₓ', 'horizontal velocity', `${fmt(u)} m/s`), given('g', 'gravitational acceleration', `${fmt(g)} m/s²`)],
    answer: { display: `${fmt(answerValue)} ${unit}`, value: answerValue, unit },
    steps: [
      { title: 'Separate the two directions', detail: 'Horizontal velocity stays constant when air resistance is neglected. Vertically, the object starts with zero vertical velocity and accelerates downward at g.', formula: 'x: aₓ = 0   ·   y: u_y = 0, a_y = g' },
      { title: 'Find the flight time from vertical motion', detail: 'The height determines how long the object is in the air.', formula: 'h = ½gt²  →  t = √(2h/g)', result: `t = ${fmt(t)} s` },
      ...(isTime ? [] : [{ title: 'Use horizontal motion for range', detail: 'Multiply the constant horizontal speed by the flight time.', formula: 'R = uₓt', result: `R = ${fmt(u)} × ${fmt(t)} = ${fmt(range)} m` }] as SolutionStep[]),
      ...(isTime ? [{ title: 'State the positive root', detail: 'Elapsed time is positive; the horizontal speed does not change the flight time.', formula: `t = ${fmt(t)} s`, result: `t = ${fmt(t)} s` }] as SolutionStep[] : [])
    ],
    why: 'Horizontal and vertical motion are independent because the only acceleration is downward. Gravity changes vertical velocity, not horizontal velocity, so both projectiles launched horizontally from the same height land together regardless of horizontal speed.',
    check: isTime ? 'A larger horizontal speed changes the range, not this time. The unit of √(m ÷ m/s²) is seconds.' : `The horizontal distance is speed × time, so its unit is m/s × s = m. At twice the horizontal speed, the range would double.`,
    caution: 'Do not apply gravitational acceleration to the horizontal direction.',
    hints: [
      'Split the motion into horizontal and vertical parts. Horizontally, acceleration is zero; vertically, initial velocity is zero and acceleration is g.',
      isTime ? 'Use only the vertical equation h = ½gt². Rearrange it for t before substituting.' : 'First use h = ½gt² to find the flight time. Then use R = uₓt for the horizontal distance.',
      isTime ? 'Take the positive square root of 2h/g. The horizontal speed is extra information for this particular question.' : 'Keep the time unrounded until the final multiplication, and check that your range has units of metres.'
    ]
  };
}

function solveKinematics(text: string, ask: string): ProblemDraft | null {
  if (!/(accelerat|decelerat|brak|slows? down|uniform motion)/.test(text)) return null;
  const speeds = values(text, 'velocity');
  const times = values(text, 'time');
  const accelerations = values(text, 'acceleration');
  const fromRest = /from rest|starts? from rest|initially at rest|starts? at rest/.test(text);
  const stops = /comes? to (?:a )?rest|stops?|final (?:velocity|speed)(?: is| =) 0/.test(text);
  const t = times[0]?.value;
  let u: number | undefined = fromRest ? 0 : undefined;
  let v: number | undefined = stops ? 0 : undefined;
  if (speeds.length >= 2) {
    u ??= speeds[0].value;
    v ??= speeds[1].value;
  } else if (speeds.length === 1) {
    if (u === undefined && v === undefined) u = speeds[0].value;
    else if (u === 0 && v === undefined) v = speeds[0].value;
    else if (v === 0 && u === undefined) u = speeds[0].value;
    else if (u !== undefined && v === undefined && wants(ask, 'final')) u = speeds[0].value;
  }
  let a = accelerations[0]?.value;
  if (a !== undefined && /deceleration|decelerates|retardation/.test(text) && !/acceleration of -/.test(text)) a = -Math.abs(a);

  if (wants(ask, 'final velocity', 'final speed', 'how fast') && a !== undefined && t !== undefined && u !== undefined) {
    const finalV = u + a * t;
    return {
      title: 'Final velocity under constant acceleration', topic: 'Kinematics · Motion',
      given: [given('u', 'initial velocity', `${fmt(u)} m/s`), given('a', 'acceleration', `${fmt(a)} m/s²`), given('t', 'time', `${fmt(t)} s`)],
      answer: { display: `${fmt(finalV)} m/s`, value: finalV, unit: 'm/s' },
      steps: [
        { title: 'List the known quantities', detail: 'Use one direction as positive and keep the sign of acceleration consistent with it.', formula: `u = ${fmt(u)} m/s,  a = ${fmt(a)} m/s²,  t = ${fmt(t)} s` },
        { title: 'Choose the velocity–time relationship', detail: 'Constant acceleration means velocity changes by a × t during the interval.', formula: 'v = u + at' },
        { title: 'Substitute with units', detail: 'Multiply acceleration by time first, then add the initial velocity.', formula: `v = ${fmt(u)} + (${fmt(a)})(${fmt(t)})`, result: `v = ${fmt(finalV)} m/s` }
      ],
      why: 'Acceleration is the rate of change of velocity. A constant acceleration adds the same velocity change in every equal time interval, so the total change is acceleration multiplied by elapsed time.',
      check: `The term at has units (m/s²)(s) = m/s, matching velocity. ${a < 0 ? 'The negative acceleration reduces the initial velocity.' : 'The positive acceleration increases the initial velocity.'}`,
      caution: 'This equation requires constant acceleration and a consistent sign convention.',
      hints: [
        'Write down initial velocity u, acceleration a, and time t. Choose a positive direction before using any signs.',
        'Because acceleration is constant, use v = u + at. This relates velocity directly to elapsed time.',
        `Substitute u = ${fmt(u)} m/s, a = ${fmt(a)} m/s², and t = ${fmt(t)} s. Multiply a by t before adding u; do not round midway.`
      ]
    };
  }

  if (wants(ask, 'acceleration', 'deceleration', 'retardation') && u !== undefined && v !== undefined && t !== undefined && t !== 0) {
    const acceleration = (v - u) / t;
    const deceleration = acceleration < 0;
    return {
      title: deceleration ? 'Deceleration from a velocity change' : 'Acceleration from a velocity change', topic: 'Kinematics · Motion',
      given: [given('u', 'initial velocity', `${fmt(u)} m/s`), given('v', 'final velocity', `${fmt(v)} m/s`), given('t', 'time', `${fmt(t)} s`)],
      answer: { display: `${fmt(acceleration)} m/s²${deceleration ? ` (deceleration ${fmt(Math.abs(acceleration))} m/s²)` : ''}`, value: acceleration, unit: 'm/s²' },
      steps: [
        { title: 'Assign signs to the velocities', detail: 'Keep the initial direction as positive. A final velocity of zero means the object has stopped.', formula: `u = ${fmt(u)} m/s,  v = ${fmt(v)} m/s` },
        { title: 'Use the definition of acceleration', detail: 'Acceleration is change in velocity divided by the time taken for that change.', formula: 'a = (v − u) / t' },
        { title: 'Substitute and interpret the sign', detail: deceleration ? 'The negative sign means acceleration points opposite to the initial motion; its magnitude is the deceleration.' : 'The positive sign means velocity increases in the chosen positive direction.', formula: `a = (${fmt(v)} − ${fmt(u)}) / ${fmt(t)}`, result: `a = ${fmt(acceleration)} m/s²` }
      ],
      why: 'The object’s velocity changes because a net force acts on it. When the acceleration opposes the velocity, the object slows down; when both point the same way, it speeds up.',
      check: 'The units are (m/s) ÷ s = m/s². A stopping object must have acceleration opposite to its initial velocity.',
      hints: [
        'Identify the initial and final velocities. If the object stops, its final velocity is zero; keep the initial direction positive.',
        'Use the definition a = (v − u)/t. The numerator is final velocity minus initial velocity, not the other way around.',
        `Substitute u = ${fmt(u)} m/s, v = ${fmt(v)} m/s, and t = ${fmt(t)} s. Interpret a negative result as acceleration opposite to the motion.`
      ]
    };
  }

  if (wants(ask, 'how long', 'time taken', 'time') && u !== undefined && v !== undefined && a !== undefined && a !== 0) {
    const time = (v - u) / a;
    if (time <= 0) return null;
    return {
      title: 'Time for a velocity change', topic: 'Kinematics · Motion',
      given: [given('u', 'initial velocity', `${fmt(u)} m/s`), given('v', 'final velocity', `${fmt(v)} m/s`), given('a', 'acceleration', `${fmt(a)} m/s²`)],
      answer: { display: `${fmt(time)} s`, value: time, unit: 's' },
      steps: [
        { title: 'Find the required velocity change', detail: 'Subtract initial velocity from final velocity using a consistent sign convention.', formula: `Δv = v − u = ${fmt(v - u)} m/s` },
        { title: 'Rearrange the acceleration equation', detail: 'Acceleration is velocity change per unit time.', formula: 'a = (v − u)/t  →  t = (v − u)/a' },
        { title: 'Substitute', detail: 'The signs of velocity change and acceleration must agree for a positive elapsed time.', formula: `t = (${fmt(v)} − ${fmt(u)}) / ${fmt(a)}`, result: `t = ${fmt(time)} s` }
      ],
      why: 'For constant acceleration, velocity changes linearly with time. The time needed is therefore the total velocity change divided by the rate at which velocity changes.',
      check: 'The units are (m/s) ÷ (m/s²) = s.',
      hints: ['Find the change in velocity, Δv = v − u, using consistent signs.', 'Rearrange a = Δv/t to make time the subject.', 'Divide the velocity change by acceleration and check that the result is positive and measured in seconds.']
    };
  }

  if (wants(ask, 'distance', 'how far', 'displacement') && u !== undefined && t !== undefined) {
    let displacement: number;
    let formula: string;
    if (a !== undefined) {
      displacement = u * t + 0.5 * a * t * t;
      formula = 's = ut + ½at²';
    } else if (v !== undefined) {
      displacement = (u + v) / 2 * t;
      formula = 's = ½(u + v)t';
    } else return null;
    return {
      title: 'Displacement under constant acceleration', topic: 'Kinematics · Motion', given: [given('u', 'initial velocity', `${fmt(u)} m/s`), given('t', 'time', `${fmt(t)} s`), ...(a !== undefined ? [given('a', 'acceleration', `${fmt(a)} m/s²`)] : [])],
      answer: { display: `${fmt(displacement)} m`, value: displacement, unit: 'm' },
      steps: [
        { title: 'Choose the displacement equation', detail: 'For constant acceleration, displacement depends on initial velocity, time, and acceleration.', formula },
        { title: 'Substitute the known values', detail: 'Square the time before multiplying by ½a, and preserve the signs.', formula: a !== undefined ? `s = (${fmt(u)})(${fmt(t)}) + ½(${fmt(a)})(${fmt(t)})²` : `s = ½(${fmt(u)} + ${fmt(v ?? u)})(${fmt(t)})`, result: `s = ${fmt(displacement)} m` }
      ],
      why: 'When velocity changes steadily, the distance travelled depends on average velocity. The ut term is the distance from the initial motion and ½at² is the additional distance caused by acceleration.',
      check: 'Each term must have units of metres. A negative displacement means the object ends behind its starting point in the chosen coordinate system.',
      hints: ['List u, t, and either a or v. Keep one direction positive.', 'For constant acceleration use s = ut + ½at²; if final velocity is known, s = ½(u + v)t also works.', 'Substitute carefully, squaring t before multiplying by ½a. Check that every term has units of metres.']
    };
  }
  return null;
}

function solveForce(text: string, ask: string): ProblemDraft | null {
  if (!/(force|pushed|pulls?|applied)/.test(text)) return null;
  const masses = values(text, 'mass');
  const forces = values(text, 'force');
  const accelerations = values(text, 'acceleration');
  const m = masses[0]?.value;
  const f = forces[0]?.value;
  if (m === undefined || m <= 0) return null;
  const mu = frictionCoefficient(text);
  const hasFriction = mu !== null && /friction|rough/.test(text);
  const g = gravity(text, accelerations);

  if (wants(ask, 'frictional force', 'force of friction', 'friction force') && hasFriction && mu !== null) {
    const friction = mu * m * g;
    return {
      title: 'Force of kinetic friction', topic: 'Forces · Friction',
      given: [given('m', 'mass', `${fmt(m)} kg`), given('μ', 'coefficient of friction', fmt(mu)), given('g', 'gravitational acceleration', `${fmt(g)} m/s²`)],
      answer: { display: `${fmt(friction)} N`, value: friction, unit: 'N' },
      steps: [
        { title: 'Find the normal force', detail: 'On a horizontal surface with no vertical acceleration, the normal force balances weight.', formula: `N = mg = ${fmt(m)} × ${fmt(g)} = ${fmt(m * g)} N` },
        { title: 'Apply the friction model', detail: 'Kinetic friction is proportional to the normal force.', formula: 'f = μN = μmg', result: `f = ${fmt(mu)} × ${fmt(m * g)} = ${fmt(friction)} N` }
      ],
      why: 'Microscopic contact interactions resist sliding. The standard friction model makes this resistance proportional to how strongly the surfaces are pressed together, represented by the normal force.',
      check: 'μ has no unit, so μmg has units of kg·m/s² = N. Friction opposes relative sliding, not necessarily the applied force in every situation.',
      hints: ['On a horizontal surface, first find the normal force N = mg.', 'Use the friction model f = μN. The coefficient μ is dimensionless.', 'Substitute the mass, coefficient, and g. Your answer should be a force in newtons.']
    };
  }

  if (f === undefined || !wants(ask, 'acceleration', 'how fast does it accelerate')) return null;
  const friction = hasFriction && mu !== null ? mu * m * g : 0;
  const netForce = f - friction;
  const a = netForce / m;
  return {
    title: hasFriction ? 'Acceleration with friction' : 'Acceleration from a net force', topic: hasFriction ? 'Forces · Friction' : 'Forces · Newton’s second law',
    given: [given('F', 'applied force', `${fmt(f)} N`), given('m', 'mass', `${fmt(m)} kg`), ...(hasFriction && mu !== null ? [given('μ', 'coefficient of friction', fmt(mu))] : [])],
    answer: { display: `${fmt(a)} m/s²`, value: a, unit: 'm/s²' },
    steps: [
      { title: 'Identify the horizontal forces', detail: hasFriction ? 'The applied force acts forward while kinetic friction opposes the sliding motion.' : 'On a frictionless horizontal surface, the applied force is the net horizontal force.', formula: hasFriction ? 'F_net = F − f' : 'F_net = F' },
      ...(hasFriction && mu !== null ? [{ title: 'Calculate friction', detail: 'On a horizontal surface, N = mg.', formula: 'f = μmg', result: `f = ${fmt(mu)} × ${fmt(m)} × ${fmt(g)} = ${fmt(friction)} N` }] as SolutionStep[] : []),
      { title: 'Apply Newton’s second law', detail: 'The acceleration depends on the net force, not just the applied force.', formula: 'F_net = ma  →  a = F_net/m', result: `a = (${fmt(f)}${hasFriction ? ` − ${fmt(friction)}` : ''}) / ${fmt(m)} = ${fmt(a)} m/s²` }
    ],
    why: hasFriction ? 'The applied force and friction act in opposite directions, so only their difference accelerates the object. If the applied force cannot overcome static friction, the object may not move at all.' : 'Newton’s second law says a net force changes an object’s motion. For constant mass, doubling the net force doubles the acceleration; increasing mass reduces acceleration for the same force.',
    check: `The units are N/kg = (kg·m/s²)/kg = m/s². ${netForce < 0 ? 'The negative sign means the assumed direction of acceleration is reversed; check whether the object is actually sliding.' : 'The sign matches the chosen direction of the net force.'}`,
    caution: hasFriction ? 'The formula f = μmg uses kinetic friction only after sliding begins. Static friction can adjust up to a maximum value.' : 'Vertical forces cancel on a horizontal surface; do not add weight to the horizontal net force.',
    hints: [
      hasFriction ? 'Draw the horizontal forces: applied force forward and kinetic friction backward. Vertical forces cancel.' : 'Draw a free-body diagram. On a frictionless horizontal surface, which horizontal force remains?',
      hasFriction ? 'Find friction with f = μmg, then calculate F_net = F − f.' : 'Use Newton’s second law in the form a = F_net/m.',
      `Substitute F = ${fmt(f)} N${hasFriction ? ' and the friction force you found' : ''}, then divide by m = ${fmt(m)} kg. Check for m/s².`
    ]
  };
}

function solveWork(text: string, ask: string): ProblemDraft | null {
  if (!/work done|how much work|calculate the work/.test(text) || !wants(ask, 'work')) return null;
  const forces = values(text, 'force');
  const distances = values(text, 'distance');
  const angles = values(text, 'angle');
  const f = forces[0]?.value;
  const d = distances[0]?.value;
  if (f === undefined || d === undefined) return null;
  const angle = angles[0]?.value ?? 0;
  const work = f * d * Math.cos(angle * Math.PI / 180);
  return {
    title: 'Work done by a constant force', topic: 'Energy · Work',
    given: [given('F', 'force', `${fmt(f)} N`), given('d', 'displacement', `${fmt(d)} m`), given('θ', 'angle between force and motion', `${fmt(angle)}°`)],
    answer: { display: `${fmt(work)} J`, value: work, unit: 'J' },
    steps: [
      { title: 'Identify the force component along the motion', detail: 'Only the component of force parallel to displacement transfers energy through work.', formula: 'F_parallel = F cos θ' },
      { title: 'Multiply by displacement', detail: 'Work is force component times displacement in the direction of that component.', formula: 'W = Fd cos θ', result: `W = ${fmt(f)} × ${fmt(d)} × cos(${fmt(angle)}°) = ${fmt(work)} J` }
    ],
    why: 'Work measures energy transferred by a force. A force perpendicular to motion changes direction without doing work; a force opposite to motion removes kinetic energy and does negative work.',
    check: 'N·m = (kg·m/s²)·m = kg·m²/s² = J. At θ = 90°, cos θ = 0, so the work must be zero.',
    hints: ['Find the angle between the force and the displacement, not just the angle drawn in the diagram.', 'Resolve the force along the motion, then use W = Fd cos θ.', 'If force and motion are in the same direction, cos 0° = 1. Check that your final unit is joules.']
  };
}

function solveEnergy(text: string, ask: string): ProblemDraft | null {
  const masses = values(text, 'mass');
  const speeds = values(text, 'velocity');
  const distances = values(text, 'distance');
  const accelerations = values(text, 'acceleration');
  const m = masses[0]?.value;
  if (wants(ask, 'kinetic energy') && m !== undefined && speeds[0]) {
    const v = speeds[0].value;
    const ke = 0.5 * m * v * v;
    return {
      title: 'Kinetic energy of a moving object', topic: 'Energy · Kinetic energy',
      given: [given('m', 'mass', `${fmt(m)} kg`), given('v', 'speed', `${fmt(v)} m/s`)],
      answer: { display: `${fmt(ke)} J`, value: ke, unit: 'J' },
      steps: [
        { title: 'Use the kinetic-energy relationship', detail: 'Kinetic energy depends on mass and the square of speed.', formula: 'KE = ½mv²' },
        { title: 'Substitute and square the speed', detail: 'Square v before multiplying by mass and ½.', formula: `KE = ½ × ${fmt(m)} × (${fmt(v)})²`, result: `KE = ${fmt(ke)} J` }
      ],
      why: 'Kinetic energy is the energy associated with motion. Its dependence on v² means doubling speed quadruples kinetic energy, while doubling mass only doubles it.',
      check: 'kg·(m/s)² = kg·m²/s² = J. Kinetic energy is scalar and cannot be negative.',
      hints: ['Identify the mass and speed; direction does not matter for kinetic energy.', 'Use KE = ½mv² and remember that speed is squared.', 'Substitute in SI units, then check that the result is in joules and is not negative.']
    };
  }
  if ((wants(ask, 'potential energy', 'gravitational potential') || /potential energy/.test(text)) && m !== undefined && distances[0]) {
    const h = distances[0].value;
    const g = gravity(text, accelerations);
    const pe = m * g * h;
    return {
      title: 'Gravitational potential energy', topic: 'Energy · Potential energy',
      given: [given('m', 'mass', `${fmt(m)} kg`), given('g', 'gravitational acceleration', `${fmt(g)} m/s²`), given('h', 'height', `${fmt(h)} m`)],
      answer: { display: `${fmt(pe)} J`, value: pe, unit: 'J' },
      steps: [
        { title: 'Choose the height reference', detail: 'Gravitational potential energy is measured relative to a chosen zero level, usually the ground.', formula: 'PE = mgh' },
        { title: 'Substitute', detail: 'Use height above the chosen reference level.', formula: `PE = ${fmt(m)} × ${fmt(g)} × ${fmt(h)}`, result: `PE = ${fmt(pe)} J` }
      ],
      why: 'Lifting an object against gravity stores energy in the Earth–object system. That stored energy can be transferred back to kinetic energy as the object falls.',
      check: 'kg·(m/s²)·m = J. The numerical value changes if you choose a different zero-height reference; only differences are physically important.',
      hints: ['Choose a zero-height level and measure h from it.', 'Near Earth’s surface use PE = mgh.', 'Substitute mass, g, and height in SI units. The result should be in joules.']
    };
  }
  return null;
}

function solveMomentum(text: string, ask: string): ProblemDraft | null {
  const masses = values(text, 'mass');
  const speeds = values(text, 'velocity');
  if (/collis|collid|sticks|stick together|perfectly inelastic/.test(text) && masses.length >= 2 && wants(ask, 'final velocity', 'final speed', 'common velocity', 'velocity after')) {
    const stationaryIndex = masses.findIndex((mass) => /(stationary|at rest)/.test(text.slice(Math.max(0, mass.index - 28), mass.index + 18)));
    let m1 = masses[0].value;
    let m2 = masses[1].value;
    let u1 = speeds[0]?.value;
    let u2 = speeds[1]?.value ?? 0;
    if (stationaryIndex === 0 && speeds[0]) {
      m1 = masses[1].value;
      m2 = masses[0].value;
      u1 = speeds[0].value;
      u2 = 0;
    } else if (stationaryIndex === 1) u2 = 0;
    if (u1 === undefined) return null;
    const velocity = (m1 * u1 + m2 * u2) / (m1 + m2);
    return {
      title: 'Perfectly inelastic collision', topic: 'Momentum · Collisions',
      given: [given('m₁', 'first mass', `${fmt(m1)} kg`), given('u₁', 'first initial velocity', `${fmt(u1)} m/s`), given('m₂', 'second mass', `${fmt(m2)} kg`), given('u₂', 'second initial velocity', `${fmt(u2)} m/s`)],
      answer: { display: `${fmt(velocity)} m/s`, value: velocity, unit: 'm/s' },
      steps: [
        { title: 'Choose a positive direction', detail: 'During the short collision, external impulse is negligible, so total momentum is conserved.', formula: 'm₁u₁ + m₂u₂ = (m₁ + m₂)v' },
        { title: 'Calculate total initial momentum', detail: 'Include zero momentum for a stationary object and signs for opposite directions.', formula: 'p_initial = m₁u₁ + m₂u₂', result: `p_initial = ${fmt(m1 * u1 + m2 * u2)} kg·m/s` },
        { title: 'Divide by the combined mass', detail: 'The objects stick together, so they move with one common final velocity.', formula: 'v = (m₁u₁ + m₂u₂)/(m₁ + m₂)', result: `v = ${fmt(m1 * u1 + m2 * u2)} / ${fmt(m1 + m2)} = ${fmt(velocity)} m/s` }
      ],
      why: 'Momentum is conserved when the net external impulse is negligible. In a perfectly inelastic collision the objects stick together, so momentum is conserved but kinetic energy generally is not; some becomes heat, sound, and deformation.',
      check: `Final momentum = (m₁ + m₂)v = ${fmt((m1 + m2) * velocity)} kg·m/s, matching the initial momentum. Kinetic energy should not be expected to stay the same.`,
      caution: 'Do not conserve kinetic energy in a sticking collision. Conserve momentum instead.',
      hints: ['Choose a positive direction and calculate each object’s initial momentum p = mv.', 'Because the objects stick, use m₁u₁ + m₂u₂ = (m₁ + m₂)v.', 'Add the initial momenta with signs, then divide by the combined mass. Do not use conservation of kinetic energy.']
    };
  }
  if (wants(ask, 'momentum') && masses[0] && speeds[0] && !/collis|collid/.test(text)) {
    const m = masses[0].value;
    const v = speeds[0].value;
    const p = m * v;
    return {
      title: 'Momentum of a moving object', topic: 'Momentum',
      given: [given('m', 'mass', `${fmt(m)} kg`), given('v', 'velocity', `${fmt(v)} m/s`)],
      answer: { display: `${fmt(p)} kg·m/s`, value: p, unit: 'kg·m/s' },
      steps: [{ title: 'Apply the definition of momentum', detail: 'Momentum is mass multiplied by velocity and points in the same direction as velocity.', formula: 'p = mv', result: `p = ${fmt(m)} × ${fmt(v)} = ${fmt(p)} kg·m/s` }],
      why: 'Momentum measures how difficult a moving object is to stop. Both greater mass and greater velocity increase it, and direction matters because momentum is a vector.',
      check: 'The units are kg·m/s. Reversing velocity would reverse the sign of momentum but not its magnitude.',
      hints: ['Momentum is a vector, so choose a positive direction.', 'Use p = mv with mass in kilograms and velocity in metres per second.', 'Multiply mass by velocity and attach the direction of motion to your answer.']
    };
  }
  return null;
}

function solveCircuits(text: string, ask: string): ProblemDraft | null {
  const resistances = values(text, 'resistance');
  const voltages = values(text, 'voltage');
  const currents = values(text, 'current');
  const powers = values(text, 'power');
  const v = voltages[0]?.value;
  if (resistances.length >= 2 && /series|parallel/.test(text)) {
    const r1 = resistances[0].value;
    const r2 = resistances[1].value;
    const series = /series/.test(text);
    const equivalent = series ? r1 + r2 : (r1 * r2) / (r1 + r2);
    const baseGiven = [given('R₁', 'first resistance', `${fmt(r1)} Ω`), given('R₂', 'second resistance', `${fmt(r2)} Ω`), ...(v !== undefined ? [given('V', 'supply voltage', `${fmt(v)} V`)] : [])];
    if (wants(ask, 'equivalent resistance', 'total resistance', 'effective resistance') || v === undefined) {
      return {
        title: `${series ? 'Series' : 'Parallel'} equivalent resistance`, topic: 'Circuits · Resistors',
        given: baseGiven,
        answer: { display: `${fmt(equivalent)} Ω`, value: equivalent, unit: 'Ω' },
        steps: [
          { title: series ? 'Add series resistances' : 'Use the parallel relationship', detail: series ? 'The same current passes through each series resistor, so their voltage drops add.' : 'Each parallel branch has the same voltage, so branch currents add.', formula: series ? 'R_eq = R₁ + R₂' : '1/R_eq = 1/R₁ + 1/R₂', result: series ? `R_eq = ${fmt(r1)} + ${fmt(r2)} = ${fmt(equivalent)} Ω` : `R_eq = (${fmt(r1)} × ${fmt(r2)})/(${fmt(r1)} + ${fmt(r2)}) = ${fmt(equivalent)} Ω` }
        ],
        why: series ? 'Series resistors provide one path, so their oppositions to current add directly.' : 'Parallel resistors provide additional current paths. More paths make the equivalent resistance smaller than either branch resistance.',
        check: series ? 'R_eq must be larger than either individual resistance.' : `R_eq = ${fmt(equivalent)} Ω is smaller than both ${fmt(r1)} Ω and ${fmt(r2)} Ω, as expected.`,
        hints: [series ? 'In series, there is only one current path and the same current flows through both resistors.' : 'In parallel, both resistors have the same voltage but the currents can differ.', series ? 'Use R_eq = R₁ + R₂.' : 'Use 1/R_eq = 1/R₁ + 1/R₂, then take the reciprocal of your result.', 'Check the limiting case: parallel equivalent resistance must be smaller than the smallest branch.']
      };
    }
    if (wants(ask, 'current') && v !== undefined) {
      const current = v / equivalent;
      return {
        title: `Current in a ${series ? 'series' : 'parallel'} circuit`, topic: 'Circuits · Resistors', given: baseGiven,
        answer: { display: `${fmt(current)} A`, value: current, unit: 'A' },
        steps: [
          { title: 'Find the equivalent resistance', detail: series ? 'Series resistances add.' : 'Parallel branches combine through reciprocals.', formula: series ? 'R_eq = R₁ + R₂' : 'R_eq = R₁R₂/(R₁ + R₂)', result: `R_eq = ${fmt(equivalent)} Ω` },
          { title: 'Apply Ohm’s law to the whole circuit', detail: 'Use the supply voltage across the equivalent resistance.', formula: 'I = V/R_eq', result: `I = ${fmt(v)} / ${fmt(equivalent)} = ${fmt(current)} A` }
        ],
        why: series ? 'The source drives one current through the total series resistance.' : 'The source sees the combined effect of all parallel paths, represented by one equivalent resistance.',
        check: 'V/Ω = A. The equivalent resistance must be correct before applying Ohm’s law.',
        hints: ['First replace the resistor network with one equivalent resistance.', series ? 'For series resistors, add R₁ and R₂.' : 'For two parallel resistors, use R_eq = R₁R₂/(R₁ + R₂).', 'Then apply I = V/R_eq using the supply voltage.']
      };
    }
  }
  if (wants(ask, 'current') && v !== undefined && resistances[0] && powers.length === 0) {
    const r = resistances[0].value;
    const current = v / r;
    return {
      title: 'Current from Ohm’s law', topic: 'Circuits · Ohm’s law',
      given: [given('V', 'potential difference', `${fmt(v)} V`), given('R', 'resistance', `${fmt(r)} Ω`)],
      answer: { display: `${fmt(current)} A`, value: current, unit: 'A' },
      steps: [{ title: 'Apply Ohm’s law', detail: 'For an ohmic resistor at constant temperature, current is potential difference divided by resistance.', formula: 'V = IR  →  I = V/R', result: `I = ${fmt(v)} / ${fmt(r)} = ${fmt(current)} A` }],
      why: 'The electric field does work on charge carriers, while interactions in the resistor oppose their drift. At constant temperature, this balance gives a current proportional to voltage.',
      check: 'V/Ω = A. Doubling voltage at fixed resistance should double the current.',
      hints: ['Identify the voltage across the resistor and its resistance.', 'Rearrange Ohm’s law V = IR to make current the subject.', 'Divide voltage by resistance and check that the unit is amperes.']
    };
  }
  if (wants(ask, 'resistance') && v !== undefined) {
    const current = currents[0]?.value;
    if (current && wants(ask, 'resistance')) {
      const r = v / current;
      return {
        title: 'Resistance from voltage and current', topic: 'Circuits · Ohm’s law',
        given: [given('V', 'potential difference', `${fmt(v)} V`), given('I', 'current', `${fmt(current)} A`)],
        answer: { display: `${fmt(r)} Ω`, value: r, unit: 'Ω' },
        steps: [{ title: 'Rearrange Ohm’s law', detail: 'Resistance is the ratio of potential difference to current.', formula: 'R = V/I', result: `R = ${fmt(v)} / ${fmt(current)} = ${fmt(r)} Ω` }],
        why: 'Resistance describes how strongly a component opposes current for a given potential difference under fixed physical conditions.',
        check: 'V/A = Ω.', hints: ['Use the voltage across the component and the current through it.', 'Rearrange V = IR as R = V/I.', 'Divide voltage by current; the unit is ohms.']
      };
    }
  }
  if (wants(ask, 'current') && v !== undefined && powers[0]) {
    const p = powers[0].value;
    const current = p / v;
    const r = v / current;
    const alsoResistance = wants(ask, 'resistance');
    return {
      title: 'Current and resistance from electrical power', topic: 'Circuits · Power',
      given: [given('P', 'power', `${fmt(p)} W`), given('V', 'operating voltage', `${fmt(v)} V`)],
      answer: { display: alsoResistance ? `I = ${fmt(current)} A; R = ${fmt(r)} Ω` : `${fmt(current)} A`, value: current, unit: 'A' },
      steps: [
        { title: 'Relate power, voltage, and current', detail: 'Electrical power is the rate at which energy is transferred.', formula: 'P = VI  →  I = P/V', result: `I = ${fmt(p)} / ${fmt(v)} = ${fmt(current)} A` },
        ...(alsoResistance ? [{ title: 'Find the operating resistance', detail: 'Use Ohm’s law with the same operating voltage and current.', formula: 'R = V/I', result: `R = ${fmt(v)} / ${fmt(current)} = ${fmt(r)} Ω` }] as SolutionStep[] : [])
      ],
      why: 'A component transfers electrical energy at a rate set by both the potential difference and the charge passing through it each second.',
      check: 'W/V = (J/s)/(J/C) = C/s = A. Resistance found from V/I has units of ohms.',
      caution: 'The resistance calculated here is the operating resistance at the stated voltage; a real filament’s resistance changes with temperature.',
      hints: ['Start with the electrical power relationship P = VI.', 'Rearrange it to I = P/V and substitute power in watts and voltage in volts.', alsoResistance ? 'For resistance, then use R = V/I with the current you just found.' : 'Check that W/V simplifies to amperes.']
    };
  }
  return null;
}

function solveWaves(text: string, ask: string): ProblemDraft | null {
  const frequencies = values(text, 'frequency');
  const distances = values(text, 'distance');
  const speeds = values(text, 'velocity');
  const times = values(text, 'time');
  const f = frequencies[0]?.value;
  if (wants(ask, 'period') && f) {
    const period = 1 / f;
    return {
      title: 'Period from frequency', topic: 'Waves · Frequency',
      given: [given('f', 'frequency', `${fmt(f)} Hz`)],
      answer: { display: `${fmt(period)} s`, value: period, unit: 's' },
      steps: [{ title: 'Use the reciprocal relationship', detail: 'Frequency counts cycles per second; period is the time for one cycle.', formula: 'T = 1/f', result: `T = 1/${fmt(f)} = ${fmt(period)} s` }],
      why: 'Frequency and period describe the same repeating motion in opposite ways: one counts repetitions per time, the other measures time per repetition.',
      check: 'Hz = s⁻¹, so 1/Hz = s.', hints: ['Frequency means cycles per second.', 'Period is the reciprocal of frequency: T = 1/f.', 'Divide 1 by the frequency in hertz; your answer should be in seconds.']
    };
  }
  if (/wave/.test(text) && f && distances[0] && wants(ask, 'speed', 'velocity', 'how fast')) {
    const wavelength = distances[0].value;
    const speed = f * wavelength;
    return {
      title: 'Speed of a wave', topic: 'Waves · Wave speed',
      given: [given('f', 'frequency', `${fmt(f)} Hz`), given('λ', 'wavelength', `${fmt(wavelength)} m`)],
      answer: { display: `${fmt(speed)} m/s`, value: speed, unit: 'm/s' },
      steps: [{ title: 'Apply the wave equation', detail: 'In one period, a wave travels one wavelength. Frequency tells us how many wavelengths pass each second.', formula: 'v = fλ', result: `v = ${fmt(f)} × ${fmt(wavelength)} = ${fmt(speed)} m/s` }],
      why: 'A wave transfers a repeating disturbance through a medium. Its speed is set by how many wavelengths pass a point each second and how long each wavelength is.',
      check: 'Hz·m = (1/s)·m = m/s.',
      hints: ['Identify frequency f and wavelength λ; do not confuse wavelength with amplitude.', 'Use the wave relationship v = fλ.', 'Multiply frequency in hertz by wavelength in metres; the result should be in m/s.']
    };
  }
  if (/wave/.test(text) && f && speeds[0] && wants(ask, 'wavelength')) {
    const speed = speeds[0].value;
    const wavelength = speed / f;
    return {
      title: 'Wavelength from speed and frequency', topic: 'Waves · Wave speed',
      given: [given('v', 'wave speed', `${fmt(speed)} m/s`), given('f', 'frequency', `${fmt(f)} Hz`)],
      answer: { display: `${fmt(wavelength)} m`, value: wavelength, unit: 'm' },
      steps: [{ title: 'Rearrange the wave equation', detail: 'Wave speed equals frequency times wavelength.', formula: 'v = fλ  →  λ = v/f', result: `λ = ${fmt(speed)}/${fmt(f)} = ${fmt(wavelength)} m` }],
      why: 'At a fixed wave speed, increasing frequency packs more cycles into each second, so each cycle must occupy less distance.',
      check: '(m/s)/(1/s) = m.', hints: ['Start with v = fλ.', 'Rearrange for wavelength: λ = v/f.', 'Divide speed by frequency and check for metres.']
    };
  }
  if (/pendulum/.test(text) && distances[0] && (wants(ask, 'period', 'time for one') || times.length === 0)) {
    const length = distances[0].value;
    const g = gravity(text, values(text, 'acceleration'));
    const period = 2 * Math.PI * Math.sqrt(length / g);
    return {
      title: 'Period of a simple pendulum', topic: 'Waves · Oscillations',
      given: [given('L', 'pendulum length', `${fmt(length)} m`), given('g', 'gravitational acceleration', `${fmt(g)} m/s²`)],
      answer: { display: `${fmt(period)} s`, value: period, unit: 's' },
      steps: [{ title: 'Use the small-angle pendulum model', detail: 'For small oscillations, the restoring effect of gravity produces approximately simple harmonic motion.', formula: 'T = 2π√(L/g)', result: `T = 2π√(${fmt(length)}/${fmt(g)}) = ${fmt(period)} s` }],
      why: 'Displacing the bob creates a restoring component of gravity toward equilibrium. For small angles, this restoring effect is proportional to displacement, producing simple harmonic motion.',
      check: '√(m ÷ m/s²) = s. The period is independent of bob mass in the ideal model and grows with √L.',
      caution: 'This formula assumes small oscillations, a light inextensible string, a point mass, and negligible air resistance.',
      hints: ['For small oscillations, model the pendulum as a simple harmonic oscillator.', 'Use T = 2π√(L/g), with length in metres.', 'Divide L by g before taking the square root, then multiply by 2π.']
    };
  }
  return null;
}

function solveDensityPressure(text: string, ask: string): ProblemDraft | null {
  const masses = values(text, 'mass');
  const volumes = values(text, 'volume');
  const forces = values(text, 'force');
  const areas = values(text, 'area');
  if (wants(ask, 'density') && masses[0] && volumes[0]) {
    const m = masses[0].value;
    const volume = volumes[0].value;
    const density = m / volume;
    return {
      title: 'Density of a substance', topic: 'Properties of matter · Density', given: [given('m', 'mass', `${fmt(m)} kg`), given('V', 'volume', `${fmt(volume)} m³`)],
      answer: { display: `${fmt(density)} kg/m³`, value: density, unit: 'kg/m³' },
      steps: [{ title: 'Apply the definition of density', detail: 'Density is mass per unit volume.', formula: 'ρ = m/V', result: `ρ = ${fmt(m)}/${fmt(volume)} = ${fmt(density)} kg/m³` }],
      why: 'Density describes how much mass is packed into a given amount of space. It helps predict buoyancy and how a substance responds to forces.',
      check: 'kg/m³ is the SI unit. Convert cm³ to m³ before substituting if necessary.',
      hints: ['Convert mass to kilograms and volume to cubic metres.', 'Use density = mass/volume, or ρ = m/V.', 'Divide mass by volume and attach kg/m³.']
    };
  }
  if (wants(ask, 'pressure') && forces[0] && areas[0]) {
    const f = forces[0].value;
    const area = areas[0].value;
    const pressure = f / area;
    return {
      title: 'Pressure from force and area', topic: 'Properties of matter · Pressure', given: [given('F', 'normal force', `${fmt(f)} N`), given('A', 'contact area', `${fmt(area)} m²`)],
      answer: { display: `${fmt(pressure)} Pa`, value: pressure, unit: 'Pa' },
      steps: [{ title: 'Apply the definition of pressure', detail: 'Pressure is normal force divided by the area over which it acts.', formula: 'P = F/A', result: `P = ${fmt(f)}/${fmt(area)} = ${fmt(pressure)} Pa` }],
      why: 'The same force concentrated on a smaller area produces a larger pressure. This is why a sharp point can penetrate a surface more easily than a blunt one.',
      check: 'N/m² = Pa. Halving the area at fixed force doubles the pressure.',
      hints: ['Use the force perpendicular to the surface and the contact area.', 'Apply P = F/A with area in square metres.', 'Divide force by area; the unit is pascals (N/m²).']
    };
  }
  return null;
}

function solveCircularMotion(text: string, ask: string): ProblemDraft | null {
  if (!/centripetal|circular motion|moves? in a circle/.test(text)) return null;
  const masses = values(text, 'mass');
  const speeds = values(text, 'velocity');
  const distances = values(text, 'distance');
  const m = masses[0]?.value;
  const v = speeds[0]?.value;
  const r = distances[0]?.value;
  if (v === undefined || r === undefined || r <= 0) return null;
  const acceleration = v * v / r;
  if (wants(ask, 'centripetal force') && m !== undefined) {
    const force = m * acceleration;
    return {
      title: 'Centripetal force', topic: 'Circular motion', given: [given('m', 'mass', `${fmt(m)} kg`), given('v', 'speed', `${fmt(v)} m/s`), given('r', 'radius', `${fmt(r)} m`)],
      answer: { display: `${fmt(force)} N toward the centre`, value: force, unit: 'N' },
      steps: [
        { title: 'Find centripetal acceleration', detail: 'Even at constant speed, the changing direction of velocity requires an inward acceleration.', formula: 'a_c = v²/r', result: `a_c = ${fmt(acceleration)} m/s²` },
        { title: 'Apply Newton’s second law', detail: 'The net inward force supplies this acceleration.', formula: 'F_c = ma_c = mv²/r', result: `F_c = ${fmt(m)} × ${fmt(acceleration)} = ${fmt(force)} N` }
      ],
      why: 'Velocity is a vector, so changing direction is acceleration even when speed stays constant. A real inward force—such as tension, friction, or gravity—must provide that acceleration.',
      check: 'kg·(m/s)²/m = kg·m/s² = N. Centripetal force is a direction for the net radial force, not an extra force to add to a free-body diagram.',
      hints: ['At constant speed, the acceleration points toward the centre and has magnitude v²/r.', 'Find a_c = v²/r first, then use F_c = ma_c.', 'The net inward force has units of newtons; do not add a separate “centripetal force” to the diagram.']
    };
  }
  if (wants(ask, 'centripetal acceleration', 'acceleration')) {
    return {
      title: 'Centripetal acceleration', topic: 'Circular motion', given: [given('v', 'speed', `${fmt(v)} m/s`), given('r', 'radius', `${fmt(r)} m`)],
      answer: { display: `${fmt(acceleration)} m/s² toward the centre`, value: acceleration, unit: 'm/s²' },
      steps: [{ title: 'Apply the circular-motion relationship', detail: 'Changing the direction of velocity requires inward acceleration.', formula: 'a_c = v²/r', result: `a_c = (${fmt(v)})²/${fmt(r)} = ${fmt(acceleration)} m/s²` }],
      why: 'The velocity vector continually turns toward the centre of the circle. Its direction changes even if its magnitude remains constant.',
      check: '(m/s)²/m = m/s².', hints: ['Constant speed does not mean zero acceleration in circular motion.', 'Use a_c = v²/r, directed toward the centre.', 'Square the speed before dividing by radius.']
    };
  }
  return null;
}

function solveGravitation(text: string, ask: string): ProblemDraft | null {
  if (!/gravitational force|force between.*masses|newton.*gravitation/.test(text) || !wants(ask, 'force')) return null;
  const masses = values(text, 'mass');
  const distances = values(text, 'distance');
  if (masses.length < 2 || !distances[0]) return null;
  const m1 = masses[0].value;
  const m2 = masses[1].value;
  const r = distances[0].value;
  const force = GRAVITATIONAL_CONSTANT * m1 * m2 / (r * r);
  return {
    title: 'Newton’s law of gravitation', topic: 'Gravitation',
    given: [given('m₁', 'first mass', `${fmt(m1)} kg`), given('m₂', 'second mass', `${fmt(m2)} kg`), given('r', 'centre-to-centre separation', `${fmt(r)} m`)],
    answer: { display: `${fmt(force)} N`, value: force, unit: 'N' },
    steps: [{ title: 'Apply Newton’s law of gravitation', detail: 'The force is attractive, equal in magnitude on both masses, and uses centre-to-centre separation.', formula: 'F = Gm₁m₂/r²', result: `F = (6.6743 × 10⁻¹¹)(${fmt(m1)})(${fmt(m2)})/(${fmt(r)})² = ${fmt(force)} N` }],
    why: 'Every pair of masses attracts one another. The interaction weakens with the square of separation and forms a Newton’s-third-law pair: each mass pulls the other with equal magnitude.',
    check: 'Doubling separation makes the force one quarter as large. The tiny value of G explains why everyday objects exert negligible gravitational forces on each other.',
      hints: ['Use centre-to-centre distance, not surface-to-surface distance.', 'Apply F = Gm₁m₂/r² with G = 6.6743 × 10⁻¹¹ N·m²/kg².', 'Square the separation before dividing and check for an extremely small force in newtons.']
  };
}

const detectors: Array<(text: string, ask: string) => ProblemDraft | null> = [
  solveFreeFall,
  solveProjectile,
  solveKinematics,
  solveForce,
  solveWork,
  solveEnergy,
  solveMomentum,
  solveCircuits,
  solveWaves,
  solveDensityPressure,
  solveCircularMotion,
  solveGravitation
];

export function solvePhysics(input: string, mode: SolveMode): Solution | null {
  const questionText = input.trim();
  if (!questionText) return null;
  const text = canonicalizePhysicsText(questionText);
  const ask = askPart(text);
  let draft: ProblemDraft | null = null;
  for (const detect of detectors) {
    draft = detect(text, ask);
    if (draft) break;
  }
  if (!draft) return null;
  const id = globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const full: Solution = {
    id,
    createdAt: new Date().toISOString(),
    questionText,
    mode,
    source: 'local',
    caution: draft.caution,
    ...draft
  };
  if (mode === 'hint') {
    return { ...full, answer: null, steps: [], why: '', check: '' };
  }
  return full;
}
