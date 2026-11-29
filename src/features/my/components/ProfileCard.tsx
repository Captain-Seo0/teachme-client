import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';
import type { Profile } from '@/types/profile';
import { AVATAR_IMAGES } from '@/features/teachtok/constants';
import { avatarIndexFor } from '@/features/teachtok/utils';

import { Card, CARD_PADDING, Chevron } from './parts';

const AVATAR = 48;

type Props = { profile: Profile; followers: number; onPress: () => void };

// Source: Figma 마이페이지 프로필 (16:1304). The @handle is not shown: the DB has no handle column.
export function ProfileCard({ profile, followers, onPress }: Props) {
  const avatar = profile.avatar_url
    ? { uri: profile.avatar_url }
    : AVATAR_IMAGES[avatarIndexFor(profile.id, AVATAR_IMAGES.length)];

  return (
    <Card>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
        <Image source={avatar} style={styles.avatar} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {profile.nickname}
          </Text>
          <Text style={styles.meta}>{`팔로워 ${followers}`}</Text>
        </View>
        <Chevron />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: CARD_PADDING },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: radius.full, backgroundColor: colors.green[100] },
  info: { flex: 1, gap: spacing[4] },
  name: { ...typography.title1, color: colors.text.primary },
  meta: { ...typography.caption, color: colors.text.tertiary },
});
