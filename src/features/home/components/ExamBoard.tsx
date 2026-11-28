import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily, spacing } from '@/theme';

import { showComingSoon } from '../comingSoon';

// Source: Figma "홈 화면" chalkboard (nodes 16:804~16:816): board 335 x 187, wooden shelf, two sticky notes.
// Exam schedules cannot be registered yet, so only the empty state is shown.
export const BOARD_HEIGHT = 187;
const SHELF_HEIGHT = 14;
const NOTE = { width: 22.4, height: 23.8 };

export function ExamBoard() {
  return (
    <View style={styles.board}>
      <View style={styles.shelf} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="시험 일정을 등록해 주세요"
        onPress={showComingSoon}
        style={styles.prompt}
      >
        <Text style={styles.chalk}>시험 일정을 등록해 주세요</Text>
      </Pressable>
      <View style={[styles.note, styles.notePink]} />
      <View style={[styles.note, styles.noteYellow]} />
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
  board: { height: BOARD_HEIGHT, backgroundColor: colors.illustration.board },
  shelf: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: SHELF_HEIGHT,
    backgroundColor: colors.illustration.boardFrame,
  },
  prompt: { position: 'absolute', top: 14, left: spacing[8] },
  chalk: { fontFamily: fontFamily.chalk, fontSize: 24, lineHeight: 36, letterSpacing: -0.24, color: colors.text.onBrand },
  note: { position: 'absolute', width: NOTE.width, height: NOTE.height, ...noteShadow },
  notePink: { right: 52, top: 61, backgroundColor: colors.illustration.notePink },
  noteYellow: {
    right: 32,
    top: 73,
    backgroundColor: colors.illustration.noteYellow,
    transform: [{ rotate: '4.6deg' }],
  },
});
