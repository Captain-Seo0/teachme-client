import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontFamily } from '@/theme';

import { confirmBlock } from './confirmBlock';
import { REPORT_REASONS, submitReport, type ReportTarget } from './moderationStore';

type Props = {
  visible: boolean;
  target: ReportTarget;
  targetId: string;
  /** Offered as "차단하기" after the report is sent. */
  author?: { id: string; nickname: string };
  onClose: () => void;
};

const INK = '#1B2620';

/**
 * Bottom sheet drawn as an overlay (not a Modal) so it can sit inside another Modal
 * (comments / share sheets) without iOS stacking two native modals.
 */
export function ReportSheet({ visible, target, targetId, author, onClose }: Props) {
  const insets = useSafeAreaInsets();
  if (!visible) return null;

  const send = (reason: string) => {
    submitReport(target, targetId, reason).then(
      () => {
        onClose();
        Alert.alert(
          '신고가 접수됐어요',
          '확인 후 필요한 조치를 할게요.',
          author
            ? [
                { text: '확인', style: 'cancel' },
                { text: `@${author.nickname}님 차단하기`, onPress: () => confirmBlock(author.id, author.nickname) },
              ]
            : [{ text: '확인' }],
        );
      },
      (e: unknown) => Alert.alert('신고하지 못했어요', e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.'),
    );
  };

  const title = target === 'comment' ? '댓글 신고' : target === 'user' ? '사용자 신고' : '영상 신고';

  return (
    <View style={styles.overlay}>
      <Pressable style={styles.dim} onPress={onClose} accessibilityLabel="신고 닫기" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>신고 사유를 선택해 주세요</Text>
        {REPORT_REASONS.map((reason) => (
          <Pressable key={reason} accessibilityRole="button" onPress={() => send(reason)} style={styles.row}>
            <Text style={styles.reason}>{reason}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
          <Text style={styles.cancelText}>취소</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', zIndex: 50 },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15,26,19,0.5)' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 20, paddingHorizontal: 20 },
  title: { fontFamily: fontFamily.body.bold, fontSize: 16, lineHeight: 22, color: INK },
  sub: { marginTop: 2, marginBottom: 8, fontFamily: fontFamily.body.regular, fontSize: 12, lineHeight: 17, color: '#8A968F' },
  row: { height: 48, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: '#EEF2EF' },
  reason: { fontFamily: fontFamily.body.medium, fontSize: 14, lineHeight: 20, color: INK },
  cancel: { marginTop: 12, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F7F4' },
  cancelText: { fontFamily: fontFamily.body.bold, fontSize: 14, color: INK },
});
