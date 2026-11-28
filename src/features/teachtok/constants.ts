import type { ImageSourcePropType } from 'react-native';

import type { FeedTab } from './types';

/** Feed tabs in display order (Figma TOK-01). */
export const FEED_TABS: { value: FeedTab; label: string }[] = [
  { value: 'recommended', label: '추천' },
  { value: 'popular', label: '일타 피드' },
  { value: 'school', label: '우리 학교' },
  { value: 'following', label: '팔로잉' },
];

/** A view counts as the active video once this share of it is visible. */
export const ACTIVE_VIEW_PERCENT = 80;

export const COMMENT_MAX_LENGTH = 500; // db-schema.md `shortform_comments.body`

/** Profile illustrations (Figma avatar/profile). Real users will map their `avatar` to one of these. */
export const AVATAR_IMAGES: ImageSourcePropType[] = [
  require('../../../assets/images/avatars/avatar-1.png'),
  require('../../../assets/images/avatars/avatar-2.png'),
  require('../../../assets/images/avatars/avatar-3.png'),
  require('../../../assets/images/avatars/avatar-4.png'),
  require('../../../assets/images/avatars/avatar-5.png'),
  require('../../../assets/images/avatars/avatar-6.png'),
  require('../../../assets/images/avatars/avatar-7.png'),
  require('../../../assets/images/avatars/avatar-8.png'),
];
