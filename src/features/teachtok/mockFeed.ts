import type { FeedComment, FeedItem, ShareFriend } from './types';

// TODO(server): replace with GET /functions/v1/api/feed once the endpoint exists (docs/api-spec.md).
// Public sample clips are used only so the player can be tried on a phone.
const SAMPLE = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample';

export const MOCK_FEED: FeedItem[] = [
  {
    id: 'mock-1',
    title: '광합성, 빛에너지가 포도당이 되는 과정',
    video_url: `${SAMPLE}/ForBiggerBlazes.mp4`,
    duration_sec: 15,
    ai_generated: true,
    subject_name: '과학',
    unit_name: '광합성',
    ai_student: { key: 'chorongi', name: '초롱이' },
    author: { id: 'u1', nickname: 'teachme12', avatar_key: 'mint' },
    like_count: 293,
    comment_count: 32,
    viewer: { liked: false, saved: false, following: false },
    hashtags: ['과학', '광합성', '중3'],
  },
  {
    id: 'mock-2',
    title: '임진왜란이 조선에 남긴 것',
    video_url: `${SAMPLE}/ForBiggerEscapes.mp4`,
    duration_sec: 15,
    ai_generated: true,
    subject_name: '한국사',
    unit_name: '임진왜란',
    ai_student: { key: 'dapdapi', name: '답답이' },
    author: { id: 'u2', nickname: 'history_king', avatar_key: 'peach' },
    like_count: 1204,
    comment_count: 87,
    viewer: { liked: true, saved: false, following: true },
    hashtags: ['한국사', '임진왜란', '고1'],
  },
  {
    id: 'mock-3',
    title: '이차방정식 근의 공식 유도하기',
    video_url: `${SAMPLE}/ForBiggerFun.mp4`,
    duration_sec: 60,
    ai_generated: true,
    subject_name: '수학',
    unit_name: '이차방정식',
    ai_student: { key: 'kkanjogi', name: '깐족이' },
    author: { id: 'u3', nickname: 'mathmate', avatar_key: 'sky' },
    like_count: 58,
    comment_count: 4,
    viewer: { liked: false, saved: true, following: false },
    hashtags: ['수학', '이차방정식', '중3'],
  },
  {
    id: 'mock-4',
    title: '영상 없는 카드 (video_url null 상태 확인용)',
    video_url: null,
    duration_sec: 45,
    ai_generated: false,
    subject_name: '영어',
    unit_name: '현재완료',
    ai_student: { key: 'ttokttogi', name: '똑똑이' },
    author: { id: 'u4', nickname: 'eng_note', avatar_key: 'lemon' },
    like_count: 0,
    comment_count: 0,
    viewer: { liked: false, saved: false, following: false },
    hashtags: ['영어', '현재완료'],
  },
];

const ago = (sec: number) => new Date(Date.now() - sec * 1000).toISOString();

// TODO(server): replace with rows of shortform_comments (+ replies) joined with public_profiles.
export const MOCK_COMMENTS: FeedComment[] = [
  { id: 'c1', author: { id: 'id22320', nickname: 'id22320' }, body: '정말 잘 가르치시네요. 살짝 놀랍습니다.', created_at: ago(2 * 86400), is_author: false, replies: [] },
  { id: 'c2', author: { id: 'yeonjunkim09', nickname: 'yeonjunkim09' }, body: '해당 개념은 어떻게 이루어지는지 궁금합니다.', created_at: ago(3600), is_author: false, replies: [] },
  {
    id: 'c3',
    author: { id: 'givemethescore', nickname: 'givemethescore' },
    body: '안녕하세요. 친구추가 부탁드려요.',
    created_at: ago(7 * 86400),
    is_author: false,
    replies: [
      { id: 'c3r1', author: { id: 'u1', nickname: 'teachme12' }, body: '반가워요! 팔로우했어요 :)', created_at: ago(5 * 86400), is_author: true, replies: [] },
    ],
  },
  { id: 'c4', author: { id: 'therealstudent', nickname: 'therealstudent' }, body: 'AI 반응 개꿀잼이누 ㅋㅋ 엌ㅋㅋㅋ', created_at: ago(3600), is_author: false, replies: [] },
];

// TODO(server): friends = follows in both directions (see DM spec, currently on hold).
export const MOCK_FRIENDS: ShareFriend[] = [
  { id: 'id22320', name: 'id22320' },
  { id: 'yeonjun', name: '연준' },
  { id: 'givemethescore', name: '점수주세요' },
  { id: 'therealstudent', name: '진짜학생' },
  { id: 'seojun', name: '서준' },
  { id: 'sujin', name: '수진' },
];
