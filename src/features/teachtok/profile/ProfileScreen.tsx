import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/features/auth/AuthProvider';
import { showComingSoon } from '@/features/home/comingSoon';
import { useAppFrame } from '@/hooks/useAppFrame';
import { colors, fontFamily, layout, radius } from '@/theme';

import { GradientOverlay } from '../components/GradientOverlay';
import {
  AddBadgeIcon,
  BackIcon,
  FollowPlusIcon,
  HeartOutlineIcon,
  KebabIcon,
  PlusIcon,
  ShareBoxIcon,
} from '../components/ProfileIcons';
import {
  deleteShort,
  fetchLikedShorts,
  fetchProfile,
  setFollowing as saveFollowing,
  setShortPinned,
  setShortPrivate,
  USE_MOCK,
} from '../api';
import { AVATAR_IMAGES } from '../constants';
import { confirmBlock } from '../moderation/confirmBlock';
import { unblockUser, useBlockedIds } from '../moderation/moderationStore';
import { ReportSheet } from '../moderation/ReportSheet';
import { UserMenu } from '../moderation/UserMenu';
import { formatStat } from '../utils';
import { ME_ID } from './mockProfiles';
import { useMyEdits } from './profileStore';
import { ShortCard } from './ShortCard';
import { ShortMenu } from './ShortMenu';
import type { ProfileData, ProfileShort } from './types';

// Source: Figma TOK profile (me 4:4974 / other 4:5149), 375 x 812.
const GRID_GAP = 4;
const INK = '#1B2620';
const MUTED = '#8A968F';
const SOFT = '#F3F7F4';
const DIVIDER = '#E8EEEA';
const ALL = '전체';

type Tab = 'shorts' | 'likes';

/** Loads the profile (server, or mock data), then renders it. */
export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { session } = useAuth();
  const myId = session?.user.id ?? null;
  // "me" is the route used by the MY tab; a feed link to my own video carries my real id.
  const isMe = userId === ME_ID || (myId !== null && userId === myId);
  const targetId = isMe ? (USE_MOCK ? ME_ID : (myId ?? ME_ID)) : (userId ?? ME_ID);

  const [data, setData] = useState<ProfileData | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Reloads whenever the screen regains focus (e.g. after editing the profile).
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      fetchProfile(targetId).then(
        (d) => {
          if (cancelled) return;
          setError(null);
          setData(d);
          setVersion((v) => v + 1);
        },
        (e: unknown) => {
          if (!cancelled) setError(e instanceof Error ? e.message : '프로필을 불러오지 못했어요.');
        },
      );
      return () => {
        cancelled = true;
      };
    }, [targetId]),
  );

  if (data) return <ProfileView key={`${data.id}-${version}`} initial={data} isMe={isMe} />;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { marginTop: insets.top + 4 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" hitSlop={8} onPress={() => router.back()}>
          <BackIcon />
        </Pressable>
      </View>
      <View style={styles.status}>
        {error ? (
          <>
            <Text style={styles.blockedSub}>{error}</Text>
            <ActionButton
              label="다시 시도"
              outline
              onPress={() => {
                setError(null);
                setVersion((v) => v + 1);
                fetchProfile(targetId).then(setData, (e: unknown) =>
                  setError(e instanceof Error ? e.message : '프로필을 불러오지 못했어요.'),
                );
              }}
            />
          </>
        ) : data === null ? (
          <Text style={styles.blockedTitle}>찾을 수 없는 사용자예요</Text>
        ) : (
          <ActivityIndicator color={INK} />
        )}
      </View>
    </View>
  );
}

function ProfileView({ initial, isMe }: { initial: ProfileData; isMe: boolean }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useAppFrame();
  const edits = useMyEdits();
  // Locally edited handle / avatar only apply to the mock "me"; real data comes from the server.
  const profile = isMe && USE_MOCK ? { ...initial, handle: edits.handle, nickname: edits.nickname, avatar_index: edits.avatar_index } : initial;

  const [tab, setTab] = useState<Tab>('shorts');
  const [subject, setSubject] = useState(ALL);
  const [following, setFollowing] = useState(initial.viewer_following ?? false);
  const [shorts, setShorts] = useState<ProfileShort[]>(profile.shorts);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const isBlocked = useBlockedIds().has(profile.id);

  const toggleFollow = () => {
    const next = !following;
    setFollowing(next);
    saveFollowing(profile.id, next).catch((e: unknown) => {
      setFollowing(!next);
      Alert.alert('처리하지 못했어요', e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.');
    });
  };

  const onKebab = () => {
    if (isMe) showComingSoon();
    else setUserMenuOpen(true);
  };
  const toggleBlock = () => {
    if (isBlocked)
      unblockUser(profile.id).catch((e: unknown) =>
        Alert.alert('차단을 해제하지 못했어요', e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.'),
      );
    else confirmBlock(profile.id, profile.handle, () => setFollowing(false));
  };

  const subjects = useMemo(() => {
    const counts = new Map<string, number>();
    shorts.forEach((s) => counts.set(s.subject, (counts.get(s.subject) ?? 0) + 1));
    return [{ name: ALL, count: shorts.length }, ...[...counts].map(([name, count]) => ({ name, count }))];
  }, [shorts]);

  // Pinned shorts first, then the original order.
  const visible = useMemo(() => {
    const list = tab === 'likes' ? [] : shorts.filter((s) => subject === ALL || s.subject === subject);
    return [...list].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  }, [shorts, subject, tab]);

  const cardWidth = (width - layout.screenMargin * 2 - GRID_GAP * 2) / 3;
  // Server counts already include the viewer's existing follow, so only the change is added.
  const followerCount = profile.followers + (following ? 1 : 0) - (initial.viewer_following ? 1 : 0);

  const share = () =>
    Share.share({ message: `티치미 @${profile.handle}` }).catch(() => undefined);

  const fail = (title: string) => (e: unknown) =>
    Alert.alert(title, e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.');

  // Optimistic: change the card first, undo when the server refuses.
  const patchShort = (id: string, patch: Partial<ProfileShort>) =>
    setShorts((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const togglePin = (id: string) => {
    const cur = shorts.find((s) => s.id === id);
    if (!cur) return;
    const next = !cur.pinned;
    patchShort(id, { pinned: next });
    setShortPinned(id, next).catch((e: unknown) => {
      patchShort(id, { pinned: !next });
      fail('고정하지 못했어요')(e);
    });
  };
  const toggleVisibility = (id: string) => {
    const cur = shorts.find((s) => s.id === id);
    if (!cur) return;
    const next = !cur.is_private;
    patchShort(id, { is_private: next });
    setShortPrivate(id, next).catch((e: unknown) => {
      patchShort(id, { is_private: !next });
      fail('공개 범위를 바꾸지 못했어요')(e);
    });
  };
  const remove = (id: string) => {
    const before = shorts;
    setShorts((list) => list.filter((s) => s.id !== id));
    deleteShort(id).catch((e: unknown) => {
      setShorts(before);
      fail('삭제하지 못했어요')(e);
    });
  };

  // Liked videos are loaded the first time the tab opens (own profile only).
  const [liked, setLiked] = useState<ProfileShort[] | null>(USE_MOCK ? [] : null);
  const openTab = (next: Tab) => {
    setTab(next);
    if (next === 'likes' && isMe && liked === null) {
      fetchLikedShorts().then(setLiked, (e: unknown) => {
        setLiked([]);
        fail('좋아요한 영상을 불러오지 못했어요')(e);
      });
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { marginTop: insets.top + 4 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" hitSlop={8} onPress={() => router.back()}>
          <BackIcon />
        </Pressable>
        <Text style={styles.handle} pointerEvents="none">
          @{profile.handle}
        </Text>
        <View style={styles.headerRight}>
          {isMe ? (
            <Pressable accessibilityRole="button" accessibilityLabel="쇼츠 만들기" hitSlop={8} onPress={showComingSoon}>
              <PlusIcon />
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="더보기" hitSlop={8} onPress={onKebab}>
            <KebabIcon />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.profileRow}>
          <View style={styles.avatarWrap}>
            <Image source={AVATAR_IMAGES[profile.avatar_index % AVATAR_IMAGES.length]} style={styles.avatar} />
            {!isMe ? (
              <View style={styles.avatarBadge}>
                <AddBadgeIcon />
              </View>
            ) : null}
          </View>
          <View style={styles.names}>
            <Text style={styles.nickname} numberOfLines={1}>
              {profile.nickname}
            </Text>
            <Text style={styles.school}>{profile.school_label}</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat value={followerCount} label="팔로워" />
          <Stat value={profile.following} label="팔로잉" />
          <Stat value={profile.likes} label="받은 좋아요" />
        </View>

        {isBlocked ? (
          <View style={styles.blockedBox}>
            <Text style={styles.blockedTitle}>차단한 사용자예요</Text>
            <Text style={styles.blockedSub}>이 사용자의 영상과 댓글이 보이지 않아요.</Text>
            <ActionButton label="차단 해제" onPress={toggleBlock} outline />
          </View>
        ) : isMe ? (
          <View style={styles.actions}>
            <ActionButton label="프로필 편집" onPress={() => router.push('/profile/edit')} />
            <ActionButton label="쇼츠 보관함" onPress={showComingSoon} />
            <ShareButton onPress={share} soft />
          </View>
        ) : (
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={toggleFollow}
              style={[styles.actionFlex, following ? styles.outline : styles.follow]}
            >
              {following ? null : <FollowPlusIcon />}
              <Text style={[styles.followText, following && { color: INK }]}>{following ? '팔로잉' : '팔로우'}</Text>
            </Pressable>
            <ActionButton label="메시지" outline onPress={() => router.push(`/dm/${profile.id}`)} />
            <ShareButton onPress={share} />
          </View>
        )}

        {!isMe && !isBlocked && profile.mutuals ? (
          <View style={styles.mutuals}>
            <View style={styles.mutualAvatars}>
              <Image source={AVATAR_IMAGES[3]} style={[styles.mutualAvatar, { marginRight: -8 }]} />
              <Image source={AVATAR_IMAGES[4]} style={styles.mutualAvatar} />
            </View>
            <Text style={styles.mutualText}>
              <Text style={styles.mutualNames}>{profile.mutuals.names}</Text>
              {profile.mutuals.extra > 0 ? ` 외 ${profile.mutuals.extra}명이 팔로우해요` : '이 팔로우해요'}
            </Text>
          </View>
        ) : null}

        {isBlocked ? null : (
          <>
        <View style={styles.tabs}>
          <TabButton selected={tab === 'shorts'} label="쇼츠" onPress={() => openTab('shorts')} />
          <TabButton
            selected={tab === 'likes'}
            label="좋아요"
            icon={<HeartOutlineIcon />}
            onPress={() => openTab('likes')}
          />
        </View>

        {tab === 'shorts' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {subjects.map((s) => {
                const selected = s.name === subject;
                return (
                  <Pressable
                    key={s.name}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setSubject(s.name)}
                    style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}
                  >
                    <Text style={[styles.chipText, selected ? styles.chipTextOn : styles.chipTextOff]}>
                      {s.name} {s.count}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.grid}>
              {visible.map((item) => (
                <ShortCard
                  key={item.id}
                  item={item}
                  width={cardWidth}
                  onPress={() => router.navigate('/teachtok')}
                  onMore={isMe ? (anchor) => setMenu({ id: item.id, ...anchor }) : undefined}
                />
              ))}
            </View>
            {visible.length === 0 ? <Text style={styles.empty}>아직 올린 쇼츠가 없어요</Text> : null}
          </>
        ) : (
          <LikedGrid
            isMe={isMe}
            items={liked}
            cardWidth={cardWidth}
            onOpen={() => router.navigate('/teachtok')}
          />
        )}
          </>
        )}
      </ScrollView>

      <GradientOverlay position="bottom" height={104} from="rgba(15,26,19,0)" to="rgba(15,26,19,0.75)" />

      <UserMenu
        visible={userMenuOpen}
        blocked={isBlocked}
        onClose={() => setUserMenuOpen(false)}
        onReport={() => setReporting(true)}
        onToggleBlock={toggleBlock}
      />
      <ReportSheet
        visible={reporting}
        target="user"
        targetId={profile.id}
        author={{ id: profile.id, nickname: profile.handle }}
        onClose={() => setReporting(false)}
      />

      <ShortMenu
        anchor={menu ? { x: menu.x, y: menu.y } : null}
        onClose={() => setMenu(null)}
        onTogglePin={() => menu && togglePin(menu.id)}
        onToggleVisibility={() => menu && toggleVisibility(menu.id)}
        onDelete={() => menu && remove(menu.id)}
        pinned={!!shorts.find((s) => s.id === menu?.id)?.pinned}
        isPrivate={!!shorts.find((s) => s.id === menu?.id)?.is_private}
      />
    </View>
  );
}

function LikedGrid({
  isMe,
  items,
  cardWidth,
  onOpen,
}: {
  isMe: boolean;
  items: ProfileShort[] | null;
  cardWidth: number;
  onOpen: () => void;
}) {
  if (!isMe) return <Text style={styles.empty}>좋아요한 영상은 본인만 볼 수 있어요</Text>;
  if (items === null) return <ActivityIndicator color={INK} style={{ marginTop: 32 }} />;
  if (items.length === 0) return <Text style={styles.empty}>좋아요한 영상이 아직 없어요</Text>;
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <ShortCard key={item.id} item={item} width={cardWidth} onPress={onOpen} />
      ))}
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <>
      <View style={styles.statDivider} />
      <View style={styles.stat}>
        <Text style={styles.statValue}>{formatStat(value)}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </>
  );
}

function ActionButton({ label, onPress, outline = false }: { label: string; onPress: () => void; outline?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.actionFlex, outline ? styles.outline : styles.soft]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

function ShareButton({ onPress, soft = false }: { onPress: () => void; soft?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="공유"
      onPress={onPress}
      style={[styles.shareButton, soft ? styles.soft : styles.outline]}
    >
      <ShareBoxIcon />
    </Pressable>
  );
}

function TabButton({
  selected,
  label,
  icon,
  onPress,
}: {
  selected: boolean;
  label: string;
  icon?: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.tab}
    >
      <View style={styles.tabLabel}>
        {icon}
        <Text style={[styles.tabText, selected ? styles.tabTextOn : styles.tabTextOff]}>{label}</Text>
      </View>
      <View style={selected ? styles.tabLineOn : styles.tabLineOff} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  header: {
    height: 44,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  handle: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontFamily: fontFamily.body.bold,
    fontSize: 16,
    lineHeight: 22,
    color: INK,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  body: { paddingTop: 8, paddingHorizontal: layout.screenMargin, paddingBottom: 120, gap: 16 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarWrap: { width: 84, height: 84 },
  avatar: { width: 84, height: 84, borderRadius: radius.full },
  avatarBadge: { position: 'absolute', left: 60, top: 60 },
  names: { flex: 1, gap: 4 },
  nickname: { fontFamily: fontFamily.body.bold, fontSize: 18, lineHeight: 25, color: INK },
  school: { fontFamily: fontFamily.body.medium, fontSize: 11, lineHeight: 15, color: MUTED },
  stats: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  statDivider: { width: 1, height: 28, backgroundColor: DIVIDER },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: fontFamily.body.bold, fontSize: 17, lineHeight: 24, color: INK },
  statLabel: { fontFamily: fontFamily.body.regular, fontSize: 11, lineHeight: 15, color: MUTED },
  actions: { flexDirection: 'row', gap: 8 },
  actionFlex: { flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  soft: { backgroundColor: SOFT },
  outline: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border.default },
  follow: { backgroundColor: colors.bg.brand },
  followText: { fontFamily: fontFamily.body.bold, fontSize: 14, lineHeight: 20, color: '#FFFFFF' },
  actionText: { fontFamily: fontFamily.body.bold, fontSize: 14, lineHeight: 20, color: INK },
  shareButton: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  status: { flex: 1, alignItems: 'stretch', justifyContent: 'center', gap: 8, paddingHorizontal: layout.screenMargin },
  blockedBox: { alignItems: 'stretch', gap: 8, paddingVertical: 24 },
  blockedTitle: { textAlign: 'center', fontFamily: fontFamily.body.bold, fontSize: 16, lineHeight: 22, color: INK },
  blockedSub: { textAlign: 'center', marginBottom: 12, fontFamily: fontFamily.body.regular, fontSize: 12, lineHeight: 17, color: MUTED },
  mutuals: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mutualAvatars: { flexDirection: 'row' },
  mutualAvatar: { width: 20, height: 20, borderRadius: radius.full },
  mutualText: { flexShrink: 1, fontFamily: fontFamily.body.regular, fontSize: 11, lineHeight: 15, color: MUTED },
  mutualNames: { fontFamily: fontFamily.body.bold, color: '#5E6B63' },
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', gap: 8 },
  tabLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tabText: { fontSize: 13, lineHeight: 18 },
  tabTextOn: { fontFamily: fontFamily.body.bold, color: INK },
  tabTextOff: { fontFamily: fontFamily.body.medium, color: '#A3AEA7' },
  tabLineOn: { alignSelf: 'stretch', height: 2.5, backgroundColor: colors.bg.brand },
  tabLineOff: { alignSelf: 'stretch', height: 1, backgroundColor: colors.border.default },
  chips: { gap: 6 },
  chip: { height: 30, paddingHorizontal: 12, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: INK },
  chipOff: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border.default },
  chipText: { fontSize: 12, lineHeight: 17 },
  chipTextOn: { fontFamily: fontFamily.body.bold, color: '#FFFFFF' },
  chipTextOff: { fontFamily: fontFamily.body.medium, color: '#5E6B63' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  empty: { textAlign: 'center', marginTop: 32, fontFamily: fontFamily.body.medium, fontSize: 13, color: MUTED },
});
