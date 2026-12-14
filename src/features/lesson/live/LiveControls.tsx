import { BlurView } from 'expo-blur';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { ActivityIndicator, Animated, Modal, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFrame } from '@/components/AppFrame';
import { Button } from '@/components/Button';
import { useAppFrame } from '@/hooks/useAppFrame';
import { colors, fontFamily, layout, radius, shadow, spacing, typography } from '@/theme';

import { formatDuration, parseBold } from './format';
import { HelpIcon, MicIcon, NoteIcon, PencilIcon, XIcon } from './LiveIcons';

// Header, toolbar, stop button, toast, hint card and end confirm modal of the live lesson
// (Figma 수업 진행중 / 힌트 / 마이크 on 토스트 / 수업을 끝낼까요?).

const INK = colors.green[900];

// ---------------------------------------------------------------------------
// Header (REQ-36)
// ---------------------------------------------------------------------------

export const HEADER_HEIGHT = 34;
export const HEADER_TOP_GAP = spacing[24];

export function LessonHeader({ title, elapsed }: { title: string; elapsed: number }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + HEADER_TOP_GAP }]} pointerEvents="none">
      <Text style={styles.headerTitle} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.headerTime} accessibilityLabel={`경과 시간 ${formatDuration(elapsed)}`}>
        {formatDuration(elapsed)}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Toolbar (메모 · 교재 · 힌트 · 음성). The tab bar is hidden in the lesson stack (REQ-27).
// ---------------------------------------------------------------------------

export type LiveTool = 'memo' | 'material' | 'hint' | 'mic';
export const TOOLBAR_HEIGHT = 62;

const TOOLS: { key: LiveTool; label: string; Icon: ComponentType<{ color?: string }> }[] = [
  { key: 'memo', label: '연필', Icon: PencilIcon },
  { key: 'material', label: '교재', Icon: NoteIcon },
  { key: 'hint', label: '힌트', Icon: HelpIcon },
  { key: 'mic', label: '음성', Icon: MicIcon },
];

export function toolbarBottom(insetBottom: number) {
  return Math.max(insetBottom, spacing[12]) + spacing[4];
}

export function LessonToolbar({
  active,
  micOn,
  onPress,
  disabled,
}: {
  active: Exclude<LiveTool, 'mic'> | null;
  micOn: boolean;
  onPress: (tool: LiveTool) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.toolbar}>
      {TOOLS.map(({ key, label, Icon }) => {
        const on = key === 'mic' ? micOn : active === key;
        return (
          <Pressable
            key={key}
            onPress={() => onPress(key)}
            disabled={disabled}
            style={styles.tool}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={key === 'mic' ? `마이크 ${micOn ? '끄기' : '켜기'}` : label}
            accessibilityState={{ selected: on, disabled }}
          >
            {on ? <View style={styles.toolIndicator} /> : null}
            <View style={styles.toolRow}>
              <Icon color={on ? colors.green[500] : colors.text.tertiary} />
              {on ? <Text style={styles.toolLabel}>{label}</Text> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Stop button
// ---------------------------------------------------------------------------

export const STOP_SIZE = 104;

export function StopButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="수업 끝내기"
      style={({ pressed }) => [styles.stop, pressed && { backgroundColor: colors.green[600] }]}
    >
      <View style={styles.stopSquare} />
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Toast (마이크 ON, 다시 말해 주세요 …). Shows again whenever `toastKey` changes.
// ---------------------------------------------------------------------------

export function Toast({ message, toastKey }: { message: string; toastKey: number }) {
  const insets = useSafeAreaInsets();
  const op = useRef(new Animated.Value(0)).current;
  const [text, setText] = useState(message);

  useEffect(() => {
    if (!toastKey) return;
    setText(message);
    op.setValue(0);
    Animated.sequence([
      Animated.timing(op, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.delay(1500),
      Animated.timing(op, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
    // Only a new key re-triggers the toast.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toastKey]);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        { top: insets.top + HEADER_TOP_GAP - spacing[8], opacity: op, transform: [{ translateY: op.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] },
      ]}
    >
      <Text style={styles.toastText}>{text}</Text>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Hint card (REQ-34)
// ---------------------------------------------------------------------------

export function RichText({ children, style, boldStyle }: { children: string; style?: StyleProp<TextStyle>; boldStyle?: StyleProp<TextStyle> }) {
  return (
    <Text style={style}>
      {parseBold(children).map((p, i) => (
        <Text key={i} style={p.bold ? boldStyle ?? { fontFamily: fontFamily.body.bold } : undefined}>
          {p.text}
        </Text>
      ))}
    </Text>
  );
}

export function HintCard({ text, loading, onClose }: { text: string | null; loading: boolean; onClose: () => void }) {
  return (
    <View style={styles.hint} accessibilityRole="alert">
      <View style={styles.hintHead}>
        <Text style={styles.hintBulb}>💡</Text>
        <Text style={styles.hintTitle}>힌트!</Text>
        <Pressable onPress={onClose} hitSlop={10} style={styles.hintClose} accessibilityRole="button" accessibilityLabel="힌트 닫기">
          <XIcon size={14} />
        </Pressable>
      </View>
      {loading || !text ? (
        <ActivityIndicator color={colors.green[500]} style={{ marginVertical: spacing[16] }} />
      ) : (
        <RichText style={styles.hintBody}>{text}</RichText>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// End confirm modal (REQ-38)
// ---------------------------------------------------------------------------

const MODAL_MAX_WIDTH = 360;

export function EndConfirmModal({
  visible,
  studentName,
  remaining,
  ending,
  onContinue,
  onEnd,
}: {
  visible: boolean;
  studentName: string;
  remaining: number;
  ending: boolean;
  onContinue: () => void;
  onEnd: () => void;
}) {
  // The card's width comes from the app area itself, not from the modal's parent: on the mobile web view the
  // parent could be laid out wider/taller than the screen, which pushed the card down and cut it off.
  const { width: areaWidth } = useAppFrame();
  const cardWidth = Math.min(areaWidth - spacing[32] * 2, MODAL_MAX_WIDTH);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onContinue} statusBarTranslucent>
      <AppFrame modal>
        <BlurView intensity={30} tint="light" style={StyleSheet.absoluteFill} />
        <View style={styles.modalWrap}>
          <View style={[styles.modal, { width: cardWidth }]} accessibilityViewIsModal>
            <Text style={styles.modalTitle}>수업을 끝낼까요?</Text>
            <Text style={styles.modalDesc}>
              {remaining > 0
                ? `지금 끝내면 ${studentName}의 질문 ${remaining}개가 남아요.`
                : '지금까지의 수업을 저장하고 리포트를 만들어요.'}
            </Text>
            <View style={styles.modalRow}>
              <Button label="계속하기" variant="outline" size="M" onPress={onContinue} disabled={ending} style={{ flex: 1 }} />
              <Button label="끝내기" size="M" onPress={onEnd} loading={ending} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </AppFrame>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[32],
    paddingHorizontal: layout.screenMargin,
    height: undefined,
  },
  headerTitle: { ...typography.heading2, fontFamily: fontFamily.body.medium, color: colors.text.primary, flexShrink: 1 },
  headerTime: { ...typography.heading2, color: colors.text.primary, fontVariant: ['tabular-nums'] },

  toolbar: {
    flexDirection: 'row',
    height: TOOLBAR_HEIGHT,
    borderRadius: radius['3xl'],
    backgroundColor: colors.bg.surface,
    marginHorizontal: layout.screenMargin,
    paddingHorizontal: spacing[8],
    ...shadow.e2,
  },
  tool: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  toolLabel: { ...typography.subtitle, color: colors.green[500] },
  toolIndicator: {
    position: 'absolute',
    top: -2,
    width: 40,
    height: 4,
    borderRadius: radius.xs,
    backgroundColor: colors.green[500],
  },

  stop: {
    width: STOP_SIZE,
    height: STOP_SIZE,
    borderRadius: STOP_SIZE / 2,
    backgroundColor: colors.green[500],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.brand,
  },
  stopSquare: { width: 30, height: 30, borderRadius: 2, backgroundColor: colors.text.onBrand },

  toast: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: INK,
    paddingHorizontal: spacing[20],
    paddingVertical: spacing[12],
    borderRadius: radius.lg,
    zIndex: 50,
  },
  toastText: { ...typography.title2, color: colors.text.onBrand },

  hint: {
    backgroundColor: colors.bg.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing[20],
    paddingTop: spacing[16],
    paddingBottom: spacing[20],
    marginHorizontal: layout.screenMargin,
    ...shadow.e2,
  },
  hintHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing[8] },
  hintBulb: { fontSize: 18, marginRight: spacing[4] },
  hintTitle: { ...typography.heading3, color: colors.text.primary, flex: 1 },
  hintClose: {
    width: 26,
    height: 26,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintBody: { ...typography.body1, fontSize: 15, lineHeight: 25, color: colors.text.primary },

  modalWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(27, 38, 32, 0.15)',
  },
  modal: {
    backgroundColor: colors.bg.surface,
    borderRadius: radius['2xl'],
    paddingTop: spacing[32],
    paddingBottom: spacing[20],
    paddingHorizontal: spacing[20],
    alignItems: 'center',
    ...shadow.e2,
  },
  modalTitle: { ...typography.title1, color: colors.text.primary },
  modalDesc: { ...typography.body2, color: colors.text.secondary, marginTop: spacing[8], textAlign: 'center', alignSelf: 'stretch' },
  modalRow: { flexDirection: 'row', gap: spacing[8], marginTop: spacing[24], alignSelf: 'stretch' },
});
