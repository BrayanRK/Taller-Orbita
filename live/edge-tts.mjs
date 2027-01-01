import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EDGE_TTS_BIN = process.env.EDGE_TTS_BIN || (process.platform === 'win32'
  ? path.join(rootDir, '.venv', 'Scripts', 'edge-tts.exe')
  : path.join(rootDir, '.venv', 'bin', 'edge-tts'));
const FFMPEG_BIN = process.env.FFMPEG_BIN || 'ffmpeg';
export const FOX_VOICE='es-CO-SalomeNeural';
const VOICE_RE = /^[a-zA-Z]{2,3}-[a-zA-Z]{2,4}-[a-zA-Z0-9]+$/;

/**
 * Sintetiza texto con Edge TTS (desde .venv local) y lo convierte a Ogg/Opus
 * mono 48 kHz en base64. Si falla, lanza error para que el servidor muestre el texto sin voz.
 */
export async function synthesizeEdgeOgg(text, voice=FOX_VOICE) {
  const cleanText = String(text || '').trim();
  const cleanVoice = String(voice || '').trim();
  if (!cleanText) throw new Error('Texto vacío');
  if (!VOICE_RE.test(cleanVoice)) throw new Error('Voz de Edge TTS inválida');

  const tmpDir = await mkdtemp(path.join(os.tmpdir(), `orbita-edge-${randomUUID()}-`));
  const mp3File = path.join(tmpDir, 'speech.mp3');
  const oggFile = path.join(tmpDir, 'speech.ogg');
  try {
    await execFileAsync(
      EDGE_TTS_BIN,
      [`--voice=${cleanVoice}`, `--text=${cleanText}`, `--write-media=${mp3File}`],
      { timeout: 12000, maxBuffer: 5 * 1024 * 1024 }
    );
    await execFileAsync(
      FFMPEG_BIN,
      [
        '-y', '-nostdin', '-loglevel', 'error',
        '-i', mp3File,
        '-vn', '-sn', '-dn',
        '-c:a', 'libopus', '-application', 'voip', '-b:a', '48k',
        '-vbr', 'on', '-ac', '1', '-ar', '48000',
        '-map_metadata', '-1', '-f', 'ogg', oggFile,
      ],
      { timeout: 12000, maxBuffer: 5 * 1024 * 1024 }
    );
    const buf = await readFile(oggFile);
    if (!buf.length) throw new Error('Audio Ogg vacío');
    return buf.toString('base64');
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
