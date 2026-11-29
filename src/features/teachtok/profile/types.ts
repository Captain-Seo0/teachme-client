export type ShortCardStyle = {
  bg: string;
  glyph: string;
  glyphColor: string;
  glyphSize: number;
  /** Draws ruled-paper lines behind the glyph (Figma note-style cards). */
  ruled?: boolean;
};

/** One tile in the profile's shorts grid. */
export type ProfileShort = {
  id: string;
  title: string;
  subject: string;
  like_count: number;
  pinned?: boolean;
  is_private?: boolean;
  style: ShortCardStyle;
};

export type ProfileData = {
  id: string;
  /** `@handle` in the header. The DB has no such column yet (only `nickname`). */
  handle: string;
  nickname: string;
  school_label: string;
  avatar_index: number;
  followers: number;
  following: number;
  likes: number;
  mutuals?: { names: string; extra: number };
  /** Whether the signed-in user already follows this profile (server data only). */
  viewer_following?: boolean;
  shorts: ProfileShort[];
};
