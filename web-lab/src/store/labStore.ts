import { create } from 'zustand';
import { runModel } from '../components/simulation-engines/models';
import dataJson from '../data/experiments_master.json';
import type { DataFile, Experiment, Lang, ProvenState, Reading } from '../lib/types';

const DATA = dataJson as unknown as DataFile;

export type ControlMap = Record<string, number | string>;

interface LabState {
  lang: Lang;
  mode: 'guided' | 'sandbox';
  activeId: string;
  step: number;
  x: number;
  y: number;
  controls: ControlMap;
  readings: Reading[];
  proven: ProvenState | null;
  cameraView: 'bench' | 'closeup' | 'top' | 'side';
  showPanel: { guide: boolean; telemetry: boolean; theory: boolean };
  fontFixturePassed: boolean;
  setLang: (l: Lang) => void;
  setMode: (m: 'guided' | 'sandbox') => void;
  setActive: (id: string) => void;
  setStep: (s: number) => void;
  setX: (x: number) => void;
  setY: (y: number) => void;
  setControl: (symbol: string, value: number | string) => void;
  record: () => void;
  clearReadings: () => void;
  setProven: (p: ProvenState | null) => void;
  setCameraView: (v: LabState['cameraView']) => void;
  togglePanel: (k: keyof LabState['showPanel']) => void;
  setFontFixture: (b: boolean) => void;
}

export const DATA_FILE = DATA;
export const EXPERIMENTS: Experiment[] = DATA.experiments;

const firstWithSolver = (kind: string) =>
  EXPERIMENTS.find((e) => e.solver.kind === kind && e.solver.id === 'ohm')?.id ??
  EXPERIMENTS.find((e) => e.solver.kind === kind)?.id ??
  EXPERIMENTS[0].id;

const initial = EXPERIMENTS.find((e) => e.id.includes('G10-CH19') && e.solver.id === 'ohm')?.id ?? firstWithSolver('FULL');

const initialX = EXPERIMENTS.find((e) => e.id === initial)?.theory_and_proof.independent_variable.min ?? 0;

export const defaultControls = (exp?: Experiment): ControlMap => {
  const out: ControlMap = {};
  exp?.theory_and_proof.controlled_variables.forEach((c) => {
    out[c.symbol] = typeof c.default === 'number' ? c.default : String(c.default ?? '');
  });
  return out;
};

export const useLab = create<LabState>((set, get) => ({
  lang: 'en',
  mode: 'sandbox',
  activeId: initial,
  step: 1,
  x: initialX,
  y: 0,
  controls: defaultControls(EXPERIMENTS.find((e) => e.id === initial)),
  readings: [],
  proven: null,
  cameraView: 'bench',
  showPanel: { guide: true, telemetry: true, theory: false },
  fontFixturePassed: false,
  setLang: (lang) => set({ lang }),
  setMode: (mode) => set({ mode }),
  setActive: (id) => {
    const exp = EXPERIMENTS.find((e) => e.id === id);
    set({
      activeId: id,
      step: 1,
      x: exp?.theory_and_proof.independent_variable.min ?? 0,
      y: 0,
      controls: defaultControls(exp),
      readings: [],
      proven: null,
    });
  },
  setStep: (step) => set({ step }),
  setX: (x) => set({ x }),
  setY: (y) => set({ y }),
  setControl: (symbol, value) =>
    set((s) => ({ controls: { ...s.controls, [symbol]: value } })),
  record: () => {
    const { x, readings, activeId, controls } = get();
    const exp = EXPERIMENTS.find((e) => e.id === activeId);
    if (!exp || exp.solver.kind === 'GUIDE') return;
    const iv = exp.theory_and_proof.independent_variable;
    const dv = exp.theory_and_proof.dependent_variable;
    // ALWAYS evaluate at record time — never trust a stale store value
    const y = runModel(exp.solver.id, x, controls).y;
    // de-duplicate: re-recording the same x replaces the previous sample
    const kept = readings.filter((r) => Math.abs(r.x - x) > 1e-9);
    set({
      y,
      readings: [
        ...kept,
        { i: kept.length + 1, x, y, xLabel: iv.symbol, yLabel: dv.symbol, ts: Date.now() },
      ].map((r, idx) => ({ ...r, i: idx + 1 })),
    });
  },
  clearReadings: () => set({ readings: [], proven: null }),
  setProven: (proven) => set({ proven }),
  setCameraView: (cameraView) => set({ cameraView }),
  togglePanel: (k) =>
    set((s) => ({ showPanel: { ...s.showPanel, [k]: !s.showPanel[k] } })),
  setFontFixture: (fontFixturePassed) => set({ fontFixturePassed }),
}));

export const activeExperiment = (): Experiment | undefined =>
  EXPERIMENTS.find((e) => e.id === useLab.getState().activeId);
