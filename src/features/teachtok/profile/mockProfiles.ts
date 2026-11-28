import type { ProfileData, ProfileShort } from './types';

// TODO(server): replace with public_profiles + shortforms/likes counts once the endpoints exist.
const s = (
  id: string,
  title: string,
  subject: string,
  view_count: number,
  bg: string,
  glyph: string,
  glyphColor: string,
  glyphSize = 40,
  extra: Partial<ProfileShort> = {},
  ruled = false,
): ProfileShort => ({ id, title, subject, view_count, style: { bg, glyph, glyphColor, glyphSize, ruled }, ...extra });

const DARK_GREEN = '#2F5B2C';
const INK = '#1B2620';
const MINT = '#E4F6E9';
const PAPER = '#FFFDFA';

export const ME_ID = 'me';

export const MOCK_PROFILES: Record<string, ProfileData> = {
  [ME_ID]: {
    id: ME_ID,
    handle: 'minjilove_09',
    nickname: '뜨거운남자김연준',
    school_label: '미림마이스터고 · 2학년',
    avatar_index: 0,
    followers: 128,
    following: 93,
    likes: 2847,
    shorts: [
      s('m1', '항상성과 몸의 조절 3분 요약', '생명과학Ⅰ', 7800, DARK_GREEN, '◎', '#A6E07A', 40, { pinned: true }),
      s('m2', '몰 개념 오개념 깨기', '화학Ⅰ', 6400, PAPER, 'H₂O', '#2F6FE4', 30, {}, true),
      s('m3', '화학 평형 한 번에 정리', '화학Ⅰ', 5100, INK, '⇌', '#2CD05D'),
      s('m4', '세포 분열 단계 비교', '생명과학Ⅰ', 3200, MINT, '∑', '#17803A', 40, { is_private: true }),
      s('m5', '삼투압 깐깐이 질문 답변', '생명과학Ⅰ', 2900, DARK_GREEN, 'Δ', '#FFF1A0'),
      s('m6', '광합성 vs 세포호흡', '생명과학Ⅰ', 1800, PAPER, '∫', '#E2553F', 40, {}, true),
    ],
  },
  u1: {
    id: 'u1',
    handle: 'teachme12',
    nickname: '수능만점_민혁',
    school_label: '대치고 · 3학년',
    avatar_index: 1,
    followers: 45000,
    following: 143,
    likes: 382000,
    mutuals: { names: 'id22320님, 연준님', extra: 3 },
    shorts: [
      s('o1', '삼각함수 그래프 3분 정리', '수학Ⅰ', 124000, PAPER, 'sin', '#25B851', 30, { pinned: true }, true),
      s('o2', '정적분 넓이 직관으로 이해', '미적분', 88000, DARK_GREEN, '∫', '#FFF1A0'),
      s('o3', '극한의 성질 오개념 3가지', '미적분', 61000, INK, 'lim', '#2CD05D', 28),
      s('o4', '호도법 왜 쓰는 걸까?', '수학Ⅰ', 47000, MINT, 'π', '#17803A'),
      s('o5', '수열의 합 공식 유도', '수학Ⅰ', 39000, PAPER, '∑', '#2F6FE4', 40, {}, true),
      s('o6', '지수·로그 한 장 정리', '수학Ⅰ', 25000, DARK_GREEN, '√', '#A6E07A'),
    ],
  },
};

/** Any user id without a mock gets a generic profile so every avatar/name in the feed opens something. */
export function getMockProfile(userId: string): ProfileData {
  return (
    MOCK_PROFILES[userId] ?? {
      ...MOCK_PROFILES.u1,
      id: userId,
      handle: userId,
      nickname: userId,
      avatar_index: 2,
      followers: 12,
      following: 8,
      likes: 40,
      mutuals: undefined,
      shorts: MOCK_PROFILES.u1.shorts.slice(0, 3),
    }
  );
}
