import { StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily, spacing, typography } from '@/theme';

import { checkPasswordRules } from '../validation';
import { MIN_PASSWORD_LENGTH } from '../constants';

// Source: Figma "이메일 회원가입 - 입력" (node 16:281): three rule chips under the password field.
// Figma only draws the satisfied (green) state; unmet rules use the tertiary text color.
export function PasswordRules({ password }: { password: string }) {
  const rules = checkPasswordRules(password);
  const items = [
    { label: '영문 포함', ok: rules.letter },
    { label: '숫자 포함', ok: rules.number },
    { label: `${MIN_PASSWORD_LENGTH}자 이상`, ok: rules.length },
  ];

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      {items.map(({ label, ok }) => {
        const color = ok ? colors.semantic.success : colors.text.tertiary;
        return (
          <View key={label} style={styles.item} accessibilityLabel={`${label} ${ok ? '충족' : '미충족'}`}>
            <View style={[styles.check, { borderColor: color }]} />
            <Text style={[styles.label, { color }]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing[8] },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], paddingHorizontal: spacing[4] },
  // Check glyph drawn with borders (no SVG dependency): rotated L shape.
  check: {
    width: 4,
    height: 8,
    marginBottom: 2,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    transform: [{ rotate: '45deg' }],
  },
  label: { ...typography.caption, fontFamily: fontFamily.body.medium },
});
