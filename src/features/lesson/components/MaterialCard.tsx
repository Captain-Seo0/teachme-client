import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TextInput } from '@/components/TextInput';
import { colors, radius, spacing, typography } from '@/theme';

import { MAX_NOTE_LENGTH } from '../constants';
import type { PickedMaterial } from '../LessonSetupProvider';
import { formatBytes } from '../materialValidation';
import { CloseIcon } from './LessonIcons';

type Props = {
  material: PickedMaterial;
  disabled?: boolean;
  onRemove: () => void;
  onChangeNote: (note: string) => void;
};

/** One uploaded material: file name, size, delete, and an optional note on the range to teach. */
export function MaterialCard({ material, disabled, onRemove, onChangeNote }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.meta}>
          <Text numberOfLines={1} ellipsizeMode="middle" style={styles.name}>
            {material.name}
          </Text>
          {material.size !== undefined ? <Text style={styles.size}>{formatBytes(material.size)}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${material.name} 삭제`}
          hitSlop={spacing[8]}
          disabled={disabled}
          onPress={onRemove}
        >
          <CloseIcon color={colors.text.tertiary} />
        </Pressable>
      </View>
      <TextInput
        placeholder="자료구조 PPT 105P ~ 118P"
        accessibilityLabel={`${material.name} 가르칠 범위 메모`}
        label="가르칠 범위 (선택)"
        value={material.note}
        onChangeText={onChangeNote}
        maxLength={MAX_NOTE_LENGTH}
        helperText={`${material.note.length}/${MAX_NOTE_LENGTH}`}
        disabled={disabled}
        returnKeyType="done"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[12],
    padding: spacing[16],
    borderRadius: radius.xl,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing[12] },
  meta: { flex: 1, gap: 2 },
  name: { ...typography.body1, color: colors.text.primary },
  size: { ...typography.caption, color: colors.text.tertiary },
});
