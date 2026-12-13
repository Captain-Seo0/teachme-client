import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFrame } from '@/components/AppFrame';
import { useAuth } from '@/features/auth/AuthProvider';
import { fontFamily, radius } from '@/theme';

import { AVATAR_IMAGES, COMMENT_MAX_LENGTH } from '../constants';
import { fetchComments, postComment, USE_MOCK } from '../api';
import { MOCK_COMMENTS } from '../mockFeed';
import { confirmBlock } from '../moderation/confirmBlock';
import { useBlockedIds } from '../moderation/moderationStore';
import { ReportSheet } from '../moderation/ReportSheet';
import type { FeedComment } from '../types';
import { avatarIndexFor, relativeTime } from '../utils';
import { GradientOverlay } from './GradientOverlay';
import { CloseSmIcon, ReplyArrowIcon, ReplyChevronIcon, ReplyDotIcon, SendIcon } from './SheetIcons';

type Props = {
  visible: boolean;
  shortformId: string;
  commentCount: number;
  onClose: () => void;
  /** Called after a comment or reply is added, so the feed can bump its counter. */
  onAdded: () => void;
};

// Source: Figma TOK comments (node 4:4293): sheet starts 232 from the top of a 812 high screen (580 high),
// dark rounded header, list rows 20 / 10 padding, input pill 283 x 32 with a send icon.
const SHEET_HEIGHT_RATIO = 580 / 812;
const SHEET_BG = '#F7F8F8';
const INK = '#1B2620';
const MUTED = '#5E6B63';

export function CommentsSheet({ visible, shortformId, commentCount, onClose, onAdded }: Props) {
  const insets = useSafeAreaInsets();
  // A percent height has nothing to measure against inside KeyboardAvoidingView (it sizes to its content),
  // so on web the sheet collapsed and hid the input. Use the window height instead.
  const { height: windowHeight } = useWindowDimensions();
  const { session } = useAuth();
  const myId = session?.user.id ?? 'me';
  // Mock mode keeps the list in memory; otherwise it is loaded from the server when the sheet opens.
  const [comments, setComments] = useState<FeedComment[]>(USE_MOCK ? MOCK_COMMENTS : []);
  const [loaded, setLoaded] = useState(USE_MOCK);
  const [sending, setSending] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<FeedComment | null>(null);
  const [reportTarget, setReportTarget] = useState<FeedComment | null>(null);
  const blocked = useBlockedIds();

  // Comments (and replies) from blocked users are hidden.
  const visibleComments = useMemo(
    () =>
      comments
        .filter((c) => !blocked.has(c.author.id))
        .map((c) => ({ ...c, replies: c.replies.filter((r) => !blocked.has(r.author.id)) })),
    [comments, blocked],
  );

  const reload = useCallback(
    () =>
      fetchComments(shortformId).then(
        (list) => {
          setComments(list);
          setLoaded(true);
        },
        (e: unknown) => {
          setLoaded(true);
          Alert.alert('댓글을 불러오지 못했어요', e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.');
        },
      ),
    [shortformId],
  );

  useEffect(() => {
    if (visible && !USE_MOCK) void reload();
  }, [visible, reload]);

  const openCommentMenu = useCallback(
    (c: FeedComment) => {
      if (c.author.id === 'me' || c.author.id === myId) return;
    Alert.alert(`@${c.author.nickname}`, undefined, [
      { text: '댓글 신고하기', onPress: () => setReportTarget(c) },
      { text: '이 사용자 차단하기', style: 'destructive', onPress: () => confirmBlock(c.author.id, c.author.nickname) },
      { text: '취소', style: 'cancel' },
    ]);
    },
    [myId],
  );

  const trimmed = text.trim();
  const canSend = trimmed.length > 0;
  const total = Math.max(commentCount, comments.length);

  const submit = () => {
    if (!canSend || sending) return;
    if (!USE_MOCK) {
      setSending(true);
      postComment(shortformId, trimmed, replyTo?.id ?? null)
        .then(async () => {
          if (replyTo) setExpanded((e) => ({ ...e, [replyTo.id]: true }));
          setText('');
          setReplyTo(null);
          onAdded();
          await reload();
        })
        .catch((e: unknown) =>
          Alert.alert('댓글을 등록하지 못했어요', e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.'),
        )
        .finally(() => setSending(false));
      return;
    }
    const next: FeedComment = {
      id: `local-${Date.now()}`,
      author: { id: 'me', nickname: '나' },
      body: trimmed,
      created_at: new Date().toISOString(),
      is_author: false,
      replies: [],
    };
    if (replyTo) {
      setComments((list) =>
        list.map((c) => (c.id === replyTo.id ? { ...c, replies: [...c.replies, next] } : c)),
      );
      setExpanded((e) => ({ ...e, [replyTo.id]: true }));
    } else {
      setComments((list) => [...list, next]);
    }
    setText('');
    setReplyTo(null);
    onAdded();
  };

  const renderItem = useMemo(
    () =>
      function Row({ item }: { item: FeedComment }) {
        const open = !!expanded[item.id];
        return (
          <View>
            <CommentRow comment={item} onReply={() => setReplyTo(item)} onLongPress={() => openCommentMenu(item)}>
              {item.replies.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setExpanded((e) => ({ ...e, [item.id]: !open }))}
                  style={styles.replyToggle}
                >
                  <ReplyDotIcon />
                  <Text style={styles.toggleText}>{open ? '답글 숨기기' : `답글 ${item.replies.length}개`}</Text>
                  <ReplyChevronIcon open={open} />
                </Pressable>
              ) : null}
            </CommentRow>
            {open
              ? item.replies.map((r) => (
                  <CommentRow
                    key={r.id}
                    comment={r}
                    reply
                    onReply={() => setReplyTo(item)}
                    onLongPress={() => openCommentMenu(r)}
                  />
                ))
              : null}
          </View>
        );
      },
    [expanded, openCommentMenu],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <AppFrame modal>
        <View style={styles.root}>
          <Pressable style={styles.dim} onPress={onClose} accessibilityLabel="댓글 닫기" />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.sheet, { height: windowHeight * SHEET_HEIGHT_RATIO }]}>
              <View style={styles.header}>
                <GradientOverlay position="top" height={64} from="#000000" to="#3A403D" />
                <Text style={styles.headerTitle}>댓글 {total}개</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={8} onPress={onClose}>
                  <CloseSmIcon />
                </Pressable>
              </View>

              <FlatList
                style={styles.listView}
                data={visibleComments}
                keyExtractor={(c) => c.id}
                renderItem={renderItem}
                extraData={expanded}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.list}
                ItemSeparatorComponent={Separator}
                ListEmptyComponent={<Text style={styles.empty}>{loaded ? '첫 댓글을 남겨보세요' : '댓글을 불러오는 중이에요'}</Text>}
              />

              <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                <View style={styles.inputWrap}>
                  {replyTo ? (
                    <Pressable onPress={() => setReplyTo(null)} accessibilityLabel="답글 취소">
                      <Text style={styles.replyHint}>@{replyTo.author.nickname}</Text>
                    </Pressable>
                  ) : null}
                  <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder="댓글을 뭐라고 쓸까..."
                    placeholderTextColor="rgba(138,150,143,0.8)"
                    maxLength={COMMENT_MAX_LENGTH}
                    returnKeyType="send"
                    onSubmitEditing={submit}
                    style={styles.input}
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="댓글 등록"
                  disabled={!canSend}
                  onPress={submit}
                >
                  <SendIcon active={canSend} />
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
          <ReportSheet
            visible={reportTarget !== null}
            target="comment"
            targetId={reportTarget?.id ?? ''}
            author={reportTarget ? reportTarget.author : undefined}
            onClose={() => setReportTarget(null)}
          />
        </View>
      </AppFrame>
    </Modal>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

type RowProps = {
  comment: FeedComment;
  reply?: boolean;
  onReply: () => void;
  onLongPress?: () => void;
  children?: React.ReactNode;
};

function CommentRow({ comment, reply = false, onReply, onLongPress, children }: RowProps) {
  const avatar = AVATAR_IMAGES[avatarIndexFor(comment.author.id, AVATAR_IMAGES.length)];
  const size = reply ? 32 : 40;
  return (
    <Pressable onLongPress={onLongPress} delayLongPress={350} style={[styles.row, reply && styles.replyRow]}>
      <Image source={avatar} style={{ width: size, height: size, borderRadius: radius.full }} />
      <View style={styles.rowBody}>
        <View style={styles.nameLine}>
          <Text style={styles.nickname}>@{comment.author.nickname}</Text>
          {comment.is_author ? (
            <View style={styles.authorBadge}>
              <Text style={styles.authorBadgeText}>작성자</Text>
            </View>
          ) : null}
          <Text style={styles.time}>({relativeTime(comment.created_at)})</Text>
        </View>
        <Text style={styles.body}>{comment.body}</Text>
        {children ?? (
          <Pressable accessibilityRole="button" onPress={onReply} style={styles.replyButton}>
            <ReplyArrowIcon />
            <Text style={styles.replyText}>답글 달기</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15,26,19,0.5)' },
  sheet: { backgroundColor: SHEET_BG, overflow: 'hidden', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
  },
  headerTitle: { fontFamily: fontFamily.display, fontSize: 16, lineHeight: 16, letterSpacing: -0.32, color: '#FFFFFF' },
  listView: { flex: 1 },
  list: { paddingTop: 24, paddingBottom: 24 },
  separator: { height: 14 },
  empty: { textAlign: 'center', marginTop: 40, fontFamily: fontFamily.body.medium, fontSize: 13, color: MUTED },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingVertical: 10 },
  replyRow: { paddingLeft: 20 + 40 + 12, paddingVertical: 6 },
  rowBody: { flex: 1, gap: 4 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nickname: { fontFamily: fontFamily.display, fontSize: 12, lineHeight: 12, letterSpacing: -0.24, color: INK },
  time: { fontFamily: fontFamily.body.medium, fontSize: 10, lineHeight: 10, letterSpacing: -0.2, color: INK },
  authorBadge: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, backgroundColor: '#E4F6E9' },
  authorBadgeText: { fontFamily: fontFamily.body.bold, fontSize: 9, lineHeight: 13, color: '#25B851' },
  body: { fontFamily: fontFamily.body.medium, fontSize: 12, lineHeight: 14.4, letterSpacing: -0.12, color: INK },
  replyButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2 },
  replyText: { fontFamily: fontFamily.body.medium, fontSize: 12, lineHeight: 14.4, letterSpacing: -0.12, color: MUTED },
  replyToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2 },
  toggleText: { fontFamily: fontFamily.body.medium, fontSize: 12, lineHeight: 14.4, letterSpacing: -0.12, color: INK },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingTop: 10 },
  inputWrap: {
    flex: 1,
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
  },
  replyHint: { fontFamily: fontFamily.body.bold, fontSize: 12, color: '#25B851' },
  input: { flex: 1, padding: 0, fontFamily: fontFamily.body.regular, fontSize: 14, color: INK },
});
