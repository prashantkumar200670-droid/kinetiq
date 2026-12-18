import { createWorker, PSM } from 'tesseract.js';
import type { ScanResult } from '../types';

type OcrWorker = Awaited<ReturnType<typeof createWorker>>;
export interface OcrProgress {
  status: string;
  progress: number;
}

let workerPromise: Promise<OcrWorker> | null = null;
let activeLogger: ((progress: OcrProgress) => void) | null = null;

function asset(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/$/, '')}/ocr/${path}`;
}

async function getWorker(onProgress: (progress: OcrProgress) => void): Promise<OcrWorker> {
  activeLogger = onProgress;
  if (!workerPromise) {
    workerPromise = createWorker('eng', 1, {
      workerPath: asset('worker.min.js'),
      corePath: asset(''),
      langPath: asset(''),
      workerBlobURL: false,
      gzip: true,
      logger: (message) => {
        activeLogger?.({ status: message.status, progress: message.progress });
      },
      errorHandler: (error) => {
        console.error('OCR worker error:', error);
      }
    }).then(async (worker) => {
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.AUTO,
        preserve_interword_spaces: '1',
        user_defined_dpi: '300'
      });
      return worker;
    }).catch((error) => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

export async function optimizeImage(file: File): Promise<string> {
  const isHeic = ['image/heic', 'image/heif'].includes(file.type.toLowerCase()) || /\.hei[cf]$/i.test(file.name);
  if (!file.type.startsWith('image/') && !isHeic) throw new Error('Choose an image file (JPG, PNG, WebP, or HEIC).');
  if (file.size > 10 * 1024 * 1024) throw new Error('That image is over 10 MB. Choose a smaller photo.');

  let sourceFile: Blob = file;
  if (isHeic) {
    try {
      const { default: heic2any } = await import('heic2any');
      const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
      sourceFile = Array.isArray(converted) ? converted[0] : converted;
    } catch {
      throw new Error('This HEIC photo could not be converted on your device. Export it as a JPG and try again.');
    }
  }

  let source: CanvasImageSource;
  let width: number;
  let height: number;
  let cleanup: (() => void) | null = null;
  try {
    const bitmap = await createImageBitmap(sourceFile);
    source = bitmap;
    width = bitmap.width;
    height = bitmap.height;
    cleanup = () => bitmap.close();
  } catch {
    const url = URL.createObjectURL(sourceFile);
    const image = new Image();
    image.src = url;
    await image.decode();
    source = image;
    width = image.naturalWidth;
    height = image.naturalHeight;
    cleanup = () => URL.revokeObjectURL(url);
  }

  try {
    if (!width || !height) throw new Error('The image could not be opened.');
    let scale = Math.min(1800 / width, 1800 / height);
    if (scale > 1) scale = Math.min(scale, 1.5);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is not supported in this browser.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.92);
  } finally {
    cleanup?.();
  }
}

function cleanTranscription(text: string): string {
  return text
    .replace(/\r/g, '')
    // Tesseract commonly reads a superscript ² in m/s² as ?, ′, or '.
    // Only repair it directly after a numeric acceleration value.
    .replace(/(\d+(?:\.\d+)?\s*m\/s)[?′'`](?=\s+(?:for|at|and|then|if|while|after|before)\b)/gi, '$1²')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function recognizeQuestion(image: string, onProgress: (progress: OcrProgress) => void): Promise<ScanResult> {
  onProgress({ status: 'preparing the scanner', progress: 0.02 });
  const worker = await getWorker(onProgress);
  activeLogger = onProgress;
  const result = await worker.recognize(image);
  const text = cleanTranscription(result.data.text);
  if (!text) throw new Error('No readable text was found. Try a sharper, straight-on photo or type the question.');
  return {
    text,
    confidence: result.data.confidence,
    image
  };
}

export async function terminateOcr(): Promise<void> {
  if (!workerPromise) return;
  const worker = await workerPromise;
  await worker.terminate();
  workerPromise = null;
  activeLogger = null;
}
