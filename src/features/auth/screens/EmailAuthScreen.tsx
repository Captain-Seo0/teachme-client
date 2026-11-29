import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, Pressable, StyleSheet, Text, View, TextInput as RNTextInput } from 'react-native';

import { Checkbox } from '@/components/Checkbox';
import { TextInput } from '@/components/TextInput';
import { OnboardingLayout } from '@/features/onboarding/components/OnboardingLayout';
import { colors, fontFamily, spacing, typography } from '@/theme';

import { PasswordRules } from '../components/PasswordRules';
import { PasswordToggle } from '../components/PasswordToggle';
import { signInWithEmail, signUpWithEmail } from '../authService';
import { toAuthMessage } from '../authErrors';
import { validateEmail, validateNewPassword, validatePassword } from '../validation';

// Source: Figma "이메일 로그인" (16:235) and "이메일 회원가입 - 입력" (16:261).
// Figma has no name field; the display name (활동명) is collected in onboarding step 1.

type Mode = 'login' | 'signup';

const copy = {
  login: {
    title: '돌아오신 것을\n환영해요!',
    subtitle: '이메일과 비밀번호를 입력해 주세요.',
    submit: '시작하기',
  },
  signup: {
    title: '이메일로\n수업을 시작해볼까요?',
    subtitle: '로그인에 사용할 이메일과 비밀번호를 입력해 주세요.',
    submit: '가입하기',
  },
} as const;

// Figma checkbox-to-label gap (not in the spacing scale).
const TERMS_GAP = 10;
const TERMS_REQUIRED = '이용약관 및 개인정보 처리방침에 동의해 주세요.';

// Terms / find-email / find-password have no destination yet.
function comingSoon(what: string) {
  Alert.alert(what, '아직 준비 중이에요.');
}

export function EmailAuthScreen({ mode }: { mode: Mode }) {
  const router = useRouter();
  const c = copy[mode];
  const signup = mode === 'signup';
  const passwordRef = useRef<ComponentRef<typeof RNTextInput>>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  async function submit() {
    if (submitting) return;
    const nextEmailError = validateEmail(email) ?? undefined;
    const nextPasswordError =
      (signup ? validateNewPassword(password) : validatePassword(password)) ?? undefined;
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setFormError(undefined);
    if (nextEmailError || nextPasswordError) return;
    if (signup && !agreed) {
      setFormError(TERMS_REQUIRED);
      return;
    }

    setSubmitting(true);
    try {
      if (!signup) {
        await signInWithEmail(email, password);
        // On success the root layout reacts to the new session.
      } else {
        const { needsEmailConfirmation } = await signUpWithEmail(email, password);
        // New users (no profile yet) are routed to onboarding by the root layout.
        if (needsEmailConfirmation) setConfirmationSent(true);
      }
    } catch (e) {
      setFormError(toAuthMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(onboarding)/login');
  }

  if (confirmationSent) {
    return (
      <OnboardingLayout
        title={'메일함을\n확인해 주세요'}
        onBack={goBack}
        cta={{ label: '로그인하러 가기', onPress: () => router.replace('/(onboarding)/email-login') }}
      >
        <Text accessibilityLiveRegion="polite" style={styles.notice}>
          확인 메일을 보냈어요. 메일함에서 인증을 마친 뒤 로그인해 주세요.
        </Text>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout
      title={c.title}
      subtitle={c.subtitle}
      scrollToEndOnKeyboard
      onBack={goBack}
      cta={{ label: c.submit, onPress: submit, loading: submitting }}
    >
      <View style={styles.form}>
        <TextInput
          label="이메일"
          placeholder="teachme@gmail.com"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setEmailError(undefined);
          }}
          error={emailError}
          disabled={submitting}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />

        <View style={styles.passwordBlock}>
          <TextInput
            ref={passwordRef}
            label="비밀번호"
            placeholder="비밀번호를 입력해 주세요"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setPasswordError(undefined);
            }}
            error={passwordError}
            disabled={submitting}
            secureTextEntry={!showPassword}
            rightAccessory={
              <PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />
            }
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={signup ? 'new-password' : 'current-password'}
            textContentType={signup ? 'newPassword' : 'password'}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          {signup ? <PasswordRules password={password} /> : null}
        </View>

        {signup ? (
          <View style={styles.terms}>
            <View style={styles.flex}>
              <Checkbox
                checked={agreed}
                disabled={submitting}
                label="(필수) 이용약관 및 개인정보 처리방침 동의"
                onChange={(next) => {
                  setAgreed(next);
                  if (next && formError === TERMS_REQUIRED) setFormError(undefined);
                }}
              />
            </View>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="이용약관 및 개인정보 처리방침 보기"
              hitSlop={spacing[8]}
              onPress={() => comingSoon('이용약관 및 개인정보 처리방침')}
            >
              <Text style={styles.termsLink}>보기</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.findRow}>
            <Pressable hitSlop={spacing[8]} onPress={() => comingSoon('이메일 찾기')}>
              <Text style={styles.findText}>이메일 찾기</Text>
            </Pressable>
            <View style={styles.divider} />
            <Pressable hitSlop={spacing[8]} onPress={() => comingSoon('비밀번호 찾기')}>
              <Text style={styles.findText}>비밀번호 찾기</Text>
            </Pressable>
          </View>
        )}

        {formError ? (
          <Text accessibilityLiveRegion="polite" style={styles.formError}>
            {formError}
          </Text>
        ) : null}
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  form: { gap: spacing[20] },
  passwordBlock: { gap: spacing[8] },
  terms: { flexDirection: 'row', alignItems: 'center', gap: TERMS_GAP },
  termsLink: {
    ...typography.body2,
    fontFamily: fontFamily.body.medium,
    color: colors.text.tertiary,
    textDecorationLine: 'underline',
  },
  findRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[16] },
  findText: { ...typography.body1, color: colors.text.secondary },
  divider: { width: 1, height: 12, backgroundColor: colors.border.strong },
  formError: { ...typography.caption, color: colors.semantic.error },
  notice: { ...typography.body1, color: colors.text.secondary },
});
