import { useState } from 'react';
import type { DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileImage,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  ScanLine,
  Sparkles,
  Type,
  X
} from 'lucide-react';
import type { InputTab, SolveMode } from '../types';

export type OcrStatus = 'idle' | 'reading' | 'ready' | 'error';

interface CapturePanelProps {
  mode: SolveMode;
  inputTab: InputTab;
  onTabChange: (tab: InputTab) => void;
  text: string;
  onTextChange: (text: string) => void;
  image: string | null;
  fileName: string;
  ocrStatus: OcrStatus;
  ocrProgress: number;
  ocrMessage: string;
  ocrConfidence: number | null;
  isSolving: boolean;
  error: string;
  onCamera: () => void;
  onChooseFile: () => void;
  onFile: (file: File) => void;
  onRead: () => void;
  onRemoveImage: () => void;
  onSolve: () => void;
}

function ScanArtwork() {
  return (
    <svg className="scan-artwork" viewBox="0 0 190 138" fill="none" aria-hidden="true">
      <rect x="45" y="12" width="105" height="116" rx="10" fill="white" stroke="#C9D4CC" strokeWidth="2" />
      <rect x="59" y="29" width="46" height="7" rx="3.5" fill="#173F35" />
      <rect x="59" y="46" width="76" height="5" rx="2.5" fill="#DCE4DE" />
      <rect x="59" y="58" width="64" height="5" rx="2.5" fill="#DCE4DE" />
      <rect x="59" y="82" width="76" height="5" rx="2.5" fill="#DCE4DE" />
      <rect x="59" y="94" width="52" height="5" rx="2.5" fill="#DCE4DE" />
      <path d="M65 74h19l8-12 10 20 8-8h14" stroke="#E86F51" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M31 42V25c0-4 3-7 7-7h17M140 18h17c4 0 7 3 7 7v17M164 99v17c0 4-3 7-7 7h-17M55 123H38c-4 0-7-3-7-7V99" stroke="#173F35" strokeWidth="4" strokeLinecap="round" />
      <rect x="29" y="66" width="137" height="4" rx="2" fill="#E86F51" />
      <rect x="29" y="66" width="137" height="14" fill="url(#scanGlow)" opacity=".22" />
      <circle cx="151" cy="108" r="21" fill="#173F35" />
      <path d="M143 108l6 6 11-13" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <defs>
        <linearGradient id="scanGlow" x1="29" y1="66" x2="29" y2="80" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E86F51" />
          <stop offset="1" stopColor="#E86F51" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CapturePanel({
  mode,
  inputTab,
  onTabChange,
  text,
  onTextChange,
  image,
  fileName,
  ocrStatus,
  ocrProgress,
  ocrMessage,
  ocrConfidence,
  isSolving,
  error,
  onCamera,
  onChooseFile,
  onFile,
  onRead,
  onRemoveImage,
  onSolve
}: CapturePanelProps) {
  const [dragging, setDragging] = useState(false);
  const busy = isSolving || ocrStatus === 'reading';

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };

  return (
    <section className="panel capture-panel" aria-labelledby="capture-title">
      <div className="panel-heading">
        <div>
          <span className="step-kicker">STEP 01</span>
          <h2 id="capture-title">Add your question</h2>
        </div>
        <div className="input-tabs" role="tablist" aria-label="Question input method">
          <button type="button" role="tab" aria-selected={inputTab === 'scan'} className={inputTab === 'scan' ? 'active' : ''} onClick={() => onTabChange('scan')} disabled={busy}>
            <ScanLine size={15} /> Scan
          </button>
          <button type="button" role="tab" aria-selected={inputTab === 'type'} className={inputTab === 'type' ? 'active' : ''} onClick={() => onTabChange('type')} disabled={busy}>
            <Type size={15} /> Type
          </button>
        </div>
      </div>

      {inputTab === 'scan' ? (
        <div className="scan-tab" role="tabpanel">
          {!image ? (
            <div
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              {ocrStatus === 'reading' && <div className="preparing-inline" role="status"><LoaderCircle className="spin" size={17} /><span>{ocrMessage || 'Preparing your image…'}</span></div>}
              <ScanArtwork />
              <h3>{dragging ? 'Drop it right here' : 'Scan a physics question'}</h3>
              <p>Take a clear photo of one question, or choose an image from your device.</p>
              <div className="capture-actions">
                <button type="button" className="button button-primary" onClick={onCamera} disabled={busy}>
                  <Camera size={18} /> Take photo
                </button>
                <button type="button" className="button button-secondary" onClick={onChooseFile} disabled={busy}>
                  <ImagePlus size={18} /> Choose image
                </button>
              </div>
              <span className="drop-hint">or drop an image here · JPG, PNG, WebP, HEIC · max 10 MB</span>
            </div>
          ) : (
            <div className="image-workspace">
              <div className="image-preview">
                <img src={image} alt="Uploaded physics question" />
                {ocrStatus === 'reading' && (
                  <div className="scan-overlay" aria-live="polite">
                    <div className="scan-line" />
                    <span><LoaderCircle className="spin" size={17} /> Reading your question…</span>
                  </div>
                )}
                <button type="button" className="remove-image" onClick={onRemoveImage} aria-label="Remove image" disabled={busy}><X size={17} /></button>
                <span className="image-file"><FileImage size={13} /> {fileName || 'Question image'}</span>
              </div>

              {ocrStatus === 'reading' && (
                <div className="ocr-progress" aria-live="polite">
                  <div className="ocr-progress-copy"><span>{ocrMessage || 'Preparing the on-device scanner…'}</span><strong>{Math.round(ocrProgress * 100)}%</strong></div>
                  <div className="progress-track"><span style={{ width: `${Math.max(3, ocrProgress * 100)}%` }} /></div>
                </div>
              )}

              {ocrStatus === 'ready' && (
                <div className="ocr-success">
                  <span><CheckCircle2 size={16} /> Text read on this device{ocrConfidence !== null ? ` · ${Math.round(ocrConfidence)}% confidence` : ''}</span>
                  <button type="button" onClick={onRead} disabled={busy}><RotateCcw size={14} /> Read again</button>
                </div>
              )}

              {ocrStatus === 'idle' && (
                <button type="button" className="button button-secondary read-question-button" onClick={onRead} disabled={busy}>
                  <ScanLine size={17} /> Read question from image
                </button>
              )}

              <label className="transcription-label" htmlFor="question-transcription">
                <span>Review the transcription</span>
                <span>Edit any misread symbols</span>
              </label>
              <textarea
                id="question-transcription"
                className="question-textarea scanned-text"
                value={text}
                onChange={(event) => onTextChange(event.target.value)}
                placeholder="The question text will appear here…"
                rows={5}
                disabled={ocrStatus === 'reading'}
              />
            </div>
          )}
          {!image && <div className="privacy-note"><LockKeyhole size={14} /><span>On-device OCR. Your image is not uploaded for scanning.</span></div>}
        </div>
      ) : (
        <div className="type-tab" role="tabpanel">
          <label htmlFor="typed-question" className="sr-only">Type or paste your physics question</label>
          <textarea
            id="typed-question"
            className="question-textarea typed-text"
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            placeholder={'Type or paste a physics question…\n\nExample: A car starts from rest and accelerates at 2 m/s² for 5 s. What is its final velocity?'}
            rows={9}
            disabled={busy}
            autoFocus
          />
          <div className="textarea-meta">
            <span>Include the given values, units, and what you need to find.</span>
            <span>{text.length} characters</span>
          </div>
        </div>
      )}

      {error && <div className="error-message" role="alert"><AlertCircle size={18} /><span>{error}</span></div>}

      <div className="solve-footer">
        <button
          type="button"
          className={`button solve-button ${mode === 'hint' ? 'hint-button' : ''}`}
          onClick={onSolve}
          disabled={busy || (inputTab === 'type' && !text.trim()) || (inputTab === 'scan' && !image && !text.trim())}
        >
          {busy ? <LoaderCircle className="spin" size={19} /> : mode === 'hint' ? <Sparkles size={19} /> : <ScanLine size={19} />}
          <span>{isSolving ? 'Building the reasoning…' : ocrStatus === 'reading' ? 'Reading the question…' : mode === 'hint' ? 'Give me a hint' : 'Solve step by step'}</span>
          {!busy && <ArrowRight size={18} className="solve-arrow" />}
        </button>
        <p>{inputTab === 'scan' ? 'Always check the transcription before solving.' : 'Kinetiq shows its reasoning, so you can verify every step.'}</p>
      </div>
    </section>
  );
}
