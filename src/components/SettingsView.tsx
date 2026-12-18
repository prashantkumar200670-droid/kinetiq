import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleHelp,
  Database,
  Download,
  History,
  Info,
  LockKeyhole,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { AiConfig } from '../lib/ai';
import type { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  aiConfig: AiConfig | null;
  onRefreshAi: () => void;
  onInstall: () => void;
  onShowHow: () => void;
  onClearHistory: () => void;
  historyCount: number;
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <button type="button" className={`toggle ${checked ? 'on' : ''}`} role="switch" aria-checked={checked} aria-label={label} onClick={onChange}><span>{checked && <Check size={12} strokeWidth={3} />}</span></button>;
}

function SettingsSection({ icon, title, description, children, className = '' }: { icon: ReactNode; title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`panel settings-section ${className}`}>
      <div className="settings-section-heading"><span>{icon}</span><div><h2>{title}</h2>{description && <p>{description}</p>}</div></div>
      {children}
    </section>
  );
}

export function SettingsView({ settings, onChange, aiConfig, onRefreshAi, onInstall, onShowHow, onClearHistory, historyCount }: SettingsViewProps) {
  return (
    <div className="settings-view page-wrap">
      <header className="page-header">
        <span className="eyebrow">PREFERENCES & PLATFORM</span>
        <h1>Make Kinetiq <em>yours.</em></h1>
        <p>Choose how you learn, install the app, and understand exactly where your data goes.</p>
      </header>

      <div className="settings-grid">
        <div className="settings-column">
          <SettingsSection icon={<ScanLine size={21} />} title="Learning preferences" description="Small changes to make solving feel natural.">
            <div className="setting-row">
              <div><strong>Read images automatically</strong><p>Start on-device OCR as soon as you choose a photo.</p></div>
              <Toggle checked={settings.autoScan} onChange={() => onChange({ ...settings, autoScan: !settings.autoScan })} label="Read images automatically" />
            </div>
            <div className="setting-row">
              <div><strong>Save new solutions to history</strong><p>Keep your latest 40 questions on this device.</p></div>
              <Toggle checked={settings.saveHistory} onChange={() => onChange({ ...settings, saveHistory: !settings.saveHistory })} label="Save new solutions to history" />
            </div>
          </SettingsSection>

          <SettingsSection icon={<Sparkles size={21} />} title="Broader AI reasoning" description="Optional, server-side, and only used when the offline core cannot solve a question.">
            <div className={`ai-status ${aiConfig?.aiConfigured ? 'connected' : ''}`}>
              <span className="status-dot" />
              <div><strong>{aiConfig?.aiConfigured ? `AI provider connected${aiConfig.model ? ` · ${aiConfig.model}` : ''}` : 'Offline core active'}</strong><p>{aiConfig?.aiConfigured ? 'Supported and broader questions can use the configured reasoning provider.' : 'Core topics work without an account. Broader questions need an app-owner API configuration.'}</p></div>
              <button type="button" className="icon-button" onClick={onRefreshAi} aria-label="Refresh AI status" title="Refresh AI status"><RefreshCw size={16} /></button>
            </div>
            <details className="owner-setup">
              <summary>App-owner setup <ChevronRight size={15} /></summary>
              <div><p>Copy <code>.env.example</code> to <code>.env</code>, add your OpenAI-compatible provider credentials, and restart the server.</p><pre>AI_API_KEY=your_server_key{'\n'}AI_BASE_URL=https://api.openai.com/v1{'\n'}AI_MODEL=gpt-4o-mini</pre><p><LockKeyhole size={13} /> The key stays on the server and is never sent to the browser.</p></div>
            </details>
            <div className="settings-info"><Info size={16} /><p>When AI is enabled, question text and the image are sent to that provider only after local solving cannot handle the question.</p></div>
          </SettingsSection>

          <SettingsSection icon={<Database size={21} />} title="Your data" description="No account, no cloud history, no advertising profile.">
            <div className="setting-row">
              <div><strong>Local question history</strong><p>{historyCount} {historyCount === 1 ? 'question' : 'questions'} stored in this browser.</p></div>
              <History size={19} className="muted-icon" />
            </div>
            <button type="button" className="text-button danger-text" onClick={onClearHistory} disabled={historyCount === 0}>Clear history and bookmarks</button>
          </SettingsSection>
        </div>

        <div className="settings-column">
          <section className="install-card">
            <span className="install-icon"><Smartphone size={27} /></span>
            <span className="eyebrow">INSTALL THE PWA</span>
            <h2>One tap away,<br />wherever you learn.</h2>
            <p>Add Kinetiq to your iPhone, iPad, or Android home screen for a full-screen, app-like experience.</p>
            <button type="button" className="button install-button" onClick={onInstall}><Download size={18} /> Install Kinetiq <ArrowRight size={17} /></button>
            <div className="install-features"><span><Check size={13} /> Home-screen icon</span><span><Check size={13} /> Safe-area support</span><span><Check size={13} /> Offline app shell</span></div>
          </section>

          <SettingsSection icon={<WifiOff size={21} />} title="Quick scan & platform limits" description="The in-app scanner is ready. System-wide capture is different.">
            <div className="platform-row"><span className="platform-icon"><ScanLine size={19} /></span><div><strong>Inside Kinetiq · Ready</strong><p>Use the sticky Quick scan button for the camera, or choose an existing screenshot.</p></div><span className="ready-pill">READY</span></div>
            <div className="platform-row"><span className="platform-icon"><Smartphone size={19} /></span><div><strong>iPhone & iPad</strong><p>iOS does not let a normal app silently screenshot other apps or add a system-wide Accessibility button. Native screen broadcast and Shortcuts have strict user-controlled limits.</p></div></div>
            <div className="platform-row"><span className="platform-icon"><ShieldCheck size={19} /></span><div><strong>Android</strong><p>A floating button or accessibility screenshot service needs a native build, explicit user permission, and Google Play policy review.</p></div></div>
            <button type="button" className="text-button platform-guide-button" onClick={onShowHow}><CircleHelp size={16} /> Platform limits & native setup <ArrowRight size={15} /></button>
          </SettingsSection>

          <div className="settings-about"><span>KINETIQ · VERSION 1.0</span><p>Built for curious minds. Always verify high-stakes answers.</p></div>
        </div>
      </div>
    </div>
  );
}
