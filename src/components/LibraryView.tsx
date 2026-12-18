import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Clock3,
  EyeOff,
  History,
  Search,
  Sparkles,
  Trash2,
  WifiOff,
  X
} from 'lucide-react';
import type { Solution } from '../types';

interface LibraryViewProps {
  type: 'history' | 'saved';
  items: Solution[];
  savedIds: string[];
  onOpen: (solution: Solution) => void;
  onToggleSave: (solution: Solution) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  onNew: () => void;
}

function formatDate(value: string): string {
  const date = new Date(value);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
}

export function LibraryView({ type, items, savedIds, onOpen, onToggleSave, onDelete, onClear, onNew }: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter((item) => `${item.title} ${item.topic} ${item.questionText}`.toLowerCase().includes(normalized));
  }, [items, query]);
  const isSavedView = type === 'saved';

  return (
    <div className="library-view page-wrap">
      <header className="page-header library-header">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h1>{isSavedView ? <>Saved for <em>another look.</em></> : <>Pick up where <em>you left off.</em></>}</h1>
          <p>{isSavedView ? 'Your bookmarked explanations and hints, ready when you are.' : 'Every question you solve stays on this device, so you can revisit the reasoning.'}</p>
        </div>
        {type === 'history' && items.length > 0 && <button type="button" className="text-button clear-history-button" onClick={onClear}><Trash2 size={15} /> Clear history</button>}
      </header>

      {items.length > 0 && (
        <div className="library-toolbar">
          <label className="search-field"><Search size={18} /><span className="sr-only">Search questions</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by topic or question…" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={16} /></button>}</label>
          <span>{filtered.length} {filtered.length === 1 ? 'question' : 'questions'}</span>
        </div>
      )}

      {items.length === 0 ? (
        <section className="panel library-empty">
          <span className="library-empty-icon">{isSavedView ? <Bookmark size={30} /> : <History size={30} />}</span>
          <h2>{isSavedView ? 'No saved questions yet' : 'Your history starts here'}</h2>
          <p>{isSavedView ? 'Tap the bookmark on any explanation or hint to keep it close.' : 'Solve a question and its reasoning will appear here for easy revision.'}</p>
          <button type="button" className="button button-primary" onClick={onNew}>Solve a question <ArrowRight size={17} /></button>
        </section>
      ) : filtered.length === 0 ? (
        <section className="panel library-empty"><Search size={28} /><h2>No matching questions</h2><p>Try a different topic or a shorter search.</p><button type="button" className="text-button" onClick={() => setQuery('')}>Clear search</button></section>
      ) : (
        <div className="history-list">
          {filtered.map((item) => {
            const saved = savedIds.includes(item.id);
            return (
              <article className="panel history-card" key={item.id}>
                <button type="button" className="history-card-main" onClick={() => onOpen(item)} aria-label={`Open ${item.title}`}>
                  <div className="history-card-top"><span className="topic-chip">{item.topic}</span><span className={`history-mode ${item.mode === 'hint' ? 'hint' : ''}`}>{item.mode === 'hint' ? <><EyeOff size={12} /> Hint only</> : <><Sparkles size={12} /> Brief explanation</>}</span></div>
                  <h2>{item.title}</h2>
                  <p className="history-question">{item.questionText}</p>
                  <div className="history-answer">
                    {item.mode === 'hint' ? <span><EyeOff size={14} /> Answer hidden · {item.hints.length} progressive hints</span> : <span><small>ANSWER</small><strong>{item.answer?.display || 'Open to view explanation'}</strong></span>}
                  </div>
                  <div className="history-meta"><span><Clock3 size={13} /> {formatDate(item.createdAt)}</span><span>{item.source === 'local' ? <><WifiOff size={12} /> Offline core</> : <><Sparkles size={12} /> AI reasoning</>}</span><span className="open-label">Open <ArrowRight size={14} /></span></div>
                </button>
                <div className="history-card-actions">
                  <button type="button" className={`icon-button ${saved ? 'saved' : ''}`} onClick={() => onToggleSave(item)} aria-label={saved ? 'Remove bookmark' : 'Bookmark question'} title={saved ? 'Remove bookmark' : 'Bookmark question'}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'} /></button>
                  <button type="button" className="icon-button delete-button" onClick={() => onDelete(item.id)} aria-label="Delete from history" title="Delete from history"><Trash2 size={16} /></button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
