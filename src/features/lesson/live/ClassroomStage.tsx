import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';

import { ILLUSTRATIONS } from '@/features/onboarding/constants';
import { colors, layout } from '@/theme';
import type { AiStudent } from '@/types/profile';

// Same classroom as the home screen (Figma 16:798): board 187 high, full-body student 157 x 286
// whose head top sits at 100, desk 257 x 140 at 288, wood floor from 344. Offsets are from the
// stage top (the board's top edge).
export const STAGE = {
  boardHeight: 187,
  student: { width: 157, height: 286, top: 100 },
  desk: { width: 257, height: 140, top: 288 },
  floorTop: 344,
} as const;
const SHELF_HEIGHT = 14;
const NOTE = { width: 22.4, height: 23.8 };

export type StudentMood = 'listening' | 'thinking' | 'asking' | 'understood';

type Props = {
  student: AiStudent;
  /** Distance from the screen top to the board's top edge. */
  top: number;
  mood?: StudentMood;
  /** Drawn on the chalkboard (e.g. the countdown). */
  boardContent?: ReactNode;
  /** Speech bubble, positioned over the board's top-right corner. */
  bubble?: ReactNode;
  dimmed?: boolean;
};

export function ClassroomStage({ student, top, mood = 'listening', boardContent, bubble, dimmed }: Props) {
  const bob = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;

  // Idle breathing.
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);

  // A small hop when the student asks or gets it (REQ-26).
  useEffect(() => {
    if (mood !== 'asking' && mood !== 'understood') return;
    hop.setValue(0);
    Animated.sequence([
      Animated.timing(hop, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(hop, { toValue: 0, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [mood, hop]);

  const translateY = Animated.add(
    bob.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }),
    hop.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }),
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Image source={ILLUSTRATIONS.classroomFloor} resizeMode="cover" style={[styles.floor, { top: top + STAGE.floorTop }]} />

      <View style={[styles.stage, { top }]} pointerEvents="box-none">
        <View style={styles.board}>
          <View style={styles.shelf} />
          <View style={[styles.note, styles.notePink]} />
          <View style={[styles.note, styles.noteYellow]} />
          {boardContent ? <View style={styles.boardContent}>{boardContent}</View> : null}
        </View>

        <Animated.Image
          source={ILLUSTRATIONS.studentsFull[student]}
          resizeMode="contain"
          accessibilityLabel="AI 학생"
          style={[styles.student, { transform: [{ translateY }] }]}
        />
        <View style={styles.desk} />

        {bubble ? (
          <View style={styles.bubble} pointerEvents="box-none">
            {bubble}
          </View>
        ) : null}
      </View>

      {dimmed ? <View style={styles.dim} pointerEvents="none" /> : null}
    </View>
  );
}

const noteShadow = {
  shadowColor: '#000000',
  shadowOffset: { width: 1.4, height: 4.2 },
  shadowOpacity: 0.25,
  shadowRadius: 1.4,
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.illustration.woodLight },
  stage: { position: 'absolute', left: 0, right: 0, height: STAGE.desk.top + STAGE.desk.height, alignItems: 'center' },
  board: {
    position: 'absolute',
    top: 0,
    left: layout.screenMargin,
    right: layout.screenMargin,
    height: STAGE.boardHeight,
    backgroundColor: colors.illustration.board,
  },
  shelf: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: SHELF_HEIGHT,
    backgroundColor: colors.illustration.boardFrame,
  },
  boardContent: { position: 'absolute', top: 18, left: 0, right: 0, alignItems: 'center' },
  note: { position: 'absolute', width: NOTE.width, height: NOTE.height, ...noteShadow },
  notePink: { right: 52, top: 61, backgroundColor: colors.illustration.notePink },
  noteYellow: { right: 32, top: 73, backgroundColor: colors.illustration.noteYellow, transform: [{ rotate: '4.6deg' }] },
  student: { position: 'absolute', top: STAGE.student.top, width: STAGE.student.width, height: STAGE.student.height },
  desk: {
    position: 'absolute',
    top: STAGE.desk.top,
    width: STAGE.desk.width,
    height: STAGE.desk.height,
    borderRadius: 3,
    backgroundColor: colors.illustration.wood,
  },
  bubble: { position: 'absolute', top: -18, right: layout.screenMargin - 6 },
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(27, 38, 32, 0.45)' },
});
