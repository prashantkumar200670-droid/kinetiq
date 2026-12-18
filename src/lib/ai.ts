import type { Solution, SolveMode } from '../types';

export interface AiConfig {
  aiConfigured: boolean;
  model: string | null;
  offline: boolean;
}

export class AiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AiRequestError';
    this.status = status;
  }
}

let configPromise: Promise<AiConfig> | null = null;

export function getAiConfig(refresh = false): Promise<AiConfig> {
  if (refresh || !configPromise) {
    configPromise = fetch('/api/config').then(async (response) => {
      if (!response.ok) throw new Error('Could not read app configuration.');
      return await response.json() as AiConfig;
    }).catch((error) => {
      configPromise = null;
      throw error;
    });
  }
  return configPromise;
}

export async function solveWithAi(text: string, image: string | null, mode: SolveMode): Promise<Solution> {
  const response = await fetch('/api/solve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, image, mode })
  });
  const payload = await response.json().catch(() => ({})) as { solution?: Solution; error?: string };
  if (!response.ok || !payload.solution) {
    throw new AiRequestError(payload.error || 'The question could not be solved. Please try again.', response.status);
  }
  return payload.solution;
}
