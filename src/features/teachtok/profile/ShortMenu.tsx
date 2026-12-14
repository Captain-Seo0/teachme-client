import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppFrame } from '@/components/AppFrame';
import { showComingSoon } from '@/features/home/comingSoon';
import { useAppFrame } from '@/hooks/useAppFrame';
import { fontFamily } from '@/theme';

import { MenuEditIcon, MenuGlobeIcon, MenuPinIcon, MenuTrashIcon } from '../components/ProfileIcons';

type Props = {
  /** Bottom-right corner of the tapped "more" button in window coordinates, or null when closed. */
  anchor: { x: number; y: number } | null;
  onClose: () => void;
  onTogglePin: () => void;
  onToggleVisibility: () => void;
  onDelete: () => void;
  pinned: boolean;
  isPrivate: boolean;
};

// Source: Figma "쇼츠 관리 메뉴" (node 4:5127): 176 wide white card, radius 16.
const MENU_WIDTH = 176;
const MENU_HEIGHT = 190;

export function ShortMenu({ anchor, onClose, onTogglePin, onToggleVisibility, onDelete, pinned, isPrivate }: Props) {
  const { width, height, offsetX } = useAppFrame();
  if (!anchor) return null;

  // anchor is in window coordinates; on a wide web window the menu is drawn inside the centered column.
  const left = Math.min(Math.max(anchor.x - offsetX - MENU_WIDTH, 12), width - MENU_WIDTH - 12);
  const top = Math.min(anchor.y + 4, height - MENU_HEIGHT - 24);

  const confirmDelete = () =>
    Alert.alert('삭제하기', '이 쇼츠를 삭제할까요? 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: onDelete },
    ]);

  const run = (fn: () => void) => () => {
    onClose();
    fn();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <AppFrame modal>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="메뉴 닫기" />
        <View style={[styles.menu, { left, top }]}>
          <Item icon={<MenuEditIcon />} label="수정하기" onPress={run(showComingSoon)} />
          <Item
            icon={<MenuGlobeIcon />}
            label="공개 범위"
            value={isPrivate ? '나만 보기' : '전체 공개'}
            onPress={run(onToggleVisibility)}
          />
          <Item icon={<MenuPinIcon />} label={pinned ? '고정 해제' : '맨 위에 고정'} onPress={run(onTogglePin)} />
          <View style={styles.divider} />
          <Item icon={<MenuTrashIcon />} label="삭제하기" danger onPress={run(confirmDelete)} />
        </View>
      </AppFrame>
    </Modal>
  );
}

function Item({
  icon,
  label,
  value,
  danger = false,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.item}>
      {icon}
      <Text style={[styles.label, danger && { color: '#E2553F' }]}>{label}</Text>
      {value ? <Text style={styles.value}>{value}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    width: MENU_WIDTH,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#1B2620',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 8,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  label: { flex: 1, fontFamily: fontFamily.body.medium, fontSize: 13, lineHeight: 18, color: '#1B2620' },
  value: { fontFamily: fontFamily.body.regular, fontSize: 11, lineHeight: 15, color: '#8A968F' },
  divider: { height: 1, backgroundColor: '#EEF2EF' },
});
