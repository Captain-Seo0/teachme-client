import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';

import { ILLUSTRATIONS } from '@/features/onboarding/constants';
import { colors, layout } from '@/theme';
import type { AiStudent } from '@/types/profile';

// Same classroom as the home screen (Figma 16:798): board 187 high, full-body student 157 x 286
// whose head top sits at 100, desk 257 x 140 at 288, wood floor from 344. Offsets are from the
// stage top (the board's top edge).
// Figma "수업 진행중" adds a framed board with pinned papers, a bookshelf and a plant on the
// lockers, the lockers band, and a desk with legs and an open book.
export const STAGE = {
  boardHeight: 187,
  student: { width: 157, height: 286, top: 100 },
  lockers: { top: 221, height: 123 },
  desk: { width: 267, top: 300, panel: 78, legs: 86 },
  floorTop: 344,
} as const;
const FRAME = 8;
const LOCKER_COLUMNS = 7;
const WOOD_LINE = 'rgba(139, 100, 56, 0.55)'; // locker / desk seams (boardFrame at 55%)
const BOOKS = [
  { color: colors.semantic.warning, height: 34 },
  { color: colors.semantic.error, height: 40 },
  { color: colors.semantic.info, height: 36 },
  { color: colors.semantic.warning, height: 30 },
  { color: colors.green[600], height: 38 },
  { color: colors.neutral[100], height: 40 },
];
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
        {/* Lockers band behind the student */}
        <View style={styles.lockers}>
          {[0, 1].map((row) => (
            <View key={row} style={styles.lockerRow}>
              {Array.from({ length: LOCKER_COLUMNS }, (_, i) => (
                <View key={i} style={styles.locker}>
                  <View style={styles.lockerHandle} />
                  <View style={styles.lockerKnob} />
                </View>
              ))}
            </View>
          ))}
        </View>
        <View style={styles.books}>
          {BOOKS.map((b, i) => (
            <View key={i} style={[styles.book, { height: b.height, backgroundColor: b.color }]} />
          ))}
        </View>
        <View style={styles.plant}>
          <View style={styles.leaves}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.leaf} />
            ))}
          </View>
          <View style={styles.pot} />
        </View>

        <View style={styles.board}>
          <View style={[styles.paper, { top: 16, width: 22, height: 34 }]}>
            <View style={styles.pin} />
          </View>
          <View style={[styles.paper, { top: 62, width: 40, height: 20 }]}>
            <View style={styles.pin} />
          </View>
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
        <View style={styles.desk}>
          <View style={styles.deskTop} />
          <View style={styles.deskPanel}>
            <View style={styles.deskSeam} />
          </View>
          <View style={styles.deskLegs}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={styles.deskLeg} />
            ))}
          </View>
          <View style={styles.book3d}>
            <View style={[styles.bookPage, { borderRightWidth: 1.5 }]}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={styles.bookLine} />
              ))}
              <View style={styles.bookPic} />
            </View>
            <View style={[styles.bookPage, { alignItems: 'flex-end' }]}>
              <View style={styles.bookMark} />
            </View>
          </View>
        </View>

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
  stage: { position: 'absolute', left: 0, right: 0, height: STAGE.desk.top + 16 + STAGE.desk.panel + STAGE.desk.legs, alignItems: 'center' },
  board: {
    position: 'absolute',
    top: 0,
    left: layout.screenMargin + 20,
    right: layout.screenMargin + 20,
    height: STAGE.boardHeight - 30,
    backgroundColor: colors.illustration.board,
    borderWidth: FRAME,
    borderColor: colors.illustration.boardFrame,
    borderRadius: 4,
  },
  paper: { position: 'absolute', left: 14, backgroundColor: colors.bg.surface },
  pin: { position: 'absolute', top: 3, alignSelf: 'center', width: 4, height: 4, borderRadius: 2, backgroundColor: colors.semantic.error },
  lockers: {
    position: 'absolute',
    top: STAGE.lockers.top,
    left: 0,
    right: 0,
    height: STAGE.lockers.height,
    backgroundColor: colors.illustration.wood,
    borderTopWidth: 2,
    borderColor: WOOD_LINE,
  },
  lockerRow: { flex: 1, flexDirection: 'row', borderBottomWidth: 2, borderColor: WOOD_LINE },
  locker: { flex: 1, borderRightWidth: 2, borderColor: WOOD_LINE, alignItems: 'center', paddingTop: 10 },
  lockerHandle: { width: 5, height: 16, borderRadius: 3, backgroundColor: colors.illustration.boardFrame },
  lockerKnob: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.illustration.boardFrame, marginTop: 12 },
  books: { position: 'absolute', top: STAGE.lockers.top - 40, left: 22, flexDirection: 'row', alignItems: 'flex-end', gap: 1.5 },
  book: { width: 7, borderWidth: 1, borderColor: colors.green[900] },
  plant: { position: 'absolute', top: STAGE.lockers.top - 26, right: 26, alignItems: 'center' },
  leaves: { flexDirection: 'row' },
  leaf: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.illustration.lime, marginHorizontal: -2 },
  pot: { width: 46, height: 12, backgroundColor: colors.illustration.boardFrame, borderWidth: 1, borderColor: colors.green[900] },
  boardContent: { position: 'absolute', top: 18, left: 0, right: 0, alignItems: 'center' },
  note: { position: 'absolute', width: NOTE.width, height: NOTE.height, ...noteShadow },
  notePink: { right: 52, top: 61, backgroundColor: colors.illustration.notePink },
  noteYellow: { right: 32, top: 73, backgroundColor: colors.illustration.noteYellow, transform: [{ rotate: '4.6deg' }] },
  student: { position: 'absolute', top: STAGE.student.top, width: STAGE.student.width, height: STAGE.student.height },
  desk: { position: 'absolute', top: STAGE.desk.top, width: STAGE.desk.width },
  deskTop: { height: 16, backgroundColor: colors.illustration.woodLight, borderWidth: 1.5, borderColor: WOOD_LINE, borderRadius: 3 },
  deskPanel: { height: STAGE.desk.panel, backgroundColor: colors.illustration.woodLight, borderWidth: 1.5, borderTopWidth: 0, borderColor: WOOD_LINE },
  deskSeam: { position: 'absolute', left: 6, right: 6, bottom: 6, height: 1.5, backgroundColor: WOOD_LINE },
  deskLegs: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 },
  deskLeg: { width: 8, height: STAGE.desk.legs, backgroundColor: colors.illustration.woodLight, borderWidth: 1.5, borderTopWidth: 0, borderColor: WOOD_LINE },
  book3d: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    width: 94,
    height: 52,
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: colors.green[700],
    backgroundColor: colors.bg.surface,
    borderRadius: 3,
  },
  bookPage: { flex: 1, padding: 6, gap: 4, borderColor: colors.green[700] },
  bookLine: { height: 1.5, backgroundColor: colors.neutral[400] },
  bookPic: { width: 16, height: 12, backgroundColor: colors.illustration.notePink, marginTop: 4 },
  bookMark: { width: 8, height: 36, backgroundColor: colors.illustration.woodLight },
  bubble: { position: 'absolute', top: -18, right: layout.screenMargin - 6 },
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(27, 38, 32, 0.45)' },
});
