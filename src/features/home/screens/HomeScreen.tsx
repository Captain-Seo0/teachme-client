import { useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { ILLUSTRATIONS } from '@/features/onboarding/constants';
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
const STUDENT = { size: 149, top: 100 };
const BODY = { width: 157, height: 155, top: 231 };
const DESK = { width: 257, height: 140, top: 288 };
const STAGE_HEIGHT = DESK.top + DESK.height;
const FLOOR_TOP = 344;
const CTA_GAP = 4;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const student = profile?.matched_student;

  const stageTop = insets.top + HEADER_TOP_GAP + ICON_SIZE + BOARD_TOP_GAP;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarClearance(insets.bottom) + spacing[16] }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Placeholder for the classroom floor graphic (see report: wood floor asset). */}
        <View style={[styles.floor, { top: stageTop + FLOOR_TOP }]} />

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

        <View style={[styles.stage, { marginTop: BOARD_TOP_GAP }]}>
          <View style={styles.board}>
            <ExamBoard />
          </View>
          <View style={styles.body} />
          {student ? (
            <Image
              source={ILLUSTRATIONS.students[student]}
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
  // Stands in for the wood floor image until the asset is provided.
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
  body: {
    position: 'absolute',
    top: BODY.top,
    width: BODY.width,
    height: BODY.height,
    borderRadius: 57,
    backgroundColor: colors.illustration.skin,
  },
  student: { position: 'absolute', top: STUDENT.top, width: STUDENT.size, height: STUDENT.size },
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
