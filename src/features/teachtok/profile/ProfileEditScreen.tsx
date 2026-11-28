import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/features/auth/AuthProvider';
import { showComingSoon } from '@/features/home/comingSoon';
import { NICKNAME_MAX, NICKNAME_MIN } from '@/features/onboarding/constants';
import { colors, fontFamily, layout, radius } from '@/theme';

import { updateMyNickname, USE_MOCK } from '../api';
import { BackIcon, Chevron16Icon } from '../components/ProfileIcons';
import { AVATAR_IMAGES } from '../constants';
import { ME_ID, MOCK_PROFILES } from './mockProfiles';
import { getMyEdits, saveMyEdits } from './profileStore';

// Source: Figma TOK profile edit (node 4:5652), 375 x 812.
const INK = '#1B2620';
const MUTED = '#8A968F';
const HINT = '#A3AEA7';
const AVATAR_CHOICES = AVATAR_IMAGES.slice(0, 7);
// Selectable subjects (Figma 관심 과목); the first chips are on in the design.
const SUBJECT_CHOICES = ['생명과학Ⅰ', '화학Ⅰ', '수학Ⅰ', '국어', '영어', '한국사', '물리학Ⅰ'];
const HANDLE_PATTERN = /^[a-z0-9_.]{4,20}$/;

export default function ProfileEditScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile: myProfile } = useAuth();
  const initial = getMyEdits();
  const [avatarIndex, setAvatarIndex] = useState(initial.avatar_index);
  const [nickname, setNickname] = useState(USE_MOCK ? initial.nickname : (myProfile?.nickname ?? initial.nickname));
  const [saving, setSaving] = useState(false);
  const [handle, setHandle] = useState(initial.handle);
  const [interests, setInterests] = useState(initial.interests);
  const [schoolPublic, setSchoolPublic] = useState(initial.school_public);
  const [focused, setFocused] = useState<'nickname' | 'handle' | null>('nickname');

  const me = MOCK_PROFILES[ME_ID];
  const schoolLabel = USE_MOCK
    ? me.school_label.replace('마이스터고', '마이스터고등학교')
    : [myProfile?.school_name, myProfile?.grade ? `${myProfile.grade}학년` : null].filter(Boolean).join(' · ');

  const toggleInterest = (name: string) =>
    setInterests((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]));

  const save = () => {
    const trimmed = nickname.trim();
    if (trimmed.length < NICKNAME_MIN || trimmed.length > NICKNAME_MAX) {
      Alert.alert('닉네임을 확인해 주세요', `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자로 적어 주세요.`);
      return;
    }
    if (USE_MOCK && !HANDLE_PATTERN.test(handle)) {
      Alert.alert('아이디를 확인해 주세요', '영문 소문자, 숫자, 밑줄(_), 마침표(.)로 4~20자여야 해요.');
      return;
    }
    // Only the nickname is stored on the server. TODO(server): avatar, handle, interests, school visibility.
    saveMyEdits({ handle, nickname: trimmed, avatar_index: avatarIndex, interests, school_public: schoolPublic });
    if (USE_MOCK) {
      router.back();
      return;
    }
    if (saving) return;
    setSaving(true);
    updateMyNickname(trimmed)
      .then(() => router.back())
      .catch((e: unknown) =>
        Alert.alert('저장하지 못했어요', e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.'),
      )
      .finally(() => setSaving(false));
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { marginTop: insets.top + 4 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" hitSlop={8} onPress={() => router.back()}>
          <BackIcon />
        </Pressable>
        <Text style={styles.title} pointerEvents="none">
          프로필 편집
        </Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={save}>
          <Text style={styles.save}>저장</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.avatarBlock}>
          <Image source={AVATAR_CHOICES[avatarIndex % AVATAR_CHOICES.length]} style={styles.avatarBig} />
          <View style={styles.choices}>
            {AVATAR_CHOICES.map((src, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`캐릭터 ${i + 1}`}
                accessibilityState={{ selected: i === avatarIndex }}
                onPress={() => (USE_MOCK ? setAvatarIndex(i) : showComingSoon())}
                style={[styles.choice, i === avatarIndex && styles.choiceOn]}
              >
                <Image source={src} style={styles.choiceImage} />
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={showComingSoon}>
            <Text style={styles.photoLink}>사진으로 변경</Text>
          </Pressable>
        </View>

        <Field label="닉네임">
          <TextInput
            value={nickname}
            onChangeText={setNickname}
            maxLength={NICKNAME_MAX}
            onFocus={() => setFocused('nickname')}
            onBlur={() => setFocused(null)}
            style={[styles.input, focused === 'nickname' && styles.inputFocus]}
          />
        </Field>

        {USE_MOCK ? (
        <Field label="아이디" hint="아이디는 30일에 한 번만 바꿀 수 있어요">
          <View style={[styles.input, styles.inputRow, focused === 'handle' && styles.inputFocus]}>
            <Text style={styles.at}>@</Text>
            <TextInput
              value={handle}
              onChangeText={(t) => setHandle(t.toLowerCase())}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
              onFocus={() => setFocused('handle')}
              onBlur={() => setFocused(null)}
              style={styles.inputBare}
            />
          </View>
        </Field>
        ) : null}

        <Field label="학교 · 학년">
          <Pressable accessibilityRole="button" onPress={showComingSoon} style={[styles.input, styles.inputRow]}>
            <Text style={[styles.inputBare, styles.schoolText]}>{schoolLabel}</Text>
            <Chevron16Icon />
          </Pressable>
        </Field>

        <Field label="관심 과목" hint="프로필 필터에 표시돼요" hintColor={HINT}>
          <View style={styles.chips}>
            {SUBJECT_CHOICES.map((name) => {
              const on = interests.includes(name);
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => toggleInterest(name)}
                  style={[styles.chip, on ? styles.chipOn : styles.chipOff]}
                >
                  <Text style={[styles.chipText, on ? styles.chipTextOn : styles.chipTextOff]}>{name}</Text>
                </Pressable>
              );
            })}
          </View>
        </Field>

        <View style={styles.toggleRow}>
          <View style={styles.toggleText}>
            <Text style={styles.label}>학교 정보 공개</Text>
            <Text style={styles.hint}>같은 학교 친구에게 내 프로필이 추천돼요</Text>
          </View>
          <Switch
            value={schoolPublic}
            onValueChange={setSchoolPublic}
            trackColor={{ false: colors.border.strong, true: colors.bg.brand }}
            thumbColor="#FFFFFF"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  hint,
  hintColor = MUTED,
  children,
}: {
  label: string;
  hint?: string;
  hintColor?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldHead}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={[styles.hint, { color: hintColor }]}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  header: { height: 44, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: fontFamily.body.bold, fontSize: 16, lineHeight: 22, color: INK },
  save: { fontFamily: fontFamily.body.bold, fontSize: 15, lineHeight: 21, color: colors.text.brand },
  body: { paddingTop: 4, paddingHorizontal: layout.screenMargin, gap: 20 },
  avatarBlock: { alignItems: 'center', gap: 12 },
  avatarBig: { width: 80, height: 80, borderRadius: radius.full },
  choices: { flexDirection: 'row', gap: 6 },
  choice: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  choiceOn: { borderColor: colors.bg.brand },
  choiceImage: { width: 32, height: 32, borderRadius: 16 },
  photoLink: { fontFamily: fontFamily.body.medium, fontSize: 13, lineHeight: 18, color: colors.text.brand },
  field: { gap: 8 },
  fieldHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: fontFamily.body.bold, fontSize: 13, lineHeight: 18, color: INK },
  hint: { fontFamily: fontFamily.body.regular, fontSize: 12, lineHeight: 17, color: MUTED },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: '#FFFFFF',
    fontFamily: fontFamily.body.medium,
    fontSize: 15,
    color: INK,
  },
  inputFocus: { borderWidth: 1.5, borderColor: colors.bg.brand },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  inputBare: { flex: 1, padding: 0, fontFamily: fontFamily.body.medium, fontSize: 15, color: INK },
  at: { fontFamily: fontFamily.body.medium, fontSize: 15, color: HINT },
  schoolText: { lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, columnGap: 6 },
  chip: { height: 30, paddingHorizontal: 14, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: INK },
  chipOff: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border.default },
  chipText: { fontSize: 12, lineHeight: 17 },
  chipTextOn: { fontFamily: fontFamily.body.bold, color: '#FFFFFF' },
  chipTextOff: { fontFamily: fontFamily.body.medium, color: '#5E6B63' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleText: { gap: 2, flexShrink: 1 },
});
