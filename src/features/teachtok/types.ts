import type { AiStudent } from '@/types/profile';

// Mirrors the TOK-01 feed item (GET feed). The backend is not wired yet; see mockFeed.ts.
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
  ai_student: { key: AiStudent; name: string };
  author: { id: string; nickname: string; avatar_key: string };
  like_count: number;
  comment_count: number;
  viewer: { liked: boolean; saved: boolean; following: boolean };
  hashtags: string[];
};
