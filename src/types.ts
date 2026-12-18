export type SolveMode = 'brief' | 'hint';
export type InputTab = 'scan' | 'type';
export type View = 'solver' | 'history' | 'saved' | 'settings';
export type SolutionSource = 'local' | 'ai';

export interface GivenValue {
  symbol: string;
  label: string;
  value: string;
}

export interface AnswerValue {
  display: string;
  value?: number;
  unit?: string;
}

export interface SolutionStep {
  title: string;
  detail: string;
  formula?: string;
  result?: string;
}

export interface Solution {
  id: string;
  createdAt: string;
  title: string;
  topic: string;
  questionText: string;
  mode: SolveMode;
  source: SolutionSource;
  given: GivenValue[];
  answer: AnswerValue | null;
  steps: SolutionStep[];
  why: string;
  check: string;
  caution?: string;
  hints: string[];
}

export interface SampleQuestion {
  id: string;
  topic: string;
  label: string;
  text: string;
  accent: 'green' | 'orange' | 'blue';
}

export interface ScanResult {
  text: string;
  confidence: number;
  image: string;
}

export interface AppSettings {
  autoScan: boolean;
  saveHistory: boolean;
}
