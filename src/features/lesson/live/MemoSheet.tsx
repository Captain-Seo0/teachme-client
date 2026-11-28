import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fontFamily, radius, spacing, typography } from '@/theme';
import type { LessonMemo, MemoStroke, StrokeColor, StrokeWidth } from '@/types/lesson';

import { formatDuration } from './format';
import { HandwritingCanvas, MEMO_LINE_COLOR, PEN_COLORS } from './HandwritingCanvas';
import { EraserIcon, KeyboardIcon, PencilIcon, UndoIcon, XIcon } from './LiveIcons';

// Figma "수업 진행중 - 연필 메모 (손글씨 / 키보드)": yellow sticky note with tape,
// ruled lines, a tab switch, pen tools (handwriting only), undo and "전체 지우기".
// The memo stays in the session while it is closed and is saved with the lesson (REQ-30).

const LINE_GAP = 34;
const HISTORY_LIMIT = 60;

type Props = {
  memo: LessonMemo;
  onChange: (memo: LessonMemo) => void;
  onClose: () => void;
  subjectName: string;
  elapsed: number;
  top: number;
  bottom: number;
};

export function MemoSheet({ memo, onChange, onClose, subjectName, elapsed, top, bottom }: Props) {
  const [color, setColor] = useState<StrokeColor>('black');
  const [width, setWidth] = useState<StrokeWidth>(2);
  const [eraser, setEraser] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const history = useRef<Pick<LessonMemo, 'strokes' | 'text'>[]>([]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const remember = () => {
    history.current.push({ strokes: memo.strokes, text: memo.text });
    if (history.current.length > HISTORY_LIMIT) history.current.shift();
  };

  const setStrokes = (strokes: MemoStroke[]) => {
    remember();
    onChange({ ...memo, strokes });
  };

  const setText = (text: string) => {
    // Record at word boundaries and deletions so undo does not go one letter at a time.
    if (/\s$/.test(text) || text.length < memo.text.length) remember();
    onChange({ ...memo, text });
  };

  const undo = () => {
    const prev = history.current.pop();
    if (prev) onChange({ ...memo, ...prev });
  };

  const clearAll = () => {
    remember();
    onChange(memo.mode === 'handwriting' ? { ...memo, strokes: [] } : { ...memo, text: '' });
  };

  const handwriting = memo.mode === 'handwriting';

  return (
    <View style={[styles.sheet, { top, bottom: keyboardHeight > 0 ? keyboardHeight + spacing[12] : bottom }]}>
      <View style={styles.tape} pointerEvents="none" />

      <View style={styles.head}>
        <Text style={styles.title}>내 메모</Text>
        <Text style={styles.meta}>
          {subjectName} · {formatDuration(elapsed)}
        </Text>
        <View style={{ flex: 1 }} />
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="메모 닫기">
          <XIcon color={colors.text.primary} size={20} />
        </Pressable>
      </View>

      <View style={styles.segment} accessibilityRole="tablist">
        {(['handwriting', 'keyboard'] as const).map((mode) => {
          const on = memo.mode === mode;
          const tint = on ? colors.text.primary : colors.text.tertiary;
          return (
            <Pressable
              key={mode}
              style={[styles.segItem, on && styles.segOn]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                if (mode === 'handwriting') Keyboard.dismiss();
                onChange({ ...memo, mode });
              }}
            >
              {mode === 'handwriting' ? <PencilIcon color={tint} size={16} /> : <KeyboardIcon color={tint} />}
              <Text style={[styles.segText, { color: tint }, on && { fontFamily: fontFamily.body.bold }]}>
                {mode === 'handwriting' ? '손글씨' : '키보드'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.paper}>
        {handwriting ? (
          <HandwritingCanvas strokes={memo.strokes} onChange={setStrokes} color={color} width={width} eraser={eraser} lineGap={LINE_GAP} />
        ) : (
          <KeyboardMemo text={memo.text} onChangeText={setText} />
        )}
      </View>

      {handwriting ? (
        <View style={styles.tools}>
          {(Object.keys(PEN_COLORS) as StrokeColor[]).map((c) => {
            const on = !eraser && color === c;
            return (
              <Pressable
                key={c}
                onPress={() => {
                  setColor(c);
                  setEraser(false);
                }}
                style={[styles.colorRing, on && { borderColor: colors.text.primary }]}
                accessibilityRole="button"
                accessibilityLabel={{ black: '검정 펜', red: '빨강 펜', blue: '파랑 펜' }[c]}
                accessibilityState={{ selected: on }}
              >
                <View style={[styles.colorDot, { backgroundColor: PEN_COLORS[c] }]} />
              </Pressable>
            );
          })}
          <View style={styles.divider} />
          {([1, 2, 3] as StrokeWidth[]).map((w) => {
            const on = !eraser && width === w;
            return (
              <Pressable
                key={w}
                onPress={() => {
                  setWidth(w);
                  setEraser(false);
                }}
                style={[styles.toolBtn, on && styles.toolBtnOn]}
                accessibilityRole="button"
                accessibilityLabel={`굵기 ${w}`}
                accessibilityState={{ selected: on }}
              >
                <View style={{ width: 2 + w * 2.5, height: 2 + w * 2.5, borderRadius: radius.full, backgroundColor: colors.text.primary }} />
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setEraser((v) => !v)}
            style={[styles.toolBtn, eraser && styles.toolBtnOn]}
            accessibilityRole="button"
            accessibilityLabel="지우개"
            accessibilityState={{ selected: eraser }}
          >
            <EraserIcon />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.footer}>
        <Pressable onPress={undo} hitSlop={10} accessibilityRole="button" accessibilityLabel="되돌리기">
          <UndoIcon />
        </Pressable>
        <Pressable onPress={clearAll} style={styles.clear} accessibilityRole="button">
          <Text style={styles.clearText}>전체 지우기</Text>
        </Pressable>
      </View>

      <View style={styles.corner} pointerEvents="none" />
    </View>
  );
}

function KeyboardMemo({ text, onChangeText }: { text: string; onChangeText: (t: string) => void }) {
  const [height, setHeight] = useState(0);
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {Array.from({ length: Math.floor(height / LINE_GAP) }, (_, i) => (
        <View key={i} pointerEvents="none" style={[styles.line, { top: (i + 1) * LINE_GAP }]} />
      ))}
      <TextInput
        value={text}
        onChangeText={onChangeText}
        multiline
        autoFocus
        maxLength={5000}
        placeholder="여기에 메모를 적어 보세요"
        placeholderTextColor={colors.text.tertiary}
        textAlignVertical="top"
        style={styles.input}
        accessibilityLabel="키보드 메모"
      />
    </View>
  );
}

const MEMO_TAPE = 'rgba(244, 242, 230, 0.85)';
const MEMO_CORNER = '#EFE18A';

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: spacing[24],
    right: spacing[24],
    backgroundColor: colors.illustration.noteYellow,
    borderRadius: radius.xs,
    paddingHorizontal: spacing[20],
    paddingTop: spacing[16],
    paddingBottom: spacing[16],
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  tape: { position: 'absolute', top: -10, left: '42%', width: 88, height: 22, backgroundColor: MEMO_TAPE, transform: [{ rotate: '2deg' }] },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  title: { ...typography.subtitle, color: colors.text.primary },
  meta: { ...typography.micro, fontFamily: fontFamily.body.regular, color: colors.text.secondary },
  segment: { flexDirection: 'row', backgroundColor: 'rgba(0, 0, 0, 0.06)', borderRadius: radius.md + 2, padding: spacing[4], marginTop: spacing[16] },
  segItem: { flex: 1, height: 36, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[4] },
  segOn: { backgroundColor: colors.bg.surface },
  segText: { ...typography.body2 },
  paper: { flex: 1, marginTop: spacing[12] },
  line: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: MEMO_LINE_COLOR },
  input: {
    flex: 1,
    ...typography.body1,
    lineHeight: LINE_GAP,
    paddingTop: Platform.OS === 'ios' ? 6 : 0,
    paddingHorizontal: spacing[4],
    color: colors.text.primary,
  },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg.surface,
    borderRadius: radius.full,
    paddingHorizontal: spacing[12],
    height: 48,
    marginTop: spacing[8],
  },
  colorRing: { width: 32, height: 32, borderRadius: radius.full, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  colorDot: { width: 22, height: 22, borderRadius: radius.full },
  divider: { width: 1, height: 20, backgroundColor: colors.border.default },
  toolBtn: { width: 30, height: 30, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  toolBtnOn: { backgroundColor: colors.neutral[300] },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing[12], paddingRight: spacing[24] },
  clear: { backgroundColor: colors.green[900], borderRadius: radius.full, paddingHorizontal: spacing[16], height: 36, justifyContent: 'center' },
  clearText: { ...typography.body2, fontFamily: fontFamily.body.bold, color: colors.text.onBrand },
  corner: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
    borderRightWidth: 34,
    borderTopWidth: 34,
    borderRightColor: 'rgba(0, 0, 0, 0.04)',
    borderTopColor: MEMO_CORNER,
  },
});
