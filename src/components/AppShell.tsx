import type { ReactNode } from 'react';
import {
  Bookmark,
  Camera,
  CircleHelp,
  History,
  ScanLine,
  Settings,
  ShieldCheck,
  SquarePlus
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { View } from '../types';
import { Brand } from './Brand';

interface AppShellProps {
  view: View;
  onNavigate: (view: View) => void;
  onNew: () => void;
  onQuickScan: () => void;
  onShowHow: () => void;
  historyCount: number;
  savedCount: number;
  children: ReactNode;
}

const navigation: Array<{ id: View; label: string; icon: LucideIcon }> = [
  { id: 'solver', label: 'Solver', icon: ScanLine },
  { id: 'history', label: 'History', icon: History },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export function AppShell({ view, onNavigate, onNew, onQuickScan, onShowHow, historyCount, savedCount, children }: AppShellProps) {
  const countFor = (id: View) => id === 'history' ? historyCount : id === 'saved' ? savedCount : 0;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button type="button" className="brand-button" onClick={() => onNavigate('solver')} aria-label="Kinetiq home"><Brand /></button>
        <button type="button" className="button new-scan-button" onClick={onNew}><SquarePlus size={18} /> New question</button>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="nav-section-label">WORKSPACE</span>
          {navigation.map((item) => {
            const Icon = item.icon;
            const count = countFor(item.id);
            return (
              <button type="button" key={item.id} className={`nav-item ${view === item.id ? 'active' : ''}`} onClick={() => onNavigate(item.id)} aria-current={view === item.id ? 'page' : undefined}>
                <Icon size={19} strokeWidth={1.8} /><span>{item.label}</span>{count > 0 && <small>{count}</small>}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-spacer" />
        <button type="button" className="how-card" onClick={onShowHow}>
          <span className="how-card-icon"><CircleHelp size={19} /></span>
          <span><strong>New to Kinetiq?</strong><small>See how to get unstuck</small></span>
        </button>
        <div className="privacy-card">
          <ShieldCheck size={20} />
          <div><strong>Private by design</strong><p>Scanning happens on your device. AI is optional.</p></div>
        </div>
        <div className="sidebar-foot">KINETIQ · LEARN THE WHY</div>
      </aside>

      <header className="mobile-header">
        <button type="button" className="brand-button" onClick={() => onNavigate('solver')} aria-label="Kinetiq home"><Brand /></button>
        <div className="mobile-header-actions">
          <button type="button" className="mobile-quick-scan" onClick={onQuickScan} aria-label="Quick scan a new physics question"><Camera size={18} /><span>Quick scan</span></button>
          <button type="button" className="icon-button" onClick={onShowHow} aria-label="How Kinetiq works"><CircleHelp size={21} /></button>
        </div>
      </header>

      <main className="app-main">{children}</main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {navigation.map((item) => {
          const Icon = item.icon;
          const count = countFor(item.id);
          return (
            <button type="button" key={item.id} className={view === item.id ? 'active' : ''} onClick={() => onNavigate(item.id)} aria-current={view === item.id ? 'page' : undefined}>
              <span className="bottom-nav-icon"><Icon size={21} strokeWidth={1.8} />{count > 0 && <small>{count > 9 ? '9+' : count}</small>}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
