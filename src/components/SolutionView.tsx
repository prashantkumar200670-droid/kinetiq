import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  EyeOff,
  Lightbulb,
  LoaderCircle,
  LockKeyhole,
  Plus,
  ShieldCheck,
  Sparkles,
  WifiOff
} from 'lucide-react';
import type { Solution, SolveMode } from '../types';

interface SolutionViewProps {
  solution: Solution | null;
  selectedMode: SolveMode;
  isSolving: boolean;
  hintCount: number;
  onHintCountChange: (count: number) => void;
  onSwitchToBrief: () => void;
  onSave: () => void;
  isSaved: boolean;
  onCopy: () => void;
  onNew: () => void;
}

function EmptyArtwork() {
  return (
    <div className="empty-artwork" aria-hidden="true">
      <div className="orbit orbit-one"><span /></div>
      <div className="orbit orbit-two"><span /></div>
      <div className="empty-core"><Sparkles size={27} strokeWidth={1.6} /></div>
      <span className="floating-formula formula-one">F = ma</span>
      <span className="floating-formula formula-two">E = ½mv²</span>
      <span className="floating-formula formula-three">v = fλ</span>
    </div>
  );
}

function SourceBadge({ solution }: { solution: Solution }) {
  return solution.source === 'local' ? (
    <span className="source-badge"><WifiOff size={12} /> Offline core</span>
  ) : (
    <span className="source-badge ai"><Sparkles size={12} /> AI reasoning</span>
  );
}

export function SolutionView({
  solution,
  selectedMode,
  isSolving,
  hintCount,
  onHintCountChange,
  onSwitchToBrief,
  onSave,
  isSaved,
  onCopy,
  onNew
}: SolutionViewProps) {
  if (isSolving && !solution) {
    return (
      <section className="panel solution-panel solution-loading" aria-live="polite" aria-busy="true">
        <div className="panel-heading"><div><span className="step-kicker">STEP 02</span><h2>Building your explanation</h2></div></div>
        <div className="loading-orbit"><LoaderCircle className="spin" size={30} /></div>
        <h3>Thinking through the physics…</h3>
        <p>Finding the relationships that connect what you know to what you need.</p>
        <div className="loading-checklist">
          <span><Check size={14} /> Identifying known quantities</span>
          <span><LoaderCircle className="spin" size={14} /> Choosing a governing relationship</span>
          <span className="muted"><LockKeyhole size={14} /> Checking units and signs</span>
        </div>
      </section>
    );
  }

  if (!solution) {
    return (
      <section className="panel solution-panel solution-empty" aria-labelledby="solution-empty-title">
        <div className="panel-heading"><div><span className="step-kicker">STEP 02</span><h2>Your learning path</h2></div><span className="mode-mini-label">{selectedMode === 'brief' ? 'BRIEF MODE' : 'HINT MODE'}</span></div>
        <EmptyArtwork />
        <h3 id="solution-empty-title">Reasoning, not just results.</h3>
        <p>Add a question and Kinetiq will turn it into a clear path from what you know to what you need.</p>
        <div className="empty-features">
          <div><span><CheckCircle2 size={17} /></span><p><strong>Step-by-step logic</strong><small>See which relationship to use and why.</small></p></div>
          <div><span><Lightbulb size={17} /></span><p><strong>The concept behind it</strong><small>Understand the physical reason, not only the algebra.</small></p></div>
          <div><span><ShieldCheck size={17} /></span><p><strong>A quick sanity check</strong><small>Catch unit, sign, and limiting-case mistakes.</small></p></div>
        </div>
        <div className={`empty-mode-note ${selectedMode === 'hint' ? 'hint' : ''}`}>
          {selectedMode === 'hint' ? <EyeOff size={16} /> : <Sparkles size={16} />}
          <span>{selectedMode === 'hint' ? 'Hint mode is on. The final answer and worked steps stay hidden.' : 'Brief mode is on. You’ll get the answer with a complete explanation.'}</span>
        </div>
      </section>
    );
  }

  const isHint = solution.mode === 'hint';
  const visibleHints = Math.max(1, Math.min(hintCount, solution.hints.length));

  return (
    <section className={`panel solution-panel solution-result ${isHint ? 'hint-result' : ''}`} aria-live="polite" aria-labelledby="solution-title">
      <div className="panel-heading solution-heading">
        <div><span className="step-kicker">STEP 02</span><h2>{isHint ? 'Your hints' : 'Your explanation'}</h2></div>
        <div className="solution-actions">
          <SourceBadge solution={solution} />
          <button type="button" className={`icon-button ${isSaved ? 'saved' : ''}`} onClick={onSave} aria-label={isSaved ? 'Remove from saved' : 'Save solution'} title={isSaved ? 'Remove from saved' : 'Save solution'}><Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} /></button>
          <button type="button" className="icon-button" onClick={onCopy} aria-label="Copy to clipboard" title="Copy to clipboard"><Copy size={17} /></button>
        </div>
      </div>

      <div className="solution-question">
        <div className="topic-row"><span className="topic-chip">{solution.topic}</span>{isHint && <span className="answer-hidden-badge"><EyeOff size={12} /> Answer hidden</span>}</div>
        <h3 id="solution-title">{solution.title}</h3>
        <details className="question-details">
          <summary>View original question</summary>
          <p>{solution.questionText}</p>
        </details>
      </div>

      {isHint ? (
        <div className="hint-content">
          {solution.given.length > 0 && (
            <div className="given-block hint-given">
              <h4>Your starting point</h4>
              <div className="given-grid">{solution.given.map((item, index) => <div className="given-item" key={`${item.symbol}-${index}`}><span>{item.symbol}</span><p><small>{item.label}</small><strong>{item.value}</strong></p></div>)}</div>
            </div>
          )}
          <div className="hint-intro"><Lightbulb size={19} /><p>Try each step yourself before revealing the next nudge.</p></div>
          <div className="hint-list">
            {solution.hints.slice(0, visibleHints).map((hint, index) => (
              <div className={`hint-item ${index === visibleHints - 1 ? 'latest' : ''}`} key={index}>
                <span className="hint-number">{index + 1}</span>
                <div><small>{index === 0 ? 'FIND YOUR FOOTING' : index === 1 ? 'CHOOSE THE RELATIONSHIP' : 'MAKE THE NEXT MOVE'}</small><p>{hint}</p></div>
              </div>
            ))}
            {visibleHints < solution.hints.length && <div className="hint-locked"><LockKeyhole size={15} /><span>Next hint locked — give the current one a try first.</span></div>}
          </div>
          {visibleHints < solution.hints.length ? (
            <button type="button" className="button hint-next-button" onClick={() => onHintCountChange(visibleHints + 1)}>Reveal next hint <ArrowRight size={17} /></button>
          ) : (
            <div className="hint-complete"><CheckCircle2 size={19} /><div><strong>That’s all the help you need.</strong><span>Now try the calculation yourself. You’ve got this.</span></div></div>
          )}
          <button type="button" className="text-button stuck-button" onClick={onSwitchToBrief}>I’m stuck — show the full explanation <ArrowRight size={15} /></button>
        </div>
      ) : (
        <div className="brief-content">
          {solution.answer && (
            <div className="answer-card">
              <div><span>FINAL ANSWER</span><strong>{solution.answer.display}</strong></div>
              <span className="answer-check"><Check size={25} strokeWidth={2.4} /></span>
            </div>
          )}

          {solution.given.length > 0 && (
            <div className="given-block">
              <h4>What we know</h4>
              <div className="given-grid">{solution.given.map((item, index) => <div className="given-item" key={`${item.symbol}-${index}`}><span>{item.symbol}</span><p><small>{item.label}</small><strong>{item.value}</strong></p></div>)}</div>
            </div>
          )}

          <div className="steps-block">
            <h4>Follow the reasoning</h4>
            <div className="steps-timeline">
              {solution.steps.map((step, index) => (
                <article className="solution-step" key={index}>
                  <span className="step-number">{index + 1}</span>
                  <div className="step-content">
                    <h5>{step.title}</h5>
                    <p>{step.detail}</p>
                    {step.formula && <div className="formula-box"><span>RELATIONSHIP</span><code>{step.formula}</code></div>}
                    {step.result && <div className="step-result"><ArrowRight size={14} /><code>{step.result}</code></div>}
                  </div>
                </article>
              ))}
            </div>
          </div>

          {solution.why && <div className="why-card"><span className="why-icon"><Lightbulb size={21} /></span><div><h4>Why this happens</h4><p>{solution.why}</p></div></div>}
          {solution.check && <div className="check-card"><ShieldCheck size={20} /><div><h4>Quick sanity check</h4><p>{solution.check}</p></div></div>}
          {solution.caution && <div className="caution-card"><AlertTriangle size={19} /><div><h4>Watch out</h4><p>{solution.caution}</p></div></div>}
        </div>
      )}

      <div className="solution-footer">
        <button type="button" className="button button-secondary" onClick={onSave}><Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />{isSaved ? 'Saved' : 'Save for later'}</button>
        <button type="button" className="button button-ghost" onClick={onNew}><Plus size={16} /> New question</button>
      </div>
    </section>
  );
}
