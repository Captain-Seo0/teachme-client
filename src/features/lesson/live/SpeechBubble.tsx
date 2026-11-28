import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/theme';
import type { SessionQuestion } from '@/types/lesson';

import type { StudentMood } from './ClassroomStage';

// Figma "수업 진행중": white oval with an ink outline. On a new question it first shows
// "선생님 저 질문 있어요!", then opens up to the question itself (tap toggles).
const COLLAPSED_WIDTH = 170;
const EXPANDED_WIDTH = 250;
const OPEN_DELAY_MS = 1600;

type Props = {
  mood: StudentMood;
  question: SessionQuestion | null;
  /** Reaction line for `understood`. */
  reaction?: string | null;
};

export function SpeechBubble({ mood, question, reaction }: Props) {
  const [expanded, setExpanded] = useState(false);
  const appear = useRef(new Animated.Value(0)).current;
  const visible = mood !== 'listening';

  useEffect(() => {
    setExpanded(false);
    if (mood !== 'asking') return;
    const t = setTimeout(() => setExpanded(true), OPEN_DELAY_MS);
    return () => clearTimeout(t);
  }, [mood, question?.id]);

  useEffect(() => {
    Animated.spring(appear, { toValue: visible ? 1 : 0, friction: 6, useNativeDriver: true }).start();
  }, [visible, appear]);

  const wide = mood === 'asking' && expanded && !!question;

  let body;
  if (mood === 'thinking') body = <ThinkingDots />;
  else if (mood === 'understood') body = <Text style={styles.big}>{reaction || '아하!\n이해했어요'}</Text>;
  else if (wide) body = <Text style={styles.question} numberOfLines={5}>{question.text}</Text>;
  else body = <Text style={styles.big}>{'선생님 저\n질문 있어요!'}</Text>;

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityLiveRegion="polite"
      style={{
        opacity: appear,
        transform: [{ scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
      }}
    >
      <Pressable
        disabled={mood !== 'asking' || !question}
        onPress={() => setExpanded((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={wide ? question?.text : '질문 보기'}
      >
        <View style={[styles.bubble, { width: wide ? EXPANDED_WIDTH : COLLAPSED_WIDTH }]}>{body}</View>
        <View style={[styles.tail, { left: wide ? 70 : 34 }]} />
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
            { opacity: v.interpolate({ inputRange: [i, i + 0.5, i + 1, 3], outputRange: [0.25, 1, 0.25, 0.25], extrapolate: 'clamp' }) },
          ]}
        />
      ))}
    </View>
  );
}

const INK = colors.green[900];

const styles = StyleSheet.create({
  bubble: {
    minHeight: 96,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: INK,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  big: { ...typography.title1, fontSize: 19, lineHeight: 24, color: INK, textAlign: 'center' },
  question: { ...typography.subtitle, color: INK, textAlign: 'center' },
  tail: {
    position: 'absolute',
    bottom: -12,
    width: 22,
    height: 22,
    backgroundColor: colors.bg.surface,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: INK,
    transform: [{ rotate: '35deg' }, { skewX: '-20deg' }],
  },
  dots: { flexDirection: 'row', gap: 8, paddingVertical: 10 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: INK },
});
