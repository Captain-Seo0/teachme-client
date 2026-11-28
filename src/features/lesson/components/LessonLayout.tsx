import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { colors, fontFamily, layout, spacing, typography } from '@/theme';

// Source: Figma 과목 선택 (16:522) / AI 학생 유형 선택 (16:696): back, step title, 2-step dots, bottom CTA.
const BACK_HIT_SIZE = 30;
const STEP_DOT = 8;
const STEP_ACTIVE = colors.neutral[800];
const STEP_INACTIVE = colors.neutral[200];

type Props = {
  title: string;
  /** 1 or 2 of 2. */
  step: 1 | 2;
  onBack: () => void;
  cta: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean };
  /** Shown above the CTA, e.g. upload progress or an error. */
  footerNote?: ReactNode;
  children: ReactNode;
};

export function LessonLayout({ title, step, onBack, cta, footerNote, children }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="뒤로"
            hitSlop={spacing[8]}
            disabled={cta.loading}
            onPress={onBack}
            style={styles.back}
          >
            <View style={styles.chevron} />
          </Pressable>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.dots} accessibilityLabel={`2단계 중 ${step}단계`}>
            {[1, 2].map((n) => (
              <View
                key={n}
                style={[styles.dot, { backgroundColor: n === step ? STEP_ACTIVE : STEP_INACTIVE }]}
              />
            ))}
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>

        <View style={styles.footer}>
          {footerNote}
          <Button
            label={cta.label}
            fullWidth
            disabled={cta.disabled}
            loading={cta.loading}
            onPress={cta.onPress}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg.canvas },
  flex: { flex: 1 },
  header: { paddingHorizontal: layout.screenMargin, paddingTop: spacing[8], gap: 6 },
  back: { width: BACK_HIT_SIZE, height: BACK_HIT_SIZE, justifyContent: 'center' },
  // Chevron drawn with borders (no icon dependency), same as OnboardingLayout.
  chevron: {
    width: 12,
    height: 12,
    marginLeft: spacing[4],
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: colors.text.primary,
    transform: [{ rotate: '45deg' }],
  },
  title: { ...typography.heading3, color: colors.text.primary },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { width: STEP_DOT, height: STEP_DOT, borderRadius: STEP_DOT / 2 },
  content: { paddingBottom: spacing[24] },
  footer: { paddingHorizontal: layout.screenMargin, paddingBottom: spacing[12], gap: spacing[8] },
});

export const lessonStyles = StyleSheet.create({
  /** Big question heading ("오늘은 어떤 과목을 가르쳐볼까요?"). Figma: Paperlogy SemiBold 28; Bold is the loaded weight. */
  heading: { fontFamily: fontFamily.display, fontSize: 28, lineHeight: 42, color: colors.text.primary },
});
