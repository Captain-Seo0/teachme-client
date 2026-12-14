import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFrame } from '@/components/AppFrame';
import { showComingSoon } from '@/features/home/comingSoon';
import { fontFamily, radius } from '@/theme';

import { AVATAR_IMAGES } from '../constants';
import { MOCK_FRIENDS } from '../mockFeed';
import type { FeedItem } from '../types';
import { ReportSheet } from '../moderation/ReportSheet';
import { avatarIndexFor } from '../utils';
import {
  AppShareIcon,
  ChatBadgeIcon,
  CopyIcon,
  DownloadIcon,
  FlagIcon,
  QrIcon,
  SaveBoxIcon,
  SheetCloseIcon,
  ThumbPlaceholderIcon,
  type AppShareKind,
} from './SheetIcons';

type Props = {
  visible: boolean;
  item: FeedItem;
  onClose: () => void;
  onSave: () => void;
};

// Source: Figma TOK share sheet (node 4:4830). Sheet top 164 of 812, #F4F7F5, radius 28.
const SHEET_BG = '#F4F7F5';
const INK = '#1B2620';
const DIVIDER = '#E4EAE6';
const APPS: { kind: AppShareKind; label: string }[] = [
  { kind: 'kakao', label: '카카오톡' },
  { kind: 'message', label: '메시지' },
  { kind: 'mail', label: '메일' },
  { kind: 'more', label: '더보기' },
];

export function ShareSheet({ visible, item, onClose, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const link = Linking.createURL('teachtok', { queryParams: { id: item.id } });

  // TODO: the OS share sheet is used for every app until deep links to each app are needed.
  const shareViaOs = async () => {
    try {
      await Share.share({ message: `${item.author.nickname}님의 티치톡 영상 · ${link}` });
    } catch {
      // The user dismissed the sheet; nothing to do.
    }
  };

  const copyLink = async () => {
    await Clipboard.setStringAsync(link);
    Alert.alert('링크를 복사했어요');
  };

  const [reporting, setReporting] = useState(false);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <AppFrame modal>
        <View style={styles.root}>
          <Pressable style={styles.dim} onPress={onClose} accessibilityLabel="공유 닫기" />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 40) }]}>
            <View style={styles.handleWrap}>
              <View style={styles.handle} />
            </View>

            <View style={styles.header}>
              <ThumbPlaceholderIcon />
              <View style={styles.headerText}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.sub}>@{item.author.nickname} · 티치톡</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} hitSlop={8}>
                <SheetCloseIcon />
              </Pressable>
            </View>
            <View style={styles.divider} />

            <View style={styles.friends}>
              <Text style={styles.sectionLabel}>친구에게 보내기</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.friendList}>
                {MOCK_FRIENDS.map((f) => (
                  // TODO(DM): send the shortform in a DM once the DM spec is decided.
                  <Pressable key={f.id} onPress={showComingSoon} style={styles.friend}>
                    <View style={styles.friendAvatar}>
                      <Image
                        source={AVATAR_IMAGES[avatarIndexFor(f.id, AVATAR_IMAGES.length)]}
                        style={styles.friendImage}
                      />
                      <View style={styles.friendBadge}>
                        <ChatBadgeIcon />
                      </View>
                    </View>
                    <Text style={styles.friendName} numberOfLines={1}>
                      {f.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <View style={styles.divider} />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.apps}>
              {APPS.map((a) => (
                <Pressable key={a.kind} onPress={shareViaOs} style={styles.app} accessibilityLabel={a.label}>
                  <AppShareIcon kind={a.kind} />
                  <Text style={styles.appLabel}>{a.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.actions}>
              <View style={styles.card}>
                <ActionRow label="링크 복사" onPress={copyLink} icon={<CopyIcon />} />
                <View style={styles.rowDivider} />
                <ActionRow label="QR 코드로 공유" onPress={showComingSoon} icon={<QrIcon />} />
              </View>
              <View style={styles.card}>
                <ActionRow label="요약 카드 이미지로 저장" onPress={showComingSoon} icon={<DownloadIcon />} />
                <View style={styles.rowDivider} />
                <ActionRow
                  label="내 쇼츠 보관함에 저장"
                  onPress={() => {
                    onSave();
                    onClose();
                  }}
                  icon={<SaveBoxIcon />}
                />
                <View style={styles.rowDivider} />
                <ActionRow label="신고하기" danger onPress={() => setReporting(true)} icon={<FlagIcon />} />
              </View>
            </View>
          </View>
          <ReportSheet
            visible={reporting}
            target="shortform"
            targetId={item.id}
            author={item.author}
            onClose={() => setReporting(false)}
          />
        </View>
      </AppFrame>
    </Modal>
  );
}

function ActionRow({
  label,
  icon,
  danger = false,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.actionRow}>
      <Text style={[styles.actionLabel, danger && { color: '#E2553F' }]}>{label}</Text>
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15,26,19,0.5)' },
  sheet: {
    paddingTop: 8,
    backgroundColor: SHEET_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 12,
  },
  handleWrap: { alignItems: 'center', paddingBottom: 6 },
  handle: { width: 36, height: 5, borderRadius: 3, backgroundColor: '#C9D3CC' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  headerText: { flex: 1, gap: 2 },
  title: { fontFamily: fontFamily.body.bold, fontSize: 15, lineHeight: 20, color: INK },
  sub: { fontFamily: fontFamily.body.regular, fontSize: 12, lineHeight: 16, color: '#8A968F' },
  divider: { height: 1, backgroundColor: DIVIDER },
  friends: { paddingVertical: 14, gap: 10 },
  sectionLabel: { paddingLeft: 20, fontFamily: fontFamily.body.bold, fontSize: 12, lineHeight: 16, color: '#8A968F' },
  friendList: { gap: 14, paddingLeft: 20, paddingRight: 20 },
  friend: { width: 60, alignItems: 'center', gap: 6 },
  friendAvatar: { width: 56, height: 56 },
  friendImage: { width: 56, height: 56, borderRadius: radius.full },
  friendBadge: { position: 'absolute', left: 38, top: 38 },
  friendName: { fontFamily: fontFamily.body.medium, fontSize: 11, lineHeight: 15, color: '#212E29' },
  apps: { gap: 18, paddingLeft: 20, paddingRight: 20, paddingVertical: 16 },
  app: { alignItems: 'center', gap: 6 },
  appLabel: { fontFamily: fontFamily.body.medium, fontSize: 11, lineHeight: 15, color: '#212E29' },
  actions: { gap: 10, paddingTop: 4, paddingHorizontal: 16 },
  card: { overflow: 'hidden', borderRadius: 16, backgroundColor: '#FFFFFF' },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 16, paddingVertical: 14 },
  actionLabel: { fontFamily: fontFamily.body.medium, fontSize: 15, lineHeight: 20, color: INK },
  rowDivider: { height: 1, backgroundColor: '#EEF2EF' },
});
