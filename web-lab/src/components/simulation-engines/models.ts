/**
 * models.ts — domain simulation models
 * ------------------------------------------------------------------
 * Deterministic mathematical kernels shared by the 3D scenes and the
 * telemetry / graph / proof panels.  Each model maps
 *   (x : independent variable, controls) -> { y, series?, extra }
 * where `series` describes the THEORETICAL curve (for overlay plotting)
 * and `expected` holds the theoretical slope/value used by the proof
 * validator.
 */
import type { Experiment } from '../../lib/types';

export interface ModelControl {
  symbol: string;
  value: number | string;
}

export interface ModelOutput {
  y: number;
  expected: number | null; // theoretical slope/value
  unitY: string;
  series?: { x: number; y: number | null }[]; // theoretical curve (null breaks the line at a pole)
  extra?: Record<string, number | string | boolean>;
  invalid?: boolean;
  invalidNote?: { en: string; si: string };
}

export type ModelFn = (x: number, c: Record<string, number | string>) => ModelOutput;
export type RungeFn = (t: number, y: number) => number;

const lin = (x0: number, x1: number, n: number): number[] => {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(x0 + ((x1 - x0) * i) / n);
  return out;
};

const num = (v: number | string | undefined, d = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d;

/* --------------------------- MECHANICS --------------------------- */
const friction: ModelFn = (F, c) => {
  const mu = 0.5;
  const R = num(c.R, 40);
  const limit = mu * R;
  const f = Math.min(F, limit);
  const sliding = F > limit + 1e-9;
  return {
    y: +f.toFixed(2),
    expected: null, // threshold curve — verified against µR limit, not a gradient
    unitY: 'N',
    extra: { R, mu, limit, state: sliding ? 'sliding' : 'static', pastLimit: F > limit },
    series: lin(0, 10, 25).map((x) => ({ x, y: +Math.min(x, limit).toFixed(3) })),
  };
};

const moments: ModelFn = (d2, c) => {
  const F1 = num(c.F1, 2);
  const d1 = num(c.d1, 15) / 100;
  const F2 = d2 > 0 ? (F1 * d1 * 100) / d2 : 0; // d2 in cm -> F2 in N
  return {
    y: +F2.toFixed(2),
    expected: +(F1 * d1).toFixed(3),
    unitY: 'N',
    extra: { moment: +(F1 * d1).toFixed(3), F1, d1 },
    series: lin(10, 50, 30).map((x) => ({ x, y: +((F1 * d1) / (x / 100)).toFixed(3) })),
  };
};

const buoyancy: ModelFn = (V, c) => {
  const rho = num(c.rho, 1) * 1000; // kg/m3
  const g = 9.8;
  const U = (V / 1e6) * rho * g;
  return {
    y: +U.toFixed(3),
    expected: +((rho * g) / 1e6) .toFixed(6),
    unitY: 'N',
    extra: { rho, apparentWeight: +(4.5 - U).toFixed(3) },
    series: lin(10, 100, 18).map((x) => ({ x, y: +(((x / 1e6) * rho * g)).toFixed(3) })),
  };
};

const pressure: ModelFn = (h, c) => {
  const rho = num(c.rho, 1000);
  const g = 9.8;
  const P = h * rho * g;
  return {
    y: Math.round(P),
    expected: rho * g,
    unitY: 'Pa',
    extra: { kPa: +(P / 1000).toFixed(2) },
    series: lin(0.1, 2, 20).map((x) => ({ x, y: Math.round(x * rho * g) })),
  };
};

const vectors: ModelFn = (theta, c) => {
  const F1 = num(c.F1, 5);
  const F2 = num(c.F2, 5);
  const rad = (theta * Math.PI) / 180;
  const R = Math.sqrt(F1 * F1 + F2 * F2 + 2 * F1 * F2 * Math.cos(rad));
  return {
    y: +R.toFixed(2),
    expected: null,
    unitY: 'N',
    extra: { F1, F2 },
    series: lin(0, 180, 36).map((x) => ({
      x,
      y: +Math.sqrt(F1 * F1 + F2 * F2 + 2 * F1 * F2 * Math.cos((x * Math.PI) / 180)).toFixed(3),
    })),
  };
};

const energy: ModelFn = (h, c) => {
  const g = 9.8;
  const m = num(c.m, 0.2);
  const v = Math.sqrt(2 * g * h);
  return {
    y: +v.toFixed(2),
    expected: +((Math.sqrt(2 * g * 2) - Math.sqrt(2 * g * 0.2)) / 1.8).toFixed(3), // mean dy/dh over the IV span
    unitY: 'm/s',
    extra: { E: +(m * g * h).toFixed(2), mass: m, v, ke: +(0.5 * m * v * v).toFixed(2) },
    series: lin(0.2, 2, 18).map((x) => ({ x, y: +Math.sqrt(2 * g * x).toFixed(3) })),
  };
};

const frictionRunge: RungeFn = (t) => 6 - 0.8 * t;
const buoyancyRunge: RungeFn = (t, y) => (4.5 - y > 2 ? 0.9 : -0.4 * y + 0.4);
const momentsRunge: RungeFn = (t) => 0.4 * Math.sin(t);
const pressureRunge: RungeFn = (t, y) => 0.1 * (t - y);
const vectorsRunge: RungeFn = (t, y) => -0.5 * y + 0.8 * Math.sin(t);
const energyRunge: RungeFn = (t, y) => 9.8 - 0.4 * y;

const pendulumPeriod: ModelFn = (L, _c) => {
  const T = 2 * Math.PI * Math.sqrt(L / 9.8);
  return {
    y: +T.toFixed(3),
    expected: +(2 * Math.PI * Math.sqrt(1 / 9.8)).toFixed(3),
    unitY: 's',
    extra: { L },
    series: lin(0.1, 1, 20).map((x) => ({ x, y: +(2 * Math.PI * Math.sqrt(x / 9.8)).toFixed(3) })),
  };
};

const hooke: ModelFn = (x, c) => {
  const k = num(c.k, 20);
  const F = k * x;
  return {
    y: +F.toFixed(2),
    expected: k,
    unitY: 'N',
    extra: { k, extension: x },
    series: lin(0, 10, 20).map((x2) => ({ x: x2, y: +(k * x2).toFixed(2) })),
  };
};

const ohmsLaw: ModelFn = (I, c) => {
  const R = num(c.R, 10);
  const V = I * R;
  return {
    y: +V.toFixed(2),
    expected: R,
    unitY: 'V',
    extra: { R, power: +(I * I * R).toFixed(2), I },
    series: lin(0.1, 2, 19).map((x) => ({ x, y: +(x * R).toFixed(3) })),
  };
};

const resistance: ModelFn = (l, c) => {
  const rho = num(c.rho, 1.1);
  const A = num(c.A, 0.5);
  const R = (rho * (l / 100)) / A;
  return {
    y: +R.toFixed(2),
    expected: +(rho / 100 / A).toFixed(3),
    unitY: 'Ω',
    extra: { A, rho, conductivity: +(1 / R).toFixed(3) },
    series: lin(10, 100, 18).map((x) => ({ x, y: +(((rho * (x / 100)) / A)).toFixed(3) })),
  };
};

const circuit: ModelFn = (mode, c) => {
  const R1 = num(c.R1, 10);
  const R2 = num(c.R2, 20);
  const series = R1 + R2;
  const parallel = 1 / (1 / R1 + 1 / R2);
  const isSeries = mode < 0.5;
  return {
    y: +(isSeries ? series : parallel).toFixed(2),
    expected: isSeries ? series : parallel,
    unitY: 'Ω',
    extra: {
      mode: isSeries ? 'series' : 'parallel',
      I: +(6 / (isSeries ? series : parallel)).toFixed(3),
      P: +(36 / (isSeries ? series : parallel)).toFixed(2),
    },
    series: lin(10, 100, 19).map((x) => ({ x, y: +(isSeries ? x + R2 : 1 / (1 / x + 1 / R2)).toFixed(3) })),
  };
};

const staticCh: ModelFn = (r, c) => {
  const q = num(c.q, 10) * 1e-9;
  const F = (9e9 * q * q) / (r / 100) ** 2;
  return {
    y: +(F * 1000).toFixed(3),
    expected: null,
    unitY: 'mN',
    extra: { qnC: num(c.q, 10), r },
    series: lin(2, 20, 18).map((x) => ({ x, y: +(((9e9 * q * q) / (x / 100) ** 2) * 1000).toFixed(4) })),
  };
};

const magnetism: ModelFn = (r, c) => {
  const B0 = num(c.mag, 80);
  const B = B0 / (1 + (r / 4) ** 2);
  return {
    y: +B.toFixed(1),
    expected: B0,
    unitY: 'mT',
    extra: { r, B0 },
    series: lin(1, 10, 18).map((x) => ({ x, y: +(B0 / (1 + (x / 4) ** 2)).toFixed(3) })),
  };
};

const electromagnet: ModelFn = (I, c) => {
  const N = num(c.N, 300);
  const clips = Math.round((N * I) / 40);
  return {
    y: clips,
    expected: +(N / 40).toFixed(3),
    unitY: 'clips',
    extra: { N, ampereTurns: N * I, field_mT: +(0.25 * N * I).toFixed(1) },
    series: lin(0.1, 2, 20).map((x) => ({ x, y: Math.round((N * x) / 40) })),
  };
};

const induction: ModelFn = (v, c) => {
  const N = num(c.N, 400);
  const emf = N * 0.0003465 * v * 1000; // mV
  return {
    y: +emf.toFixed(1),
    expected: +(N * 0.3465).toFixed(1),
    unitY: 'mV',
    extra: { N, v },
    series: lin(2, 20, 18).map((x) => ({ x, y: +(N * 0.0003465 * x * 1000).toFixed(2) })),
  };
};

const transformer: ModelFn = (Ns, c) => {
  const Vp = num(c.Vp, 240);
  const Np = num(c.Np, 500);
  const Vs = (Ns / Np) * Vp;
  return {
    y: +Vs.toFixed(1),
    expected: +(Vp / Np).toFixed(3),
    unitY: 'V',
    extra: { ratio: +(Ns / Np).toFixed(2), type: Ns > Np ? 'step-up' : 'step-down', Np },
    series: lin(50, 1000, 20).map((x) => ({ x, y: +((x / Np) * Vp).toFixed(3) })),
  };
};

const diode: ModelFn = (V, _c) => {
  const Vt = 0.026;
  const Is = 1e-9;
  const I = V > 0 ? Is * (Math.exp(V / Vt) - 1) : -Is;
  const mA = +(I * 1000).toFixed(3);
  return {
    y: Math.abs(mA),
    expected: 0.7,
    unitY: 'mA',
    extra: { V, conducting: V > 0.7, threshold: 0.7 },
    series: lin(-2, 1.2, 32).map((x) => ({
      x,
      y: +Math.abs(x > 0 ? (Is * (Math.exp(x / Vt) - 1) * 1000) : -Is * 1000).toFixed(4),
    })),
  };
};

const transistor: ModelFn = (Ib, c) => {
  const beta = num(c.beta, 150);
  const Ic = (Ib * beta) / 1000;
  return {
    y: +Ic.toFixed(2),
    expected: beta / 1000,
    unitY: 'mA',
    extra: { beta, Ib, gain: beta },
    series: lin(5, 100, 19).map((x) => ({ x, y: +((x * beta) / 1000).toFixed(3) })),
  };
};

const electrolysis: ModelFn = (tmin, c) => {
  const I = num(c.I, 0.5);
  const z = num(c.z, 2);
  const F = 96485;
  const m = ((I * tmin * 60) / (F * z)) * 63.5;
  return {
    y: +(m * 1000).toFixed(1),
    expected: +((I * 60 * 63.5) / (F * z) * 1000).toFixed(3),
    unitY: 'mg',
    extra: { I, charge_C: +(I * tmin * 60).toFixed(0), m_mg: +(m * 1000).toFixed(1) },
    series: lin(1, 20, 20).map((x) => ({ x, y: +((((I * x * 60) / (F * z)) * 63.5) * 1000).toFixed(2) })),
  };
};

const cell: ModelFn = (pair, _c) => {
  const cells: Record<string, { emf: number; name_en: string; name_si: string }> = {
    '1': { emf: 1.1, name_en: 'Zn/Cu (Daniel)', name_si: 'Zn/Cu (ඩැනියෙල්)' },
    '2': { emf: 1.56, name_en: 'Zn/Ag', name_si: 'Zn/Ag' },
    '3': { emf: 0.46, name_en: 'Fe/Cu', name_si: 'Fe/Cu' },
  };
  const k = String(Math.round(pair));
  const sel = cells[k] ?? cells['1'];
  return {
    y: sel.emf,
    expected: sel.emf,
    unitY: 'V',
    extra: { pair: sel.name_en, pair_si: sel.name_si },
    series: [1, 2, 3].map((x) => ({ x, y: (cells[String(x)] ?? cells['1']).emf })),
  };
};

const corrosion: ModelFn = (t, c) => {
  const salt = num(c.salt, 3);
  const coat = String(c.coat ?? 'none');
  const factor = coat === 'none' ? 1 : coat === 'oil' ? 0.12 : 0.03;
  const pct = Math.min(100, (t * (2.5 + salt)) * factor);
  return {
    y: +pct.toFixed(1),
    expected: 2.5 + salt,
    unitY: '%',
    extra: { coat, salt },
    series: lin(1, 10, 18).map((x) => ({ x, y: +Math.min(100, x * (2.5 + salt) * factor).toFixed(2) })),
  };
};

const calorimetry: ModelFn = (m, c) => {
  // Heat released by neutralisation scales with the amount of solution heated,
  // so the temperature rise is (nearly) independent of the water mass.
  const q = num(c.q, 2100) * (m / 100);
  const cc = num(c.c, 4.2);
  const dT = q / (m * cc);
  return {
    y: +dT.toFixed(2),
    expected: null, // level-line check: dT must not drift with m
    unitY: '°C',
    extra: { q: +q.toFixed(0), c: cc, m },
    series: lin(50, 200, 16).map((x) => ({ x, y: +(num(c.q, 2100) / 100 / cc).toFixed(3) })),
  };
};

const expansion: ModelFn = (dT, c) => {
  const l0 = num(c.l0, 100);
  const alpha = num(c.alpha, 1.7) * 1e-5;
  const dl = alpha * l0 * dT;
  return {
    y: +(dl * 1000).toFixed(3),
    expected: +(alpha * l0 * 1000).toFixed(5),
    unitY: 'µm',
    extra: { alpha, l0 },
    series: lin(0, 300, 20).map((x) => ({ x, y: +(alpha * l0 * x * 1000).toFixed(4) })),
  };
};

const enthalpy: ModelFn = (m, c) => {
  const cw = num(c.c, 4.2);
  const V = num(c.V, 50);
  const dT = (m * 4.18 * 1000) / (V * cw * 1000);
  return {
    y: +dT.toFixed(2),
    expected: (4.18 * 1000) / (V * cw * 1000),
    unitY: '°C',
    extra: { q_kJ: +((m * 4.18) / 1000).toFixed(3), V },
    series: lin(1, 10, 10).map((x) => ({ x, y: +(((x * 4.18 * 1000) / (V * cw * 1000))).toFixed(3) })),
  };
};

const photosynthesis: ModelFn = (d, c) => {
  const co2 = num(c.co2, 0.5);
  const T = num(c.T, 28);
  const base = co2 * 160;
  const bpm = Math.max(0, Math.round((base / (d * d)) * 100) / 100) * (T > 40 ? 0.25 : 1);
  return {
    y: +bpm.toFixed(2),
    expected: +(base * 100).toFixed(1),
    unitY: 'bubbles/min',
    extra: { intensity: +(1 / (d * d)).toFixed(4), co2, T },
    series: lin(10, 60, 20).map((x) => ({ x, y: +((base / (x * x)) * 100).toFixed(3) })),
  };
};

const titration: ModelFn = (Vb, c) => {
  const Ma = num(c.Ma, 0.1);
  const Mb = num(c.Mb, 0.1);
  const Vacid = 20;
  const eq = (Ma * Vacid) / Mb;
  let pH: number;
  if (Vb < eq - 0.05) {
    const Ha = (Ma * Vacid - Mb * Vb) / (Vacid + Vb);
    pH = -Math.log10(Math.max(Ha, 1e-12));
  } else if (Vb > eq + 0.05) {
    const OH = (Mb * Vb - Ma * Vacid) / (Vacid + Vb);
    pH = 14 + Math.log10(Math.max(OH, 1e-12));
  } else {
    pH = 7;
  }
  return {
    y: +Math.min(14, Math.max(0, pH)).toFixed(2),
    expected: +eq.toFixed(2),
    unitY: 'pH',
    extra: { V_eq: +eq.toFixed(2), Vb, colour: pH < 8.2 ? 'colourless' : 'pink' },
    series: lin(0, 50, 60).map((x) => {
      const eq2 = eq;
      let p: number;
      if (x < eq2 - 0.05) p = -Math.log10(Math.max((Ma * Vacid - Mb * x) / (Vacid + x), 1e-12));
      else if (x > eq2 + 0.05) p = 14 + Math.log10(Math.max((Mb * x - Ma * Vacid) / (Vacid + x), 1e-12));
      else p = 7;
      return { x, y: +Math.min(14, Math.max(0, p)).toFixed(3) };
    }),
  };
};

const microscope: ModelFn = (Mobj, c) => {
  const Meye = num(c.M_eye, 10);
  const M = Mobj * Meye;
  return {
    y: M,
    expected: Meye,
    unitY: '×',
    extra: { Meye, field_mm: +(1.8e3 / M).toFixed(2), M },
    series: [4, 10, 40, 60].map((x) => ({ x, y: x * Meye })),
  };
};

const enzyme: ModelFn = (T) => {
  const rate = T < 60 ? Math.exp(-(((T - 37) / 14) ** 2)) * 100 : Math.exp(-(((T - 37) / 14) ** 2)) * 100 * Math.exp(-(T - 60) / 8);
  return {
    y: +rate.toFixed(1),
    expected: null, // curve-checked
    unitY: '% activity',
    extra: { optimum: 37, denatured: T > 60 },
    series: lin(20, 80, 25).map((x) => {
      const r = x < 60 ? Math.exp(-(((x - 37) / 14) ** 2)) * 100 : Math.exp(-(((x - 37) / 14) ** 2)) * 100 * Math.exp(-(x - 60) / 8);
      return { x, y: +r.toFixed(2) };
    }),
  };
};

const respiration: ModelFn = (t, c) => {
  const T = num(c.T, 30);
  return {
    y: +(Math.min(t, 30) * (0.6 + T / 50)).toFixed(1),
    expected: 0.6 + T / 50,
    unitY: 'a.u. turbidity',
    extra: { T },
    series: lin(0, 30, 20).map((x) => ({ x, y: +Math.min(x, 30) * (0.6 + T / 50) })),
  };
};

const growth: ModelFn = (d, _c) => ({
  y: +(d * 8.5).toFixed(1),
  expected: 8.5,
  unitY: 'mm',
  extra: {},
  series: lin(1, 10, 12).map((x) => ({ x, y: +(x * 8.5).toFixed(2) })),
});

const genetics: ModelFn = (n, _c) => {
  const p = 0.75;
  const obs = Math.round(n * p);
  return {
    y: +(obs / Math.max(n - obs, 1)).toFixed(2),
    expected: 3,
    unitY: 'ratio tall:short',
    extra: { n, tall: obs, short: n - obs },
    series: lin(4, 40, 20).map((x) => ({ x, y: +(Math.round(x * p) / Math.max(x - Math.round(x * p), 1)).toFixed(3) })),
  };
};

const foodtest: ModelFn = (vol) => ({
  y: +(vol * 12).toFixed(1),
  expected: null,
  unitY: '% colour change',
  extra: { positive: vol >= 3 },
  series: lin(1, 10, 10).map((x) => ({ x, y: +(x * 12).toFixed(2) })),
});

const separation: ModelFn = (t) => ({
  y: +(t * 7.2).toFixed(1),
  expected: 7.2,
  unitY: 'g collected',
  extra: {},
  series: lin(1, 20, 20).map((x) => ({ x, y: +(x * 7.2).toFixed(2) })),
});

const diffusion: ModelFn = (T) => ({
  y: +(2.2 * (1 + (T - 20) / 30)).toFixed(2),
  expected: 2.2 / 30,
  unitY: 'mm/min',
  extra: {},
  series: lin(20, 80, 20).map((x) => ({ x, y: +(2.2 * (1 + (x - 20) / 30)).toFixed(3) })),
});

const precipitation: ModelFn = (vol) => {
  // mass of precipitate rises with reagent volume then plateaus at the
  // stoichiometric limit (0.178 g per cm³ up to the limiting reagent, then flat)
  const mass = vol <= 10 ? 0.178 * vol : 0.178 * 10;
  return {
    y: +mass.toFixed(3),
    expected: null, // curve-checked
    unitY: 'g',
    extra: { positive: vol >= 2, saturation: vol > 10 },
    series: lin(1, 20, 20).map((x) => ({ x, y: +(0.178 * Math.min(x, 10)).toFixed(4) })),
  };
};

const reactivity: ModelFn = (metalIdx, _c) => {
  const rate = [8.0, 5.5, 2.4, 0.5, 0][Math.max(0, Math.min(4, Math.round(metalIdx) - 1))];
  return {
    y: rate,
    expected: null,
    unitY: 'rel. rate',
    extra: { metalIdx },
    series: [1, 2, 3, 4, 5].map((x) => ({ x, y: [8, 5.5, 2.4, 0.5, 0][x - 1] })),
  };
};

const rate: ModelFn = (T, c) => {
  const cat = num(c.cat, 1);
  const conc = num(c.conc, 10);
  const r = Math.pow(2, (T - 20) / 10) * (1 + cat * 0.25) * (conc / 10);
  return {
    y: +r.toFixed(2),
    expected: +(Math.pow(2, (T - 20) / 10) * (1 + cat * 0.25) * (conc / 10)).toFixed(3),
    unitY: 'cm³/s',
    extra: { cat, conc },
    series: lin(10, 60, 20).map((x) => ({ x, y: +((Math.pow(2, (x - 20) / 10) * (1 + cat * 0.25) * (conc / 10))).toFixed(3) })),
  };
};

const combustion: ModelFn = (t) => ({
  y: +Math.min(100, t * 1.7).toFixed(1),
  expected: null, // saturation curve — curve-checked
  unitY: '% clouding',
  extra: {},
  series: lin(5, 60, 20).map((x) => ({ x, y: +Math.min(100, x * 1.7).toFixed(2) })),
});

const pHModel: ModelFn = (vol, c) => {
  const c0 = num(c.c0, 0.1);
  // acid titration: neutralisation at 20 cm³, pH rises steeply after the
  // equivalence point until the base excess dominates.
  const excessH = c0 * (20 - vol) / (20 + vol);
  const excessOH = c0 * (vol - 20) / (20 + vol);
  const pH = vol <= 20 ? -Math.log10(Math.max(excessH, 1e-12)) : 14 + Math.log10(Math.max(excessOH, 1e-12));
  return {
    y: +Math.min(13.5, Math.max(0.5, pH)).toFixed(2),
    expected: null, // curve-checked, not slope-checked
    unitY: 'pH',
    extra: { H: +Math.max(excessH, 1e-12).toFixed(4), endpoint: 20 },
    series: lin(0, 40, 20).map((x) => {
      const h = c0 * (20 - x) / (20 + x);
      const oh = c0 * (x - 20) / (20 + x);
      const v = x <= 20 ? -Math.log10(Math.max(h, 1e-12)) : 14 + Math.log10(Math.max(oh, 1e-12));
      return { x, y: +Math.min(13.5, Math.max(0.5, v)).toFixed(3) };
    }),
  };
};

const conductivity: ModelFn = (conc, c) => {
  const V = num(c.V, 6);
  const I = conc * 100 * (V / 6);
  return {
    y: +I.toFixed(1),
    expected: null,
    unitY: 'mA',
    extra: { V, lamp: I > 5 },
    series: lin(0, 1, 21).map((x) => ({ x, y: +(x * 100).toFixed(2) })),
  };
};

const mirror: ModelFn = (u, c) => {
  const f = num(c.f, 15);
  const inv = 1 / f - 1 / u;
  const v = inv === 0 ? Infinity : 1 / inv;
  return {
    y: Number.isFinite(v) ? +v.toFixed(2) : 9999,
    expected: f,
    unitY: 'cm',
    extra: { m: +(v / u).toFixed(2), real: v > 0, f },
    series: lin(10, 60, 26).map((x) => {
      const iv = 1 / f - 1 / x;
      const vv = iv === 0 ? Infinity : Math.abs(1 / iv);
      return { x, y: Number.isFinite(vv) && vv < 400 ? +vv.toFixed(2) : null };
    }),
  };
};

const refraction: ModelFn = (i, c) => {
  const n = num(c.n, 1.5);
  const rad = (i * Math.PI) / 180;
  const sinr = Math.sin(rad) / n;
  const tir = sinr > 1;
  const r = tir ? NaN : (Math.asin(sinr) * 180) / Math.PI;
  return {
    y: tir ? 90 : +r.toFixed(2),
    expected: +n.toPrecision(4), // gradient of sin i vs sin r = n
    unitY: '°',
    extra: { tir, critical: +((Math.asin(1 / n) * 180) / Math.PI).toFixed(1), n },
    series: lin(5, 80, 30).map((x) => {
      const s = Math.sin((x * Math.PI) / 180) / n;
      return { x, y: +(s > 1 ? 90 : (Math.asin(s) * 180) / Math.PI).toFixed(2) };
    }),
  };
};

const lens: ModelFn = (u, c) => {
  // Thin-lens equation 1/v = 1/f − 1/u (object distance u > 0 on the real side).
  // u < f → v < 0 (virtual, upright, magnified); u = f → image at infinity;
  // u > f → real inverted image on the far side — same convention as `mirror`.
  const f = num(c.f, 15);
  const inv = 1 / f - 1 / u;
  const v = inv === 0 ? Infinity : 1 / inv;
  return {
    y: Number.isFinite(v) ? +v.toFixed(2) : 9999,
    expected: f,
    unitY: 'cm',
    extra: { m: +(v / u).toFixed(2), real: v > 0, f },
    series: lin(10, 80, 28).map((x) => {
      const iv = 1 / f - 1 / x;
      const vv = iv === 0 ? Infinity : Math.abs(1 / iv);
      return { x, y: Number.isFinite(vv) && vv < 400 ? +vv.toFixed(2) : null };
    }),
  };
};

const waves: ModelFn = (f, c) => {
  const v = num(c.v, 2);
  return {
    y: +(v / f).toFixed(2),
    expected: v,
    unitY: 'm',
    extra: { v, T: +(1 / f).toFixed(2) },
    series: lin(0.5, 5, 20).map((x) => ({ x, y: +(v / x).toFixed(3) })),
  };
};

const vibration: ModelFn = (l, _c) => {
  // Cantilever blade: f = (1.875²/2π)·√(EI/μ)/L²  →  f = K / L²  (L in cm).
  // For a steel hacksaw blade K ≈ 4.9×10³ cm²/s → ≈ 49 Hz at a 10 cm free length,
  // rising steeply as the free length is shortened (textbook activity 4.4).
  const K = 4900;
  const f = K / (l * l);
  return {
    y: +f.toFixed(1),
    expected: null, // inverse-square curve — curve-checked, not slope-checked
    unitY: 'Hz',
    extra: { K },
    series: lin(2, 12, 20).map((x) => ({ x, y: +(K / (x * x)).toFixed(2) })),
  };
};

const solverMap: Record<string, ModelFn> = {
  friction, moments, buoyancy, pressure, vectors, energy, pendulum: pendulumPeriod, hooke,
  ohmsLaw: ohmsLaw, ohm: ohmsLaw, resistance, circuit, staticCh, magnetism, electromagnet, induction,
  transformer, diode, transistor, electrolysis, cell, corrosion, calorimetry, expansion, enthalpy,
  photosynthesis, titration, microscope, enzyme, respiration, growth, genetics, foodtest, separation,
  diffusion, precipitation, reactivity, rate, combustion, pH: pHModel, conductivity, mirror, refraction,
  lens, waves, vibration,
};

const rungeMap: Record<string, RungeFn> = {
  friction: frictionRunge, buoyancy: buoyancyRunge, moments: momentsRunge, pressure: pressureRunge,
  vectors: vectorsRunge, energy: energyRunge,
};

/**
 * Chart/validation coordinates.  Some experiments' proofs are stated in a
 * transformed space (Snell: sin r vs sin i).  Both the live graph and the
 * proof validator consume these coordinates so they always agree.
 */
export function toChartCoords(_solverId: string, _x: number, y: number, _unitY: string) {
  return { x: _x, y };
}

/** Theory y in chart coordinates (used for curve-distance validation). */
export function theoryY(solverId: string, x: number, controls: Record<string, number | string>): number {
  return runModel(solverId, x, controls).y;
}

export function runModel(solverId: string, x: number, controls: Record<string, number | string>): ModelOutput {
  const fn = solverMap[solverId] ?? lens;
  return fn(x, controls);
}

export function getRunge(solverId: string, experiment: Experiment): RungeFn {
  const base = rungeMap[solverId];
  if (base) return base;
  // generic exponential relaxation toward the theoretical runtime value
  const m = runModel(solverId, 1, {}).expected ?? 1;
  return (t: number, y: number) => 0.35 * (m - y) + 0.05 * Math.sin(t * 3);
}

/* --------------------------- PROOF ENGINE --------------------------- */
export interface FitResult {
  slope: number | null;
  pctError: number | null;
  r2: number | null;
  proven: boolean;
  expected: number | null;
}

function r2of(pts: { x: number; y: number }[], theta: [number, number]): number {
  const mean = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  const ssTot = pts.reduce((a, p) => a + (p.y - mean) ** 2, 0) || 1e-12;
  const ssRes = pts.reduce((a, p) => a + (p.y - (theta[0] + theta[1] * p.x)) ** 2, 0);
  return Math.max(0, 1 - ssRes / ssTot);
}

/** least squares line */
export function linearFit(pts: { x: number; y: number }[]): [number, number] | null {
  const n = pts.length;
  if (n < 2) return null;
  const sx = pts.reduce((a, p) => a + p.x, 0);
  const sy = pts.reduce((a, p) => a + p.y, 0);
  const sxx = pts.reduce((a, p) => a + p.x * p.x, 0);
  const sxy = pts.reduce((a, p) => a + p.x * p.y, 0);
  const den = n * sxx - sx * sx;
  if (Math.abs(den) < 1e-12) return null;
  const slope = (n * sxy - sx * sy) / den;
  const intercept = (sy - slope * sx) / n;
  return [intercept, slope];
}

export interface FitResult {
  slope: number | null;
  pctError: number | null;
  r2: number | null;
  proven: boolean;
  expected: number | null;
  kind?: 'slope' | 'curve' | 'level' | 'threshold' | 'guide';
}

/**
 * Theory-aware proof validator.
 *
 * The proof criterion is DERIVED from each experiment's own
 * `proof_condition` text (bilingual), so the validator can never contradict
 * the curriculum statement it is testing:
 *
 *   • "straight line", "directly proportional", "gradient/slope"  → slope test
 *   • "inversely proportional"                                    → level/inverse test
 *   • "curve", "smoothly", "approaches"                           → curve-distance test
 *   • "appears only when", "exceeds Ksp"                          → threshold test
 *   • otherwise                                                   → best of the three
 */
export function evaluateProof(
  solverId: string,
  experiment: Experiment,
  readings: { x: number; y: number }[],
  controls: Record<string, number | string>,
): FitResult {
  const theory = experiment.theory_and_proof;
  const needMin = 3;
  if (readings.length < needMin) {
    return { slope: null, pctError: null, r2: null, proven: false, expected: null, kind: 'guide' };
  }

  const condEn = theory.proof_condition.en.toLowerCase();
  const condSi = theory.proof_condition.si;
  const last = runModel(solverId, readings[readings.length - 1].x, controls);
  const expected = last.expected;

  const fit = linearFit(readings);
  if (!fit) return { slope: null, pctError: null, r2: null, proven: false, expected, kind: 'guide' };
  const [b, m] = fit;
  const r2 = r2of(readings, [b, m]);

  const wantsSlope = /straight line|directly proportional|gradient|slope|linear|\u00b5R|= \u03bc/.test(condEn);
  const wantsInverse = /inversely proportional|level line|independent of/.test(condEn);
  const wantsCurve = /curve|smoothly|approaches|falls|rises with|increases with|follows/.test(condEn);
  const wantsThreshold = /only when|exceeds|appears/.test(condEn);

  // empirical slope agreement
  let pctError: number | null = null;
  if (expected != null && Math.abs(expected) > 1e-9) {
    pctError = Math.abs((m - expected) / expected) * 100;
  }

  // mean relative distance to the published theoretical curve
  const distErr =
    (readings.reduce((a, p) => {
      const theo = theoryY(solverId, p.x, controls);
      return a + (theo === 0 ? 0 : Math.abs(p.y - theo) / Math.abs(theo));
    }, 0) /
      readings.length) *
    100;

  // gradient of sin r vs sin i must equal 1/n (Snell's-law proof)
  if (solverId === 'refraction') {
    const pairs = readings
      .filter((p) => p.y < 88.5) // exclude total-internal-reflection readings
      .map((p) => ({ x: Math.sin((p.x * Math.PI) / 180), y: Math.sin((p.y * Math.PI) / 180) }));
    const sinFit = linearFit(pairs);
    const n = num(controls.n, 1.5);
    if (sinFit && pairs.length >= 3) {
      const mSin = 1 / sinFit[1]; // sin i / sin r  =  n
      const err = Math.abs((mSin - n) / n) * 100;
      const r2s = r2of(pairs, sinFit);
      return {
        slope: +mSin.toPrecision(4),
        pctError: +err.toFixed(2),
        r2: +r2s.toFixed(4),
        proven: err <= 12 && r2s >= 0.85,
        expected: +n.toPrecision(4),
        kind: 'slope',
      };
    }
  }

  const slopeOk = pctError != null && pctError <= 12 && r2 >= 0.85;
  const curveOk = distErr <= 12;
  // level test: fitted slope is negligible relative to the signal size
  const yMean = readings.reduce((a, p) => a + Math.abs(p.y), 0) / readings.length || 1;
  const levelOk = (Math.abs(m) / yMean) * 100 <= 8 && distErr <= 15;

  let proven = false;
  let kind: FitResult['kind'] = 'curve';
  if (wantsSlope && expected != null) {
    proven = slopeOk;
    kind = 'slope';
  } else if (wantsInverse) {
    proven = levelOk || curveOk;
    kind = 'level';
  } else if (wantsCurve) {
    proven = curveOk;
    kind = 'curve';
  } else if (wantsThreshold) {
    proven = distErr <= 12;
    kind = 'threshold';
  } else {
    proven = curveOk || slopeOk;
    kind = 'curve';
  }

  const reportPct = kind === 'slope' && pctError != null ? +pctError.toFixed(2) : +distErr.toFixed(2);
  return {
    slope: +m.toPrecision(4),
    pctError: reportPct,
    r2: +r2.toFixed(4),
    proven,
    expected: expected ?? (Math.abs(m) > 1e-9 ? +m.toPrecision(4) : null),
    kind,
  };
}
