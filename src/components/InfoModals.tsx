import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  EyeOff,
  Info,
  Lightbulb,
  ListOrdered,
  ScanLine,
  Share,
  ShieldCheck,
  Smartphone,
  X
} from 'lucide-react';
import { Brand } from './Brand';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Modal({ title, onClose, children, className = '' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = [...panelRef.current.querySelectorAll<HTMLElement>('button, [href], input, summary, [tabindex]:not([tabindex="-1"])')].filter((element) => !element.hasAttribute('disabled'));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable.at(-1)!;
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      previousFocus?.focus();
    };
  }, []);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={`modal-panel ${className}`} role="dialog" aria-modal="true" aria-label={title} ref={panelRef}>
        <div className="modal-header"><h2>{title}</h2><button ref={closeRef} type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={20} /></button></div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function HowModal({ onClose, onStart }: { onClose: () => void; onStart: () => void }) {
  return (
    <Modal title="Learn the why, one question at a time" onClose={onClose} className="how-modal">
      <div className="how-brand"><Brand /><span>QUICK START</span></div>
      <p className="modal-lead">Kinetiq is a physics copilot, not an answer machine. You choose how much help you want.</p>
      <div className="how-steps">
        <div><span><Camera size={21} /></span><section><small>01 · ADD</small><h3>Scan or type</h3><p>Take a sharp, straight-on photo of one question. Review the OCR transcription and fix any symbols before solving.</p></section></div>
        <div><span><ListOrdered size={21} /></span><section><small>02 · CHOOSE</small><h3>Pick your learning mode</h3><p><strong>Brief</strong> gives the answer, steps, physical reason, and checks. <strong>Hint</strong> reveals progressive nudges without the answer.</p></section></div>
        <div><span><Lightbulb size={21} /></span><section><small>03 · UNDERSTAND</small><h3>Make the idea yours</h3><p>Follow the reasoning, test the units and signs, then try a similar question yourself.</p></section></div>
      </div>
      <div className="modal-note"><EyeOff size={19} /><p><strong>Hint mode stays honest.</strong> The final answer and worked steps are omitted until you explicitly ask for the full explanation.</p></div>
      <div className="native-explainer">
        <h3><Smartphone size={19} /> About the iPad Accessibility button</h3>
        <p>The sticky <strong>Quick scan</strong> button works inside this app on phones and tablets. A normal web app cannot place a button in iPadOS system controls or silently screenshot another app.</p>
        <ul>
          <li><strong>iPhone/iPad:</strong> use in-app Quick scan, choose an existing screenshot, or build a native extension/Shortcuts workflow with explicit user action.</li>
          <li><strong>Android:</strong> system-wide capture requires a native accessibility/screenshot service, consent, and platform-policy review.</li>
        </ul>
        <p className="native-doc-note"><Info size={14} /> The workspace includes <code>NATIVE_INTEGRATION.md</code> with the exact production path and limitations.</p>
      </div>
      <button type="button" className="button button-primary modal-primary" onClick={onStart}>Scan my first question <ArrowRight size={17} /></button>
    </Modal>
  );
}

export function InstallModal({ onClose, ios }: { onClose: () => void; ios: boolean }) {
  return (
    <Modal title="Install Kinetiq" onClose={onClose} className="install-modal">
      <div className="install-modal-hero"><span><Smartphone size={30} /></span><div><h3>Your physics copilot, one tap away.</h3><p>Installing creates a home-screen icon and opens Kinetiq without browser chrome.</p></div></div>
      {ios ? (
        <ol className="install-steps">
          <li><span>1</span><div><strong>Open Kinetiq in Safari</strong><p>Installation instructions are most reliable from Safari on iPhone or iPad.</p></div></li>
          <li><span>2</span><div><strong>Tap the Share button <Share size={15} /></strong><p>It looks like a square with an upward arrow in Safari’s toolbar.</p></div></li>
          <li><span>3</span><div><strong>Choose “Add to Home Screen”</strong><p>Tap Add, then open Kinetiq from your new home-screen icon.</p></div></li>
        </ol>
      ) : (
        <ol className="install-steps">
          <li><span>1</span><div><strong>Open your browser menu</strong><p>On Android, tap the three-dot menu in Chrome. On desktop, look for the install icon in the address bar.</p></div></li>
          <li><span>2</span><div><strong>Choose “Install app” or “Add to Home screen”</strong><p>The exact label depends on your browser and device.</p></div></li>
          <li><span>3</span><div><strong>Open Kinetiq from your home screen</strong><p>Your preferences and history remain in this browser’s local storage.</p></div></li>
        </ol>
      )}
      <div className="modal-note"><ShieldCheck size={19} /><p><strong>No app store account needed.</strong> This installable web app uses your browser’s local storage. Native system-wide scanning is a separate build.</p></div>
      <button type="button" className="button button-primary modal-primary" onClick={onClose}><Check size={17} /> Got it</button>
    </Modal>
  );
}

export function ConfirmModal({ title, message, confirmLabel, onConfirm, onClose }: { title: string; message: string; confirmLabel: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose} className="confirm-modal">
      <div className="confirm-icon"><ScanLine size={25} /></div>
      <p className="modal-lead">{message}</p>
      <div className="confirm-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="button" className="button danger-button" onClick={onConfirm}>{confirmLabel}</button></div>
    </Modal>
  );
}
