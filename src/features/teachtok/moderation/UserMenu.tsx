import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFrame } from '@/components/AppFrame';
import { fontFamily } from '@/theme';

type Props = {
  visible: boolean;
  blocked: boolean;
  onClose: () => void;
  onReport: () => void;
  onToggleBlock: () => void;
};

/** Small popover under the profile's ⋯ button (other users only). */
export function UserMenu({ visible, blocked, onClose, onReport, onToggleBlock }: Props) {
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  const run = (fn: () => void) => () => {
    onClose();
    fn();
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <AppFrame modal>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="메뉴 닫기" />
        <View style={[styles.menu, { top: insets.top + 52 }]}>
          <Pressable accessibilityRole="button" onPress={run(onReport)} style={styles.item}>
            <Text style={styles.label}>신고하기</Text>
          </Pressable>
          <View style={styles.divider} />
          <Pressable accessibilityRole="button" onPress={run(onToggleBlock)} style={styles.item}>
            <Text style={[styles.label, !blocked && styles.danger]}>{blocked ? '차단 해제' : '차단하기'}</Text>
          </Pressable>
        </View>
      </AppFrame>
    </Modal>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    right: 16,
    width: 148,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#1B2620',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 8,
  },
  item: { paddingHorizontal: 16, paddingVertical: 13 },
  label: { fontFamily: fontFamily.body.medium, fontSize: 14, lineHeight: 20, color: '#1B2620' },
  danger: { color: '#E2553F' },
  divider: { height: 1, backgroundColor: '#EEF2EF' },
});
