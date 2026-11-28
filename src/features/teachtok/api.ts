import { callFunction } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { STUDENT_INFO } from '@/features/onboarding/constants';
import type { AiStudent } from '@/types/profile';

import { MOCK_FEED } from './mockFeed';
import type { FeedItem, FeedTab } from './types';
import type { ReportTarget } from './moderation/moderationStore';

// Server wiring for TeachTok. Until the teachme-server migrations are applied to the Supabase project,
// the screens run on mock data. Set EXPO_PUBLIC_TEACHTOK_MOCK=false in .env to use the real backend.
export const USE_MOCK = process.env.EXPO_PUBLIC_TEACHTOK_MOCK !== 'false';

export const FEED_PAGE_SIZE = 10;

/** Failure with a Korean message that is safe to show to the user. */
export class TeachTokError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TeachTokError';
  }
}

const GENERIC = '잠시 후 다시 시도해 주세요.';

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new TeachTokError('로그인이 필요해요.');
  return data.user.id;
}

function fail(error: { message: string } | null, fallback = GENERIC): void {
  if (!error) return;
  throw new TeachTokError(/network|fetch/i.test(error.message) ? '네트워크 연결을 확인해 주세요.' : fallback);
}

// --- feed ---------------------------------------------------------------------------------------

type FeedResponse = {
  items: {
    id: string;
    title: string;
    video_url: string | null;
    duration_sec: number;
    ai_generated: boolean;
    subject_name: string;
    unit_name: string | null;
    ai_student: AiStudent | null;
    author: { id: string; nickname: string; avatar: string };
    like_count: number;
    comment_count: number;
    viewer: { liked: boolean; saved: boolean; following: boolean };
  }[];
  next_offset: number | null;
};

export type FeedPage = { items: FeedItem[]; nextOffset: number | null };

export async function fetchFeed(tab: FeedTab, offset: number): Promise<FeedPage> {
  if (USE_MOCK) {
    const items = tab === 'following' ? MOCK_FEED.filter((i) => i.viewer.following) : MOCK_FEED;
    return { items, nextOffset: null };
  }
  try {
    const res = await callFunction<FeedResponse>(
      `feed?tab=${tab}&limit=${FEED_PAGE_SIZE}&offset=${offset}`,
      undefined,
      'GET',
    );
    return {
      items: res.items.map((r) => ({
        id: r.id,
        title: r.title,
        video_url: r.video_url,
        duration_sec: r.duration_sec,
        ai_generated: r.ai_generated,
        subject_name: r.subject_name,
        unit_name: r.unit_name ?? '',
        ai_student: r.ai_student ? { key: r.ai_student, name: STUDENT_INFO[r.ai_student].name } : null,
        author: { id: r.author.id, nickname: r.author.nickname, avatar_key: r.author.avatar },
        like_count: r.like_count,
        comment_count: r.comment_count,
        viewer: r.viewer,
        hashtags: [r.subject_name, r.unit_name].filter((t): t is string => !!t),
      })),
      nextOffset: res.next_offset,
    };
  } catch {
    throw new TeachTokError('피드를 불러오지 못했어요.');
  }
}

// --- likes / saves / follows --------------------------------------------------------------------

async function toggleRow(table: 'shortform_likes' | 'shortform_saves', shortformId: string, on: boolean) {
  const userId = await currentUserId();
  if (on) {
    const { error } = await supabase.from(table).insert({ shortform_id: shortformId, user_id: userId });
    // 23505 = already there (double tap); the end state is what the user wanted.
    if (error && error.code !== '23505') fail(error);
  } else {
    const { error } = await supabase.from(table).delete().eq('shortform_id', shortformId).eq('user_id', userId);
    fail(error);
  }
}

export async function setLiked(shortformId: string, liked: boolean): Promise<void> {
  if (USE_MOCK) return;
  await toggleRow('shortform_likes', shortformId, liked);
}

export async function setSaved(shortformId: string, saved: boolean): Promise<void> {
  if (USE_MOCK) return;
  await toggleRow('shortform_saves', shortformId, saved);
}

export async function setFollowing(userId: string, following: boolean): Promise<void> {
  if (USE_MOCK) return;
  const me = await currentUserId();
  if (following) {
    const { error } = await supabase.from('follows').insert({ follower_id: me, followee_id: userId });
    if (error && error.code !== '23505') fail(error);
  } else {
    const { error } = await supabase.from('follows').delete().eq('follower_id', me).eq('followee_id', userId);
    fail(error);
  }
}

// --- blocks / reports ---------------------------------------------------------------------------

export async function fetchBlockedIds(): Promise<string[]> {
  if (USE_MOCK) return [];
  const { data, error } = await supabase.from('user_blocks').select('blocked_id');
  fail(error);
  return (data ?? []).map((r) => r.blocked_id as string);
}

/** The server also removes follows in both directions (trigger on user_blocks). */
export async function setBlocked(userId: string, blocked: boolean): Promise<void> {
  if (USE_MOCK) return;
  const me = await currentUserId();
  if (blocked) {
    const { error } = await supabase.from('user_blocks').insert({ blocker_id: me, blocked_id: userId });
    if (error && error.code !== '23505') fail(error);
  } else {
    const { error } = await supabase.from('user_blocks').delete().eq('blocker_id', me).eq('blocked_id', userId);
    fail(error);
  }
}

export async function sendReport(target: ReportTarget, targetId: string, reason: string): Promise<void> {
  if (USE_MOCK) return;
  const me = await currentUserId();
  const { error } = await supabase
    .from('content_reports')
    .insert({ reporter_id: me, target_type: target, target_id: targetId, reason });
  // 23505 = this user already reported this target; treat as success.
  if (error && error.code !== '23505') fail(error);
}
