import { Check, Lightbulb, ListOrdered } from 'lucide-react';
import type { SolveMode } from '../types';

interface ModePickerProps {
  mode: SolveMode;
  onChange: (mode: SolveMode) => void;
  disabled?: boolean;
}

export function ModePicker({ mode, onChange, disabled = false }: ModePickerProps) {
  return (
    <div className="mode-picker" role="group" aria-label="Choose how Kinetiq should help">
      <button
        type="button"
        className={`mode-card ${mode === 'brief' ? 'selected' : ''}`}
        onClick={() => onChange('brief')}
        aria-pressed={mode === 'brief'}
        disabled={disabled}
      >
        <span className="mode-icon brief"><ListOrdered size={20} strokeWidth={1.8} /></span>
        <span className="mode-copy">
          <strong>Brief explanation</strong>
          <span>Answer, clear steps & the why</span>
        </span>
        <span className="mode-check">{mode === 'brief' && <Check size={14} strokeWidth={3} />}</span>
      </button>
      <button
        type="button"
        className={`mode-card ${mode === 'hint' ? 'selected hint-selected' : ''}`}
        onClick={() => onChange('hint')}
        aria-pressed={mode === 'hint'}
        disabled={disabled}
      >
        <span className="mode-icon hint"><Lightbulb size={20} strokeWidth={1.8} /></span>
        <span className="mode-copy">
          <strong>Hint only</strong>
          <span>A useful nudge — never the answer</span>
        </span>
        <span className="mode-check">{mode === 'hint' && <Check size={14} strokeWidth={3} />}</span>
      </button>
    </div>
  );
}
