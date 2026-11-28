import { callFunction } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { STUDENT_INFO } from '@/features/onboarding/constants';
import type { AiStudent } from '@/types/profile';

import { MOCK_COMMENTS, MOCK_FEED } from './mockFeed';
import { getMockProfile } from './profile/mockProfiles';
import type { ProfileData, ProfileShort } from './profile/types';
import type { FeedComment, FeedItem, FeedTab } from './types';
import { avatarIndexFor } from './utils';
import { AVATAR_IMAGES } from './constants';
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

// --- comments -----------------------------------------------------------------------------------

type CommentRow = {
  id: string;
  parent_id: string | null;
  author_id: string;
  author_nickname: string;
  body: string;
  created_at: string;
  is_author: boolean;
};

/** Top-level comments with their replies (one level), oldest first. */
export async function fetchComments(shortformId: string): Promise<FeedComment[]> {
  if (USE_MOCK) return MOCK_COMMENTS;
  const { data, error } = await supabase.rpc('get_shortform_comments', { p_shortform_id: shortformId });
  fail(error, '댓글을 불러오지 못했어요.');
  const rows = (data ?? []) as CommentRow[];
  const toComment = (r: CommentRow): FeedComment => ({
    id: r.id,
    author: { id: r.author_id, nickname: r.author_nickname },
    body: r.body,
    created_at: r.created_at,
    is_author: r.is_author,
    replies: [],
  });
  const top = new Map<string, FeedComment>();
  rows.filter((r) => !r.parent_id).forEach((r) => top.set(r.id, toComment(r)));
  // Replies whose parent is hidden (e.g. a blocked user's comment) are dropped with it.
  rows.filter((r) => r.parent_id).forEach((r) => top.get(r.parent_id as string)?.replies.push(toComment(r)));
  return [...top.values()];
}

export async function postComment(shortformId: string, body: string, parentId: string | null): Promise<void> {
  if (USE_MOCK) return;
  const me = await currentUserId();
  const { error } = await supabase
    .from('shortform_comments')
    .insert({ shortform_id: shortformId, user_id: me, body, parent_id: parentId });
  fail(error, '댓글을 등록하지 못했어요.');
}

// --- profile ------------------------------------------------------------------------------------

type ProfileRow = {
  id: string;
  nickname: string;
  avatar: string;
  school_name: string | null;
  grade: number | null;
  follower_count: number;
  following_count: number;
  like_count: number;
  viewer_following: boolean;
  mutual_names: string[];
  mutual_count: number;
};

// Cards without a thumbnail get a stable color from the id (thumbnails live in a private bucket).
const CARD_COLORS = ['#2F5B2C', '#1B2620', '#E4F6E9', '#FFFDFA'] as const;
const CARD_GLYPH_COLORS = ['#A6E07A', '#2CD05D', '#17803A', '#25B851'] as const;

function cardStyle(id: string, subject: string): ProfileShort['style'] {
  const i = avatarIndexFor(id, CARD_COLORS.length);
  return { bg: CARD_COLORS[i], glyph: subject.slice(0, 1), glyphColor: CARD_GLYPH_COLORS[i], glyphSize: 40 };
}

/** Null when the profile does not exist or the user has blocked the viewer. */
export async function fetchProfile(userId: string): Promise<ProfileData | null> {
  if (USE_MOCK) return getMockProfile(userId);
  const { data, error } = await supabase.rpc('get_teachtok_profile', { p_user_id: userId });
  fail(error, '프로필을 불러오지 못했어요.');
  const row = ((data ?? []) as ProfileRow[])[0];
  if (!row) return null;

  const { data: shortRows, error: shortError } = await supabase
    .from('shortforms')
    .select('id, title, subject_name, like_count, is_pinned, visibility')
    .eq('user_id', userId)
    .eq('status', 'ready')
    .order('published_at', { ascending: false })
    .limit(60);
  fail(shortError, '프로필을 불러오지 못했어요.');

  const shorts = (shortRows ?? []).map((r) => ({
    id: r.id as string,
    title: r.title as string,
    subject: r.subject_name as string,
    like_count: r.like_count as number,
    pinned: r.is_pinned as boolean,
    is_private: r.visibility === 'private',
    style: cardStyle(r.id as string, r.subject_name as string),
  }));
  const shownNames = row.mutual_names.map((n) => `${n}님`).join(', ');
  return {
    id: row.id,
    // The DB has no separate @handle yet, so the nickname is shown.
    handle: row.nickname,
    nickname: row.nickname,
    school_label: [row.school_name, row.grade ? `${row.grade}학년` : null].filter(Boolean).join(' · '),
    avatar_index: avatarIndexFor(row.id, AVATAR_IMAGES.length),
    followers: row.follower_count,
    following: row.following_count,
    likes: row.like_count,
    mutuals:
      row.mutual_count > 0
        ? { names: shownNames, extra: Math.max(0, row.mutual_count - row.mutual_names.length) }
        : undefined,
    viewer_following: row.viewer_following,
    shorts,
  };
}

/** Signed-in user's own nickname change (profiles RLS: own row). */
export async function updateMyNickname(nickname: string): Promise<void> {
  if (USE_MOCK) return;
  const me = await currentUserId();
  const { error } = await supabase.from('profiles').update({ nickname }).eq('id', me);
  if (error?.code === '23505') throw new TeachTokError('이미 사용 중인 닉네임이에요.');
  fail(error, '닉네임을 저장하지 못했어요.');
}

// --- managing my own shortforms / liked list ------------------------------------------------------

export async function setShortPinned(shortformId: string, pinned: boolean): Promise<void> {
  if (USE_MOCK) return;
  const { error } = await supabase.from('shortforms').update({ is_pinned: pinned }).eq('id', shortformId);
  fail(error, '고정하지 못했어요.');
}

export async function setShortPrivate(shortformId: string, isPrivate: boolean): Promise<void> {
  if (USE_MOCK) return;
  const { error } = await supabase
    .from('shortforms')
    .update({ visibility: isPrivate ? 'private' : 'public' })
    .eq('id', shortformId);
  fail(error, '공개 범위를 바꾸지 못했어요.');
}

export async function deleteShort(shortformId: string): Promise<void> {
  if (USE_MOCK) return;
  const { error } = await supabase.from('shortforms').delete().eq('id', shortformId);
  fail(error, '삭제하지 못했어요.');
}

/** Videos the signed-in user liked (owner-only list). */
export async function fetchLikedShorts(): Promise<ProfileShort[]> {
  if (USE_MOCK) return [];
  const { data, error } = await supabase.rpc('get_my_liked_shortforms', { p_limit: 60, p_offset: 0 });
  fail(error, '좋아요한 영상을 불러오지 못했어요.');
  return ((data ?? []) as { id: string; title: string; subject_name: string; like_count: number }[]).map((r) => ({
    id: r.id,
    title: r.title,
    subject: r.subject_name,
    like_count: r.like_count,
    style: cardStyle(r.id, r.subject_name),
  }));
}
