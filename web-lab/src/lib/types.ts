export type Lang = 'en' | 'si';

export interface Bi {
  en: string;
  si: string;
}

export interface Variable {
  symbol: string;
  name_en: string;
  name_si: string;
  unit: string;
  min?: number;
  max?: number;
  step?: number;
  default?: number;
}

export interface Theory {
  scientific_law: Bi;
  mathematical_formula: string;
  independent_variable: Variable;
  dependent_variable: Variable;
  controlled_variables: Variable[];
  proof_condition: Bi;
}

export interface ApparatusItem {
  type: string;
  label_en: string;
  label_si: string;
  quantity: number;
}

export interface Step {
  step_no: number;
  instruction_en: string;
  instruction_si: string;
  required_action: string;
}

export interface Experiment {
  id: string;
  grade: number;
  part: number;
  chapter_number: number;
  activity_number: string;
  domain: Domain;
  title: Bi;
  chapter_title: Bi;
  source: { page_en: number | null; page_si: number | null; book_en: string | null; book_si: string | null };
  theory_and_proof: Theory;
  apparatus: ApparatusItem[];
  steps: Step[];
  expected_observations: Bi;
  solver: { id: string; kind: 'FULL' | 'MEDIUM' | 'GUIDE' };
}

export type Domain =
  | 'PHYSICS_MECHANICS'
  | 'PHYSICS_OPTICS'
  | 'PHYSICS_ELECTRICITY'
  | 'PHYSICS_THERMAL'
  | 'CHEMISTRY_REACTION'
  | 'CHEMISTRY_TITRATION'
  | 'CHEMISTRY_ELECTRO'
  | 'BIOLOGY_MICROSCOPY'
  | 'BIOLOGY_PHYSIOLOGY';

export interface DataFile {
  metadata: {
    curriculum: string;
    grades: number[];
    total_books_processed: number;
    total_experiments: number;
    domains: Domain[];
    tiers: Record<string, number>;
    chapters_without_numbered_activities?: Record<string, number[]>;
  };
  experiments: Experiment[];
}

export interface Reading {
  i: number; // reading index
  x: number;
  y: number;
  xLabel: string;
  yLabel: string;
  ts: number;
}

export interface ProvenState {
  proven: boolean;
  slope: number | null;
  expected: number | null;
  pctError: number | null;
  r2: number | null;
  note: Bi;
}

export interface CameraView {
  id: 'bench' | 'closeup' | 'top' | 'side';
  pos: [number, number, number];
  target: [number, number, number];
  label_en: string;
  label_si: string;
}

export const DOMAIN_META: Record<Domain, { en: string; si: string; color: string; icon: string }> = {
  PHYSICS_MECHANICS: { en: 'Mechanics', si: 'යාන්ත්‍ර විද්‍යාව', color: '#27d3c0', icon: '⚙' },
  PHYSICS_OPTICS: { en: 'Optics', si: 'ප්‍රකාශ විද්‍යාව', color: '#ffb648', icon: '◉' },
  PHYSICS_ELECTRICITY: { en: 'Electricity', si: 'විද්‍යුතය', color: '#a78bfa', icon: '⚡' },
  PHYSICS_THERMAL: { en: 'Thermal', si: 'තාපය', color: '#fb7185', icon: '🔥' },
  CHEMISTRY_REACTION: { en: 'Chemical reactions', si: 'රසායනික ප්‍රතික්‍රියා', color: '#a3e635', icon: '🧪' },
  CHEMISTRY_TITRATION: { en: 'Titration', si: 'ප්‍රමාණාත්මක විශ්ලේෂණය', color: '#f472b6', icon: '💧' },
  CHEMISTRY_ELECTRO: { en: 'Electrochemistry', si: 'විද්‍යුත් රසායනය', color: '#38bdf8', icon: '🔋' },
  BIOLOGY_MICROSCOPY: { en: 'Microscopy', si: 'ක්ෂුද්‍ර දර්ශනය', color: '#c084fc', icon: '🔬' },
  BIOLOGY_PHYSIOLOGY: { en: 'Biology', si: 'ජීව විද්‍යාව', color: '#4ade80', icon: '🌿' },
};
