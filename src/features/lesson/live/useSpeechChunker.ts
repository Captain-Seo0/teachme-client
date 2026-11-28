import { RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';

import type { SpeechChunk } from '../sessionService';

// Records while the mic is on and cuts a chunk each time the user pauses after speaking.
// Each chunk goes to `sessions/turn` (STT + AI student reaction, REQ-22).
// Tune these on a real phone during the demo rehearsal.
const VOICE_DB = -42; // metering (dBFS) above this = speaking
const SILENCE_MS = 1300; // this much quiet after speech ends a chunk
const MIN_CHUNK_MS = 2500;
const MAX_CHUNK_MS = 25_000; // cut even without a pause
const POLL_MS = 150;

type Options = {
  enabled: boolean;
  /** Lesson clock in seconds (chunk start/end are stored on the server). */
  getElapsedSec: () => number;
  onChunk: (chunk: SpeechChunk) => void;
};

export function useSpeechChunker({ enabled, getElapsedSec, onChunk }: Options) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const callbacks = useRef({ getElapsedSec, onChunk });
  callbacks.current = { getElapsedSec, onChunk };

  const state = useRef({
    running: false,
    chunkStartSec: 0,
    chunkStartedAt: 0,
    lastVoiceAt: 0,
    hadVoice: false,
    timer: null as ReturnType<typeof setInterval> | null,
    /** Every recorder operation runs in this chain so start/cut/stop never overlap. */
    queue: Promise.resolve() as Promise<void>,
    cutting: false,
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
    s.hadVoice = false;
  }, [recorder]);

  const cut = useCallback(
    async (send: boolean, restart: boolean) => {
      const s = state.current;
      const endSec = callbacks.current.getElapsedSec();
      const startSec = s.chunkStartSec;
      await recorder.stop();
      const uri = recorder.uri;
      if (send && uri) callbacks.current.onChunk({ uri, startSec, endSec: Math.max(startSec, endSec) });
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
          if ((status.metering ?? -160) > VOICE_DB) {
            s.hadVoice = true;
            s.lastVoiceAt = now;
          }
          const length = now - s.chunkStartedAt;
          const paused = s.hadVoice && length > MIN_CHUNK_MS && now - s.lastVoiceAt > SILENCE_MS;
          if (paused || length > MAX_CHUNK_MS) {
            s.cutting = true;
            // A chunk without any voice is dropped.
            run(() => cut(s.hadVoice, true)).finally(() => {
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
        await cut(s.hadVoice, false);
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
