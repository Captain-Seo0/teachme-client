import { RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';

import type { SpeechChunk } from '../sessionService';

// Records while the mic is on and cuts a chunk each time the user pauses after speaking.
// Each chunk goes to `sessions/turn` (STT + AI student reaction, REQ-22).
// Tune these on a real phone during the demo rehearsal.
const VOICE_DB = -45; // lowest voice threshold (dBFS): quiet rooms use this
/** Noisy rooms: the threshold follows the room noise (floor + margin), never above VOICE_DB_MAX. */
const VOICE_MARGIN_DB = 10;
const VOICE_DB_MAX = -25;
const NOISE_WINDOW = 40; // ≈ 6s of polls
const NOISE_MIN_SAMPLES = 20;
const NOISE_PERCENTILE = 0.2;
const VOICE_LOG_MS = 5000;
const SILENCE_MS = 1300; // this much quiet after speech ends a chunk
const MIN_CHUNK_MS = 2500;
/**
 * A chunk with less speech than this is dropped, not sent. Total time above VOICE_DB inside the chunk.
 * 500ms ≈ 3 metering polls: a cough, a click or a chair noise is shorter, a short word ("네, 맞아요") is longer.
 * The server also ignores explanations under 12 characters, so this loses nothing useful. Tune on a real phone.
 */
const MIN_VOICED_MS = 500;
const MAX_CHUNK_MS = 25_000; // cut even without a pause
const POLL_MS = 150;
/** Some devices never report metering. Then chunks are cut on a timer and always sent (the server skips silence). */
const NO_METERING_AFTER_MS = 3000;
const FIXED_CHUNK_MS = 8000;

/** Room noise floor = low percentile of recent levels; null until there are enough samples. */
function noiseFloorOf(samples: number[]): number | null {
  if (samples.length < NOISE_MIN_SAMPLES) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) * NOISE_PERCENTILE)];
}

function voiceThresholdOf(floor: number | null): number {
  if (floor === null) return VOICE_DB;
  return Math.min(VOICE_DB_MAX, Math.max(VOICE_DB, floor + VOICE_MARGIN_DB));
}

/**
 * Voice range inside the chunk's audio file, from the metering polls. The level is sampled every POLL_MS,
 * so the start moves one poll earlier and the end one poll later. Null when there was no metering or no voice.
 */
function speechRange(s: {
  metering: boolean | null;
  firstVoiceAt: number;
  lastVoiceAt: number;
  chunkStartedAt: number;
}): { startMs: number; endMs: number } | null {
  if (s.metering !== true || !s.firstVoiceAt || s.lastVoiceAt < s.firstVoiceAt) return null;
  const startMs = Math.max(0, s.firstVoiceAt - s.chunkStartedAt - POLL_MS);
  const endMs = s.lastVoiceAt - s.chunkStartedAt + POLL_MS;
  return endMs > startMs ? { startMs, endMs } : null;
}

type Options = {
  enabled: boolean;
  /** Lesson clock in seconds (chunk start/end are stored on the server). */
  getElapsedSec: () => number;
  onChunk: (chunk: SpeechChunk) => void;
  /** Called on every poll while the mic level is above the adaptive voice threshold (the user is speaking). */
  onVoice?: () => void;
};

export function useSpeechChunker({ enabled, getElapsedSec, onChunk, onVoice }: Options) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const callbacks = useRef({ getElapsedSec, onChunk, onVoice });
  callbacks.current = { getElapsedSec, onChunk, onVoice };

  const state = useRef({
    running: false,
    chunkStartSec: 0,
    chunkStartedAt: 0,
    lastVoiceAt: 0,
    /** First poll above VOICE_DB in the current chunk (0 = none yet). */
    firstVoiceAt: 0,
    hadVoice: false,
    /** Time above VOICE_DB in the current chunk (see MIN_VOICED_MS). */
    voicedMs: 0,
    lastTickAt: 0,
    /** null = not known yet, false = this device gives no metering. */
    metering: null as boolean | null,
    timer: null as ReturnType<typeof setInterval> | null,
    /** Every recorder operation runs in this chain so start/cut/stop never overlap. */
    queue: Promise.resolve() as Promise<void>,
    cutting: false,
    /** Recent metering values (ring buffer of NOISE_WINDOW) for the noise floor. */
    levels: [] as number[],
    lastLogAt: 0,
  });

  const run = useCallback((op: () => Promise<void>) => {
    const s = state.current;
    s.queue = s.queue.then(op).catch((e) => console.warn('[speech]', e));
    return s.queue;
  }, []);

  const begin = useCallback(async () => {
    const s = state.current;
    await recorder.prepareToRecordAsync();
    recorder.record();
    s.chunkStartSec = callbacks.current.getElapsedSec();
    s.chunkStartedAt = Date.now();
    s.lastVoiceAt = 0;
    s.firstVoiceAt = 0;
    s.hadVoice = false;
    s.voicedMs = 0;
    s.lastTickAt = Date.now();
  }, [recorder]);

  const cut = useCallback(
    async (send: boolean, restart: boolean) => {
      const s = state.current;
      const endSec = callbacks.current.getElapsedSec();
      const startSec = s.chunkStartSec;
      const speech = speechRange(s);
      await recorder.stop();
      const uri = recorder.uri;
      if (send && uri) {
        callbacks.current.onChunk({
          uri,
          startSec,
          endSec: Math.max(startSec, endSec),
          speechStartMs: speech?.startMs ?? null,
          speechEndMs: speech?.endMs ?? null,
        });
      }
      if (restart && s.running) await begin();
    },
    [recorder, begin],
  );

  const start = useCallback(
    () =>
      run(async () => {
        const s = state.current;
        if (s.running) return;
        s.running = true;
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await begin();
        s.timer = setInterval(() => {
          if (!s.running || s.cutting) return;
          const status = recorder.getStatus();
          if (!status.isRecording) return;
          const now = Date.now();
          const length = now - s.chunkStartedAt;
          const tickMs = Math.min(now - s.lastTickAt, POLL_MS * 3); // a stalled JS thread must not count as speech
          s.lastTickAt = now;
          if (typeof status.metering === 'number' && status.metering > -160) s.metering = true;
          else if (s.metering === null && length > NO_METERING_AFTER_MS) s.metering = false;

          if (s.metering === false) {
            // No volume information: send fixed-length chunks.
            if (length > FIXED_CHUNK_MS) {
              s.cutting = true;
              run(() => cut(true, true)).finally(() => {
                s.cutting = false;
              });
            }
            return;
          }

          const level = status.metering ?? -160;
          if (level > -160) {
            s.levels.push(level);
            if (s.levels.length > NOISE_WINDOW) s.levels.shift();
          }
          const floor = noiseFloorOf(s.levels);
          const threshold = voiceThresholdOf(floor);
          if (__DEV__ && now - s.lastLogAt > VOICE_LOG_MS) {
            s.lastLogAt = now;
            console.log(`[voice] floor=${floor === null ? 'n/a' : floor.toFixed(1)} threshold=${threshold.toFixed(1)}`);
          }

          if (level > threshold) {
            s.hadVoice = true;
            if (!s.firstVoiceAt) s.firstVoiceAt = now;
            s.lastVoiceAt = now;
            s.voicedMs += tickMs;
            callbacks.current.onVoice?.();
          }
          const paused = s.hadVoice && length > MIN_CHUNK_MS && now - s.lastVoiceAt > SILENCE_MS;
          if (paused || length > MAX_CHUNK_MS) {
            s.cutting = true;
            // A chunk with (almost) no voice is dropped; the mic and the lesson clock keep running.
            run(() => cut(s.voicedMs >= MIN_VOICED_MS, true)).finally(() => {
              s.cutting = false;
            });
          }
        }, POLL_MS);
      }),
    [run, begin, cut, recorder],
  );

  /** Stops recording and sends what was said so far. Resolves after the last chunk is handed to onChunk. */
  const stop = useCallback(
    () =>
      run(async () => {
        const s = state.current;
        if (!s.running) return;
        s.running = false;
        if (s.timer) clearInterval(s.timer);
        s.timer = null;
        await cut(s.voicedMs >= MIN_VOICED_MS || s.metering === false, false);
        await setAudioModeAsync({ allowsRecording: false });
      }),
    [run, cut],
  );

  useEffect(() => {
    if (enabled) start();
    else stop();
  }, [enabled, start, stop]);

  useEffect(() => () => void stop(), [stop]);

  return { stop };
}
