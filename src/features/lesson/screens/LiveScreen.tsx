import { requestRecordingPermissionsAsync } from 'expo-audio';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { STUDENT_INFO } from '@/features/onboarding/constants';
import { colors, spacing, typography } from '@/theme';

import { ClassroomStage } from '../live/ClassroomStage';
import { formatLessonTitle } from '../live/format';
import {
  EndConfirmModal,
  HEADER_HEIGHT,
  HEADER_TOP_GAP,
  HintCard,
  LessonHeader,
  LessonToolbar,
  STOP_SIZE,
  StopButton,
  Toast,
  TOOLBAR_HEIGHT,
  toolbarBottom,
  type LiveTool,
} from '../live/LiveControls';
import { MaterialSheet } from '../live/MaterialSheet';
import { MemoSheet } from '../live/MemoSheet';
import { SpeechBubble } from '../live/SpeechBubble';
import { useLiveSession } from '../live/useLiveSession';
import { useSpeechChunker } from '../live/useSpeechChunker';
import { SessionServiceError } from '../sessionService';
import { useLockSwipeBack } from '../useLockSwipeBack';

// Source: Figma "수업 진행중" + 힌트 / 마이크 on 토스트 / 연필 메모 / 수업 자료 / 수업을 끝낼까요?
// The mic records while on; every pause sends a chunk to `sessions/turn` and the AI student
// reacts in the speech bubble. Stop → confirm → `sessions/end` → lesson/end (report polling).
const BOARD_GAP = 36;
const STOP_GAP = 28;

type Panel = Exclude<LiveTool, 'mic'> | null;

export function LiveScreen() {
  useLockSwipeBack();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { lessonId, mic } = useLocalSearchParams<{ lessonId: string; mic?: string }>();
  const [micOn, setMicOn] = useState(mic === '1');
  const [panel, setPanel] = useState<Panel>(null);
  // The student only speaks up on silence while the user is teaching by voice (not writing a memo / reading).
  const s = useLiveSession(lessonId ?? '', session?.user.id, micOn && (panel === null || panel === 'hint'));
  const [hint, setHint] = useState<{ text: string | null; loading: boolean }>({ text: null, loading: false });
  const [confirmEnd, setConfirmEnd] = useState(false);

  const recording = micOn && s.phase === 'live';
  const chunker = useSpeechChunker({
    enabled: recording,
    getElapsedSec: s.getElapsedSec,
    onChunk: s.sendSpeech,
    onVoice: s.markVoice,
  });

  // "마이크 ON" when the lesson opens with the mic (REQ-20), or a hint when permission was refused.
  useEffect(() => {
    if (s.phase !== 'live') return;
    s.notify(mic === '1' ? '마이크 ON' : '마이크 권한을 허용해야 음성으로 수업할 수 있어요');
    // Only once, when the lesson becomes live.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.phase === 'live']);

  // All questions asked and answered (server state `finished`): ask the user to end.
  // Uses the Figma toast until the team designs a dedicated notice.
  useEffect(() => {
    if (s.finished) s.notify('수업이 끝났어요, 끝내기를 눌러 주세요');
    // Only when it becomes finished.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.finished]);

  // Android back opens the end confirmation instead of leaving the lesson.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (s.phase === 'live') setConfirmEnd(true);
      return true;
    });
    return () => sub.remove();
  }, [s.phase]);

  if (!lessonId) return <Redirect href="/(tabs)" />;

  if (s.phase === 'error') {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{s.error}</Text>
        <Button label="홈으로" variant="outline" onPress={() => router.replace('/(tabs)')} />
      </View>
    );
  }

  if (s.phase === 'loading' || !s.lesson?.ai_student || s.startedAt === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.green[500]} />
      </View>
    );
  }

  const student = s.lesson.ai_student;
  const studentName = STUDENT_INFO[student].name;
  const stageTop = insets.top + HEADER_TOP_GAP + HEADER_HEIGHT + BOARD_GAP;
  const barBottom = toolbarBottom(insets.bottom);
  const sheetBottom = barBottom + TOOLBAR_HEIGHT + spacing[24];

  async function onTool(tool: LiveTool) {
    if (tool === 'mic') {
      if (!micOn) {
        const { granted } = await requestRecordingPermissionsAsync().catch(() => ({ granted: false }));
        if (!granted) {
          s.notify('설정에서 마이크 권한을 허용해 주세요');
          return;
        }
      }
      s.notify(micOn ? '마이크 OFF' : '마이크 ON');
      setMicOn((v) => !v);
      return;
    }
    if (panel === 'memo') s.persistMemo();
    if (panel === tool) {
      setPanel(null);
      return;
    }
    setPanel(tool);
    if (tool === 'hint') {
      setHint({ text: null, loading: true });
      try {
        setHint({ text: await s.getHint(), loading: false });
      } catch (e) {
        setHint({ text: e instanceof SessionServiceError ? e.message : '힌트를 불러오지 못했어요.', loading: false });
      }
    }
  }

  function closePanel() {
    if (panel === 'memo') s.persistMemo();
    setPanel(null);
  }

  async function onEnd() {
    setPanel(null);
    await chunker.stop(); // the last sentence is still sent
    setMicOn(false);
    const ok = await s.end();
    setConfirmEnd(false);
    if (ok) router.replace({ pathname: '/lesson/end', params: { lessonId } });
  }

  const startedAt = new Date(s.startedAt);

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ gestureEnabled: false }} />

      <ClassroomStage
        student={student}
        top={stageTop}
        mood={s.mood}
        bubble={<SpeechBubble mood={s.mood} question={s.question} reaction={s.reaction} />}
      />
      <LessonHeader title={formatLessonTitle(startedAt, s.lesson.subject_name)} elapsed={s.elapsed} />

      {panel === 'hint' ? (
        <View style={[styles.hint, { bottom: barBottom + TOOLBAR_HEIGHT + STOP_GAP + STOP_SIZE + spacing[12] }]}>
          <HintCard text={hint.text} loading={hint.loading} onClose={closePanel} />
        </View>
      ) : null}

      <View style={[styles.bottom, { bottom: barBottom }]} pointerEvents="box-none">
        {panel === null || panel === 'hint' ? (
          <View style={styles.stop}>
            <StopButton onPress={() => setConfirmEnd(true)} />
          </View>
        ) : null}
        <LessonToolbar active={panel} micOn={micOn} onPress={onTool} disabled={s.phase !== 'live'} />
      </View>

      {panel === 'memo' ? (
        <MemoSheet
          memo={s.memo}
          onChange={s.setMemo}
          onClose={closePanel}
          subjectName={s.lesson.subject_name}
          elapsed={s.elapsed}
          top={stageTop - spacing[12]}
          bottom={sheetBottom}
        />
      ) : null}

      {panel === 'material' ? (
        <MaterialSheet
          materials={s.materials}
          top={insets.top + spacing[40]}
          bottom={barBottom + TOOLBAR_HEIGHT + spacing[16]}
          onClose={closePanel}
        />
      ) : null}

      <EndConfirmModal
        visible={confirmEnd}
        studentName={studentName}
        remaining={s.remaining}
        ending={s.phase === 'ending'}
        onContinue={() => setConfirmEnd(false)}
        onEnd={onEnd}
      />

      <Toast message={s.notice.text} toastKey={s.notice.key} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[16], backgroundColor: colors.bg.canvas, padding: spacing[24] },
  error: { ...typography.body1, color: colors.text.secondary, textAlign: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0 },
  stop: { alignItems: 'center', marginBottom: STOP_GAP },
  hint: { position: 'absolute', left: 0, right: 0 },
});
