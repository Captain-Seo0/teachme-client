import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, type LayoutChangeEvent, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { ILLUSTRATIONS } from '@/features/onboarding/constants';
import { useAppFrame } from '@/hooks/useAppFrame';
import { colors, layout, spacing } from '@/theme';

import { ExamBoard } from '../components/ExamBoard';
import { BellIcon, MenuIcon } from '../components/HomeIcons';
import { tabBarClearance } from '../components/HomeTabBar';
import { showComingSoon } from '../comingSoon';

// Source: Figma "홈 → 수업 시작" 홈 화면 (node 16:798), 375 x 812.
// Offsets below are measured from the top of the stage (the chalkboard's top edge).
const HEADER_TOP_GAP = spacing[8];
const ICON_SIZE = 30;
const BOARD_TOP_GAP = 36;
// Full-body illustration: head top at 100, 157 x 286 (head 149 + body 155, overlapping).
const STUDENT = { width: 157, height: 286, top: 100 };
const DESK = { width: 257, height: 140, top: 288 };
const STAGE_HEIGHT = DESK.top + DESK.height;
const FLOOR_TOP = 344;
const CTA_GAP = 4;
const FIGMA_HEIGHT = 812;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const student = profile?.matched_student;

  const frame = useAppFrame();
  // Starts from the frame height so the first paint is already laid out; onLayout then replaces it.
  const [rootHeight, setRootHeight] = useState(frame.height);

  const bottomPadding = tabBarClearance(insets.bottom) + spacing[16];
  // Stage top and total content height at the Figma gaps (no extra wall space).
  const baseStageTop = insets.top + HEADER_TOP_GAP + ICON_SIZE + BOARD_TOP_GAP;
  const baseContentHeight = baseStageTop + STAGE_HEIGHT + CTA_GAP + layout.ctaHeight + bottomPadding;
  // On screens taller than Figma, keep the floor below the button at what it is on a 812pt screen and give
  // the surplus to the wall between the header and the chalkboard. 0 when the screen is 812 or shorter.
  const extraWall = Math.max(0, rootHeight - Math.max(baseContentHeight, FIGMA_HEIGHT));
  const stageTop = baseStageTop + extraWall;

  function onRootLayout(e: LayoutChangeEvent) {
    setRootHeight(e.nativeEvent.layout.height);
  }

  return (
    <View style={styles.root} onLayout={onRootLayout}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <Image
          source={ILLUSTRATIONS.classroomFloor}
          resizeMode="cover"
          style={[styles.floor, { top: stageTop + FLOOR_TOP }]}
        />

        <View style={[styles.header, { paddingTop: insets.top + HEADER_TOP_GAP }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="메뉴"
            hitSlop={spacing[8]}
            onPress={showComingSoon}
            style={styles.icon}
          >
            <MenuIcon />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="알림"
            hitSlop={spacing[8]}
            onPress={showComingSoon}
            style={styles.icon}
          >
            <BellIcon />
          </Pressable>
        </View>

        <View style={[styles.stage, { marginTop: BOARD_TOP_GAP + extraWall }]}>
          <View style={styles.board}>
            <ExamBoard />
          </View>
          {student ? (
            <Image
              source={ILLUSTRATIONS.studentsFull[student]}
              style={styles.student}
              resizeMode="contain"
              accessibilityLabel="AI 학생"
            />
          ) : null}
          <View style={styles.desk} />
        </View>

        <View style={styles.cta}>
          <Button label="수업 시작하기" fullWidth onPress={() => router.push('/lesson/subject')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  content: { flexGrow: 1 },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.illustration.woodLight },
  header: {
    paddingHorizontal: layout.screenMargin,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  icon: { width: ICON_SIZE, height: ICON_SIZE, alignItems: 'center', justifyContent: 'center' },
  stage: { height: STAGE_HEIGHT, alignItems: 'center' },
  board: { position: 'absolute', top: 0, left: layout.screenMargin, right: layout.screenMargin },
  student: { position: 'absolute', top: STUDENT.top, width: STUDENT.width, height: STUDENT.height },
  desk: {
    position: 'absolute',
    top: DESK.top,
    width: DESK.width,
    height: DESK.height,
    borderRadius: 3,
    backgroundColor: colors.illustration.wood,
  },
  cta: { marginTop: CTA_GAP, paddingHorizontal: layout.screenMargin },
});
