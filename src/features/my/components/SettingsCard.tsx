import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/theme';

import { Card, CardTitle, CARD_PADDING, Chevron } from './parts';

// Source: Figma 마이페이지 설정 (16:1446). Rows are 52 high; Figma draws no chevron on 계정 관리.
const ITEMS: { label: string; chevron: boolean }[] = [
  { label: '알림 설정', chevron: true },
  { label: '계정 관리', chevron: false },
  { label: '공지사항', chevron: true },
  { label: '고객센터', chevron: true },
];

export function SettingsCard({ onPress }: { onPress: (label: string) => void }) {
  return (
    <Card>
      <CardTitle>설정</CardTitle>
      <View style={styles.list}>
        {ITEMS.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            onPress={() => onPress(item.label)}
            style={styles.row}
          >
            <Text style={styles.label}>{item.label}</Text>
            {item.chevron ? <Chevron /> : null}
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: CARD_PADDING, paddingBottom: 6 },
  row: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { ...typography.body1, fontSize: 15, color: colors.text.primary },
});
