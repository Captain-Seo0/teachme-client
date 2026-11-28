import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import {
  Image,
  type ImageSourcePropType,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { showComingSoon } from '@/features/home/comingSoon';
import { colors, fontFamily, radius } from '@/theme';

import {
  BackIcon,
  ImageIconIcon,
  MicIcon,
  PlayCircleIcon,
  ReactionHeartIcon,
  WaveAxesIcon,
  WaveSineIcon,
} from '../components/ProfileIcons';
import { AVATAR_IMAGES } from '../constants';
import { getMockProfile } from '../profile/mockProfiles';
import { MOCK_DM, type DmItem } from './mockDm';

// Source: Figma TOK DM (node 4:5279), 375 x 812.
const INK = '#1B2620';
const BUBBLE_THEM = '#F1F5F2';
const WAVE = [6, 12, 18, 10, 22, 14, 8, 16, 20, 12, 6, 14, 18, 8, 12, 6, 10];
const SERIF = Platform.select({ ios: 'Times New Roman', default: 'serif' });

export default function DmScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const peer = getMockProfile(userId ?? 'u1');
  const avatar = AVATAR_IMAGES[peer.avatar_index % AVATAR_IMAGES.length];

  const [items, setItems] = useState<DmItem[]>(MOCK_DM);
  const [text, setText] = useState('');
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const send = () => {
    const t = text.trim();
    if (!t) return;
    // TODO(server): insert into the DM table once the spec is decided.
    setItems((list) => [...list.filter((i) => i.kind !== 'read'), { kind: 'text', id: `l-${Date.now()}`, from: 'me', text: t }]);
    setText('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 4 + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" hitSlop={8} onPress={() => router.back()}>
          <BackIcon />
        </Pressable>
        <Image source={avatar} style={styles.headerAvatar} />
        <View>
          <Text style={styles.headerName}>{peer.nickname}</Text>
          <Text style={styles.headerHandle}>@{peer.handle}</Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.messages}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {items.map((item) => (
          <Row key={item.id} item={item} peerAvatar={avatar} />
        ))}
      </ScrollView>

      <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <View style={styles.inputWrap}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="메시지 보내기"
            placeholderTextColor="#A3AEA7"
            returnKeyType="send"
            onSubmitEditing={send}
            style={styles.input}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="음성 메시지" onPress={showComingSoon}>
            <MicIcon />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="사진 보내기" onPress={showComingSoon}>
            <ImageIconIcon />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Row({ item, peerAvatar }: { item: DmItem; peerAvatar: ImageSourcePropType }) {
  if (item.kind === 'time') {
    return (
      <View style={styles.time}>
        <Text style={styles.timeText}>{item.label}</Text>
      </View>
    );
  }
  if (item.kind === 'read') {
    return <Text style={styles.read}>읽음</Text>;
  }
  if (item.kind === 'voice') {
    return (
      <View style={styles.meRow}>
        <View style={[styles.bubbleMe, styles.voice]}>
          <PlayCircleIcon />
          <View style={styles.wave}>
            {WAVE.map((h, i) => (
              <View key={i} style={[styles.bar, { height: h, opacity: i < 6 ? 1 : 0.5 }]} />
            ))}
          </View>
          <Text style={styles.duration}>{item.duration}</Text>
        </View>
      </View>
    );
  }
  if (item.kind === 'image') {
    return (
      <View style={styles.themRow}>
        <View style={styles.avatarSlot} />
        <View style={styles.imageMessage}>
          <View style={styles.waveBox}>
            <WaveAxesIcon />
          </View>
          <View style={styles.waveBox}>
            <WaveSineIcon />
          </View>
          <Text style={[styles.imageCaption, { fontFamily: SERIF }]}>π = 180°</Text>
        </View>
      </View>
    );
  }

  const me = item.from === 'me';
  return (
    <View style={me ? styles.meRow : styles.themRow}>
      {!me ? (
        item.avatar ? <Image source={peerAvatar} style={styles.avatarSlot} /> : <View style={styles.avatarSlot} />
      ) : null}
      <View style={me ? styles.colEnd : styles.colStart}>
        <View style={[me ? styles.bubbleMe : styles.bubbleThem, item.reaction && { marginBottom: -6 }]}>
          <Text style={[styles.bubbleText, { color: me ? '#FFFFFF' : INK }]}>{item.text}</Text>
        </View>
        {item.reaction ? (
          <View style={me ? styles.reactionMe : styles.reactionThem}>
            {item.reaction === 'like' ? (
              <View style={styles.likePill}>
                <Text style={styles.likeEmoji}>👍</Text>
              </View>
            ) : (
              <ReactionHeartIcon />
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 10,
    paddingLeft: 16,
    paddingRight: 20,
    backgroundColor: colors.bg.canvas,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2EF',
  },
  headerAvatar: { width: 34, height: 34, borderRadius: radius.full },
  headerName: { fontFamily: fontFamily.body.bold, fontSize: 15, lineHeight: 22, color: INK },
  headerHandle: { fontFamily: fontFamily.body.regular, fontSize: 11, lineHeight: 16, color: '#8A968F' },
  messages: { paddingTop: 16, paddingHorizontal: 16, paddingBottom: 12, gap: 6 },
  time: { alignItems: 'center', paddingTop: 8, paddingBottom: 6 },
  timeText: { fontFamily: fontFamily.body.regular, fontSize: 11, lineHeight: 16, color: '#A3AEA7' },
  read: { alignSelf: 'flex-end', fontFamily: fontFamily.body.regular, fontSize: 11, lineHeight: 16, color: '#A3AEA7' },
  meRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-end' },
  themRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  avatarSlot: { width: 28, height: 28, borderRadius: radius.full },
  colEnd: { alignItems: 'flex-end', maxWidth: '78%' },
  colStart: { alignItems: 'flex-start', maxWidth: '78%' },
  bubbleMe: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: colors.bg.brand },
  bubbleThem: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: BUBBLE_THEM },
  bubbleText: { fontFamily: fontFamily.body.regular, fontSize: 14, lineHeight: 20 },
  reactionMe: { paddingRight: 8 },
  reactionThem: { paddingLeft: 8 },
  likePill: { height: 18, paddingHorizontal: 6, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border.default, justifyContent: 'center' },
  likeEmoji: { fontSize: 12, lineHeight: 17 },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 10, paddingRight: 14, paddingVertical: 8 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 2.5 },
  bar: { width: 2.5, borderRadius: 1.25, backgroundColor: '#FFFFFF' },
  duration: { fontFamily: fontFamily.body.medium, fontSize: 12, lineHeight: 17, color: '#FFFFFF' },
  imageMessage: { width: 168, height: 128, borderRadius: 18, overflow: 'hidden', backgroundColor: '#2F5B2C' },
  waveBox: { position: 'absolute', left: 22, top: 22 },
  imageCaption: { position: 'absolute', left: 22, top: 100, fontSize: 16, color: '#FFF1A0' },
  inputBar: { paddingHorizontal: 16, paddingTop: 8, backgroundColor: colors.bg.canvas },
  inputWrap: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingLeft: 16,
    paddingRight: 12,
    borderRadius: 22,
    backgroundColor: '#F3F7F4',
  },
  input: { flex: 1, padding: 0, fontFamily: fontFamily.body.regular, fontSize: 14, color: INK },
});
