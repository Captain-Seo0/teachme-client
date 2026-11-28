import type { AiStudent } from '@/types/profile';

// Mirrors the TOK-01 feed item (GET /feed, teachme-server docs/api-spec.md), mapped in api.ts.
// Mock data (mockFeed.ts) is used unless EXPO_PUBLIC_TEACHTOK_MOCK=false.
export type FeedTab = 'recommended' | 'popular' | 'school' | 'following';

export type FeedItem = {
  id: string;
  title: string;
  /** Signed URL (60 min) of the rendered shortform. Null while using mock data without a video. */
  video_url: string | null;
  duration_sec: number;
  ai_generated: boolean;
  subject_name: string;
  unit_name: string;
  ai_student: { key: AiStudent; name: string } | null;
  author: { id: string; nickname: string; avatar_key: string };
  like_count: number;
  comment_count: number;
  viewer: { liked: boolean; saved: boolean; following: boolean };
  hashtags: string[];
};

/** A comment on a shortform. `replies` is one level deep (Figma "답글 펼침"). */
export type FeedComment = {
  id: string;
  author: { id: string; nickname: string };
  body: string;
  created_at: string;
  /** True when the commenter is the shortform's author (shows the "작성자" badge). */
  is_author: boolean;
  replies: FeedComment[];
};

/** A friend shown in the share sheet's "친구에게 보내기" row. */
export type ShareFriend = { id: string; name: string };
