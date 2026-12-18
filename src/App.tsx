import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FlaskConical,
  Leaf,
  Sparkles,
  X
} from 'lucide-react';
import { AppShell } from './components/AppShell';
import { CapturePanel } from './components/CapturePanel';
import type { OcrStatus } from './components/CapturePanel';
import { ConfirmModal, HowModal, InstallModal } from './components/InfoModals';
import { LibraryView } from './components/LibraryView';
import { ModePicker } from './components/ModePicker';
import { SettingsView } from './components/SettingsView';
import { SolutionView } from './components/SolutionView';
import { getAiConfig, solveWithAi } from './lib/ai';
import type { AiConfig } from './lib/ai';
import { optimizeImage, recognizeQuestion } from './lib/ocr';
import { SAMPLE_QUESTIONS } from './lib/samples';
import { OFFLINE_TOPICS, solvePhysics } from './lib/solver';
import {
  clearStoredHistory,
  loadHistory,
  loadSavedIds,
  loadSettings,
  storeHistory,
  storeSavedIds,
  storeSettings
} from './lib/storage';
import type { AppSettings, InputTab, SampleQuestion, Solution, SolveMode, View } from './types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const VIEW_LABELS: Record<View, string> = {
  solver: 'New question',
  history: 'Question history',
  saved: 'Saved questions',
  settings: 'Settings'
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function isIOSDevice(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function solutionAsText(solution: Solution, visibleHints: number): string {
  const lines = [`KINETIQ · ${solution.topic}`, solution.title, '', `Question: ${solution.questionText}`, ''];
  if (solution.mode === 'hint') {
    lines.push('HINT MODE · ANSWER HIDDEN', '');
    solution.hints.slice(0, Math.max(1, visibleHints)).forEach((hint, index) => lines.push(`Hint ${index + 1}: ${hint}`, ''));
    lines.push('Try the next step yourself before revealing more help.');
  } else {
    if (solution.answer) lines.push(`Final answer: ${solution.answer.display}`, '');
    if (solution.given.length) {
      lines.push('Known quantities:');
      solution.given.forEach((item) => lines.push(`• ${item.label} (${item.symbol}): ${item.value}`));
      lines.push('');
    }
    solution.steps.forEach((step, index) => {
      lines.push(`Step ${index + 1}: ${step.title}`, step.detail);
      if (step.formula) lines.push(`Formula: ${step.formula}`);
      if (step.result) lines.push(`Result: ${step.result}`);
      lines.push('');
    });
    if (solution.why) lines.push(`Why this happens: ${solution.why}`, '');
    if (solution.check) lines.push(`Sanity check: ${solution.check}`, '');
    if (solution.caution) lines.push(`Watch out: ${solution.caution}`);
  }
  return lines.join('\n');
}

export default function App() {
  const [view, setView] = useState<View>('solver');
  const [mode, setMode] = useState<SolveMode>('brief');
  const [inputTab, setInputTab] = useState<InputTab>('scan');
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [ocrStatus, setOcrStatus] = useState<OcrStatus>('idle');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrMessage, setOcrMessage] = useState('');
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [solution, setSolution] = useState<Solution | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [error, setError] = useState('');
  const [hintCount, setHintCount] = useState(1);
  const [history, setHistory] = useState<Solution[]>(() => loadHistory());
  const [savedIds, setSavedIds] = useState<string[]>(() => loadSavedIds());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(null);
  const [showAllSamples, setShowAllSamples] = useState(false);
  const [showHow, setShowHow] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const solutionRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => {
    storeHistory(history);
  }, [history]);
  useEffect(() => {
    storeSavedIds(savedIds);
  }, [savedIds]);
  useEffect(() => {
    storeSettings(settings);
  }, [settings]);
  useEffect(() => {
    const refreshConfig = () => {
      if (navigator.onLine) getAiConfig().then(setAiConfig).catch(() => setAiConfig(null));
    };
    refreshConfig();
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      notify('Kinetiq was installed. See you on the home screen!');
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('online', refreshConfig);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('online', refreshConfig);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [notify]);

  const scrollToSolution = () => {
    if (window.innerWidth < 1100) {
      setTimeout(() => solutionRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 120);
    }
  };

  const commitSolution = (nextSolution: Solution) => {
    setSolution(nextSolution);
    setHintCount(1);
    if (settings.saveHistory) {
      setHistory((current) => [nextSolution, ...current.filter((item) => item.id !== nextSolution.id)].slice(0, 40));
    }
    scrollToSolution();
  };

  const performOcr = async (imageData: string): Promise<string | null> => {
    setOcrStatus('reading');
    setOcrProgress(0.02);
    setOcrMessage('Preparing the on-device scanner…');
    setError('');
    try {
      const result = await recognizeQuestion(imageData, ({ status, progress }) => {
        const recognizing = status.includes('recognizing');
        setOcrProgress(recognizing ? 0.18 + progress * 0.82 : Math.min(0.17, progress * 0.17));
        setOcrMessage(
          recognizing ? 'Reading letters, numbers & symbols…' :
          status.includes('language') ? 'Loading English recognition…' :
          status.includes('initializing') ? 'Loading the offline scan engine…' :
          'Preparing text recognition…'
        );
      });
      setText(result.text);
      setOcrConfidence(result.confidence);
      setOcrStatus('ready');
      setOcrProgress(1);
      setOcrMessage('Transcription ready');
      return result.text;
    } catch (ocrError) {
      setOcrStatus('error');
      setError(errorMessage(ocrError));
      return null;
    }
  };

  const handleFile = async (file: File) => {
    setError('');
    setSolution(null);
    setInputTab('scan');
    setFileName(file.name);
    setText('');
    setOcrConfidence(null);
    setOcrStatus('reading');
    setOcrProgress(0.04);
    setOcrMessage(/\.hei[cf]$/i.test(file.name) || ['image/heic', 'image/heif'].includes(file.type.toLowerCase()) ? 'Converting your iPhone photo on this device…' : 'Preparing your image…');
    try {
      const optimized = await optimizeImage(file);
      setImage(optimized);
      if (settings.autoScan) await performOcr(optimized);
      else {
        setOcrStatus('idle');
        setOcrProgress(0);
        setOcrMessage('');
      }
    } catch (fileError) {
      setImage(null);
      setOcrStatus('error');
      setError(errorMessage(fileError));
    }
  };

  const handleSolve = async (overrideMode?: SolveMode) => {
    const activeMode = overrideMode ?? mode;
    if (isSolving || ocrStatus === 'reading') return;
    setMode(activeMode);
    setError('');
    setSolution(null);
    setHintCount(1);
    let question = text.trim();
    if (inputTab === 'scan' && image && !question) {
      const transcription = await performOcr(image);
      if (!transcription) return;
      question = transcription.trim();
    }
    if (!question) {
      setError(inputTab === 'scan' ? 'Add a question image or type the question first.' : 'Type or paste a physics question first.');
      return;
    }

    setIsSolving(true);
    let solved = false;
    try {
      const localSolution = solvePhysics(question, activeMode);
      if (localSolution) {
        commitSolution(localSolution);
        solved = true;
        return;
      }

      let config = aiConfig;
      if (!config) {
        try { config = await getAiConfig(); setAiConfig(config); } catch { config = null; }
      }
      if (config?.aiConfigured) {
        const aiSolution = await solveWithAi(question, inputTab === 'scan' ? image : null, activeMode);
        commitSolution(aiSolution);
        solved = true;
        return;
      }
      setError(`This question is outside the offline core. Edit the transcription or try a supported topic: ${OFFLINE_TOPICS.join(', ')}. Broader AI reasoning can be enabled by the app owner in Settings.`);
    } catch (solveError) {
      setError(errorMessage(solveError));
    } finally {
      setIsSolving(false);
      if (solved) scrollToSolution();
    }
  };

  const resetSolver = () => {
    setText('');
    setImage(null);
    setFileName('');
    setOcrStatus('idle');
    setOcrProgress(0);
    setOcrMessage('');
    setOcrConfidence(null);
    setSolution(null);
    setError('');
    setHintCount(1);
    setInputTab('scan');
  };

  const handleNew = () => {
    resetSolver();
    setView('solver');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickScan = () => {
    if (isSolving || ocrStatus === 'reading') {
      notify('Please wait for the current image to finish processing.');
      return;
    }
    resetSolver();
    setView('solver');
    setShowHow(false);
    setShowInstall(false);
    cameraInputRef.current?.click();
  };

  const handleModeChange = (nextMode: SolveMode) => {
    if (nextMode === mode || isSolving) return;
    setMode(nextMode);
    setHintCount(1);
    if (solution) void handleSolve(nextMode);
  };

  const handleSample = (sample: SampleQuestion) => {
    resetSolver();
    setText(sample.text);
    setInputTab('type');
    setView('solver');
    notify(`${sample.topic} example loaded. Choose a mode, then solve.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSolution = (item: Solution) => {
    setSolution(item);
    setText(item.questionText);
    setMode(item.mode);
    setInputTab('type');
    setImage(null);
    setFileName('');
    setOcrStatus('idle');
    setError('');
    setHintCount(1);
    setView('solver');
    if (window.innerWidth < 1100) scrollToSolution();
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSave = (item: Solution) => {
    const isSaved = savedIds.includes(item.id);
    setSavedIds((current) => isSaved ? current.filter((id) => id !== item.id) : [...current, item.id]);
    if (!isSaved) {
      setHistory((current) => current.some((entry) => entry.id === item.id) ? current : [item, ...current].slice(0, 40));
    }
    notify(isSaved ? 'Removed from saved questions.' : 'Saved for another look.');
  };

  const deleteHistory = (id: string) => {
    setHistory((current) => current.filter((item) => item.id !== id));
    setSavedIds((current) => current.filter((savedId) => savedId !== id));
    if (solution?.id === id) setSolution(null);
    notify('Question deleted from this device.');
  };

  const clearHistory = () => {
    setHistory([]);
    setSavedIds([]);
    setSolution(null);
    clearStoredHistory();
    setConfirmClear(false);
    notify('History and bookmarks cleared from this device.');
  };

  const copySolution = async (item: Solution) => {
    const content = solutionAsText(item, hintCount);
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    notify(item.mode === 'hint' ? 'Visible hints copied — answer still hidden.' : 'Explanation copied to your clipboard.');
  };

  const switchToBrief = () => {
    if (!solution) return;
    setMode('brief');
    void handleSolve('brief');
  };

  const refreshAi = async () => {
    try {
      const config = await getAiConfig(true);
      setAiConfig(config);
      notify(config.aiConfigured ? 'AI provider is connected.' : 'Offline core is active; no AI provider is configured.');
    } catch {
      notify('Could not refresh the provider status.');
    }
  };

  const handleInstall = async () => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    if (standalone) {
      notify('Kinetiq is already running as an installed app.');
      return;
    }
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'dismissed') notify('No problem — you can install Kinetiq whenever you’re ready.');
      setInstallPrompt(null);
      return;
    }
    setShowInstall(true);
  };

  const savedItems = history.filter((item) => savedIds.includes(item.id));
  const visibleSamples = showAllSamples ? SAMPLE_QUESTIONS : SAMPLE_QUESTIONS.slice(0, 3);
  const busy = isSolving || ocrStatus === 'reading';

  return (
    <>
      <AppShell
        view={view}
        onNavigate={setView}
        onNew={handleNew}
        onQuickScan={handleQuickScan}
        onShowHow={() => setShowHow(true)}
        historyCount={history.length}
        savedCount={savedItems.length}
      >
        <div className="desktop-topbar">
          <span>WORKSPACE <ChevronRight size={13} /> {VIEW_LABELS[view].toUpperCase()}</span>
          <div><span className="local-status"><span /> Local workspace</span><button type="button" onClick={() => setShowHow(true)}>How it works <ArrowRight size={14} /></button></div>
        </div>

        <div key={view} className="view-enter">
          {view === 'solver' && (
            <div className="solver-page page-wrap">
              <header className="solver-hero">
                <div>
                  <span className="eyebrow"><span className="eyebrow-dot" /> YOUR PHYSICS COPILOT</span>
                  <h1>Don’t just get the answer.<br /><em>Understand it.</em></h1>
                  <p>Scan a question. Get the steps, the reason, or just enough hint to keep going.</p>
                </div>
                <div className="hero-principle">
                  <span><Leaf size={21} /></span>
                  <div><small>BUILT FOR THE “OH, I GET IT” MOMENT</small><p>An answer tells you <strong>what</strong>.<br />Reasoning tells you <strong>why</strong>.</p></div>
                </div>
              </header>

              <ModePicker mode={mode} onChange={handleModeChange} disabled={busy} />

              <div className="solver-grid">
                <CapturePanel
                  mode={mode}
                  inputTab={inputTab}
                  onTabChange={(tab) => { setInputTab(tab); setError(''); setSolution(null); }}
                  text={text}
                  onTextChange={(value) => { setText(value); setError(''); setSolution(null); }}
                  image={image}
                  fileName={fileName}
                  ocrStatus={ocrStatus}
                  ocrProgress={ocrProgress}
                  ocrMessage={ocrMessage}
                  ocrConfidence={ocrConfidence}
                  isSolving={isSolving}
                  error={error}
                  onCamera={() => cameraInputRef.current?.click()}
                  onChooseFile={() => fileInputRef.current?.click()}
                  onFile={(file) => void handleFile(file)}
                  onRead={() => { if (image) void performOcr(image); }}
                  onRemoveImage={() => { setImage(null); setFileName(''); setText(''); setOcrStatus('idle'); setOcrConfidence(null); setError(''); setSolution(null); }}
                  onSolve={() => void handleSolve()}
                />
                <div ref={solutionRef} className="solution-anchor">
                  <SolutionView
                    solution={solution}
                    selectedMode={mode}
                    isSolving={isSolving}
                    hintCount={hintCount}
                    onHintCountChange={setHintCount}
                    onSwitchToBrief={switchToBrief}
                    onSave={() => { if (solution) toggleSave(solution); }}
                    isSaved={solution ? savedIds.includes(solution.id) : false}
                    onCopy={() => { if (solution) void copySolution(solution); }}
                    onNew={handleNew}
                  />
                </div>
              </div>

              <section className="samples-section">
                <div className="section-heading"><div><span className="eyebrow">A PLACE TO BEGIN</span><h2>Try a question. See the difference.</h2></div><FlaskConical size={25} strokeWidth={1.5} /></div>
                <div className="sample-grid">
                  {visibleSamples.map((sample) => (
                    <button type="button" className={`sample-card accent-${sample.accent}`} key={sample.id} onClick={() => handleSample(sample)}>
                      <span className="sample-top"><span>{sample.topic}</span><BookOpen size={17} /></span>
                      <strong>{sample.label}</strong>
                      <span className="sample-link">Try this question <ArrowRight size={15} /></span>
                    </button>
                  ))}
                </div>
                <button type="button" className="text-button samples-toggle" onClick={() => setShowAllSamples((current) => !current)}>{showAllSamples ? 'Show fewer examples' : 'Show all examples'} <ChevronRight size={15} className={showAllSamples ? 'rotate-up' : ''} /></button>
              </section>

              {history.length > 0 && (
                <section className="recent-section">
                  <div className="section-heading compact"><div><span className="eyebrow">CONTINUE LEARNING</span><h2>Recent questions</h2></div><button type="button" className="text-button" onClick={() => setView('history')}>View all <ArrowRight size={15} /></button></div>
                  <div className="recent-grid">
                    {history.slice(0, 3).map((item) => (
                      <button type="button" className="recent-card" key={item.id} onClick={() => openSolution(item)}>
                        <span className="recent-icon">{item.mode === 'hint' ? <Sparkles size={17} /> : <BookOpen size={17} />}</span>
                        <span><small>{item.topic}</small><strong>{item.title}</strong><span><Clock3 size={12} /> {new Date(item.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}</span></span>
                        <ChevronRight size={17} />
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <footer className="solver-disclaimer"><Sparkles size={13} /> Kinetiq can make mistakes. Verify important answers and always check the transcription.</footer>
            </div>
          )}

          {(view === 'history' || view === 'saved') && (
            <LibraryView
              type={view}
              items={view === 'saved' ? savedItems : history}
              savedIds={savedIds}
              onOpen={openSolution}
              onToggleSave={toggleSave}
              onDelete={deleteHistory}
              onClear={() => setConfirmClear(true)}
              onNew={handleNew}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              settings={settings}
              onChange={setSettings}
              aiConfig={aiConfig}
              onRefreshAi={() => void refreshAi()}
              onInstall={() => void handleInstall()}
              onShowHow={() => setShowHow(true)}
              onClearHistory={() => setConfirmClear(true)}
              historyCount={history.length}
            />
          )}
        </div>
      </AppShell>

      <input ref={cameraInputRef} className="native-file-input" type="file" accept="image/*" capture="environment" aria-label="Take a photo of a physics question" onChange={(event) => { const file = event.target.files?.[0]; if (file) void handleFile(file); event.target.value = ''; }} />
      <input ref={fileInputRef} className="native-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" aria-label="Choose a physics question image" onChange={(event) => { const file = event.target.files?.[0]; if (file) void handleFile(file); event.target.value = ''; }} />

      {showHow && <HowModal onClose={() => setShowHow(false)} onStart={handleQuickScan} />}
      {showInstall && <InstallModal onClose={() => setShowInstall(false)} ios={isIOSDevice()} />}
      {confirmClear && <ConfirmModal title="Clear your local workspace?" message="This permanently removes all question history and bookmarks from this browser. It cannot be undone." confirmLabel="Clear everything" onConfirm={clearHistory} onClose={() => setConfirmClear(false)} />}

      {toast && <div className="toast" role="status" aria-live="polite"><CheckCircle2 size={18} /><span>{toast}</span><button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={15} /></button></div>}
    </>
  );
}
