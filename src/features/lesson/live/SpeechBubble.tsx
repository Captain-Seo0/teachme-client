import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, fontFamily, spacing } from '@/theme';
import type { SessionQuestion } from '@/types/lesson';

import type { StudentMood } from './ClassroomStage';

// Figma "수업 진행중": white bubble with an ink outline and a tail pointing at the student.
// The bubble grows with its text (min/max width), so short lines stay round and long
// questions wrap into a few centred lines. A new question first shows "선생님 저 질문 있어요!",
// then opens up to the question itself (tap toggles back).
const MIN_WIDTH = 150;
const MAX_WIDTH = 268;
const OPEN_DELAY_MS = 1600;
const BORDER = 2;
const TAIL = { width: 24, height: 18, left: 34 };
const INK = colors.green[900];

type Props = {
  mood: StudentMood;
  question: SessionQuestion | null;
  /** Reaction line for `understood`. */
  reaction?: string | null;
};

export function SpeechBubble({ mood, question, reaction }: Props) {
  const appear = useRef(new Animated.Value(0)).current;
  const visible = mood !== 'listening';
  const id = question?.id ?? null;

  // The intro ("선생님 저 질문 있어요!") plays once per question id. Re-renders, a reaction in between
  // or a re-ask (same id, new text) never restart it, so the bubble cannot flash back to the intro.
  const [openedId, setOpenedId] = useState<string | null>(null);
  /** The user tapped an open question to fold it back to the intro line. */
  const [folded, setFolded] = useState(false);
  const opened = id !== null && openedId === id;

  useEffect(() => {
    setFolded(false);
    if (mood !== 'asking' || id === null || openedId === id) return;
    const t = setTimeout(() => setOpenedId(id), OPEN_DELAY_MS);
    return () => clearTimeout(t);
  }, [mood, id, openedId]);

  const expanded = opened && !folded;

  useEffect(() => {
    Animated.spring(appear, { toValue: visible ? 1 : 0, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [visible, appear]);

  const showQuestion = mood === 'asking' && expanded && !!question;

  let body;
  if (mood === 'thinking') body = <ThinkingDots />;
  else if (mood === 'understood') body = <Text style={styles.headline}>{reaction || '아하!\n이해했어요'}</Text>;
  else if (showQuestion)
    body = (
      <Text style={[styles.question, question.text.length > 70 && styles.questionLong]} numberOfLines={7}>
        {question.text}
      </Text>
    );
  else body = <Text style={styles.headline}>{'선생님 저\n질문 있어요!'}</Text>;

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityLiveRegion="polite"
      style={{
        opacity: appear,
        transform: [
          { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
          { scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
        ],
      }}
    >
      <Pressable
        disabled={mood !== 'asking' || !question}
        onPress={() => (opened ? setFolded((v) => !v) : setOpenedId(id))}
        accessibilityRole="button"
        accessibilityLabel={showQuestion ? question.text : '질문 보기'}
      >
        <View style={styles.bubble}>{body}</View>
        <View style={styles.tail} pointerEvents="none">
          <Svg width={TAIL.width} height={TAIL.height} viewBox={`0 0 ${TAIL.width} ${TAIL.height}`}>
            <Path
              d={`M1 0 Q4 10 ${TAIL.width * 0.15} ${TAIL.height - 1} Q${TAIL.width * 0.6} 9 ${TAIL.width - 1} 0`}
              fill={colors.bg.surface}
              stroke={INK}
              strokeWidth={BORDER}
              strokeLinejoin="round"
            />
          </Svg>
          {/* Hides the bubble's outline where the tail joins it */}
          <View style={styles.tailJoin} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

function ThinkingDots() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 3, duration: 1200, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View style={styles.dots} accessibilityLabel="생각 중">
      {[0, 1, 2].map((i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            {
              opacity: v.interpolate({ inputRange: [i, i + 0.5, i + 1, 3], outputRange: [0.25, 1, 0.25, 0.25], extrapolate: 'clamp' }),
              transform: [{ translateY: v.interpolate({ inputRange: [i, i + 0.5, i + 1, 3], outputRange: [0, -3, 0, 0], extrapolate: 'clamp' }) }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    minWidth: MIN_WIDTH,
    maxWidth: MAX_WIDTH,
    minHeight: 72,
    borderRadius: 36,
    borderWidth: BORDER,
    borderColor: INK,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[20] + 2,
    paddingVertical: spacing[16],
  },
  headline: { fontFamily: fontFamily.body.bold, fontSize: 19, lineHeight: 24, color: INK, textAlign: 'center' },
  question: { fontFamily: fontFamily.body.medium, fontSize: 15, lineHeight: 22, color: INK, textAlign: 'center' },
  questionLong: { fontSize: 14, lineHeight: 20 },
  tail: { position: 'absolute', bottom: -TAIL.height + BORDER, left: TAIL.left, width: TAIL.width, height: TAIL.height },
  tailJoin: { position: 'absolute', top: -BORDER, left: BORDER + 1, right: BORDER + 1, height: BORDER + 1, backgroundColor: colors.bg.surface },
  dots: { flexDirection: 'row', gap: spacing[8], paddingVertical: spacing[8] },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: INK },
});
