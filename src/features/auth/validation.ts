import { MIN_PASSWORD_LENGTH } from './constants';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns a Korean error message, or null when valid. */
export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return '이메일을 입력해 주세요.';
  if (!EMAIL_PATTERN.test(email)) return '올바른 이메일 형식이 아니에요.';
  return null;
}

/** Returns a Korean error message, or null when valid. */
export function validatePassword(value: string): string | null {
  if (!value) return '비밀번호를 입력해 주세요.';
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 해요.`;
  }
  return null;
}

export type PasswordRules = { letter: boolean; number: boolean; length: boolean };

/** Per-rule status shown under the sign-up password field. */
export function checkPasswordRules(value: string): PasswordRules {
  return {
    letter: /[A-Za-z]/.test(value),
    number: /\d/.test(value),
    length: value.length >= MIN_PASSWORD_LENGTH,
  };
}

/** Sign-up password: letter + number + minimum length. Returns a Korean error message, or null when valid. */
export function validateNewPassword(value: string): string | null {
  if (!value) return '비밀번호를 입력해 주세요.';
  const rules = checkPasswordRules(value);
  if (!rules.length) return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 해요.`;
  if (!rules.letter || !rules.number) return '영문과 숫자를 모두 포함해 주세요.';
  return null;
}
