import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { MOCK_PROFILES, ME_ID } from './mockProfiles';
import type { ProfileData } from './types';

// Editable copy of "my" profile, shared between the profile and edit screens until the server exists.
// TODO(server): replace with profiles (nickname / avatar / school) + a handle column.
export type MyProfileEdits = Pick<ProfileData, 'handle' | 'nickname' | 'avatar_index'> & {
  interests: string[];
  school_public: boolean;
};

let current: MyProfileEdits = {
  handle: MOCK_PROFILES[ME_ID].handle,
  nickname: MOCK_PROFILES[ME_ID].nickname,
  avatar_index: MOCK_PROFILES[ME_ID].avatar_index,
  interests: ['생명과학Ⅰ', '화학Ⅰ', '수학Ⅰ'],
  school_public: true,
};

export function getMyEdits(): MyProfileEdits {
  return current;
}

export function saveMyEdits(next: MyProfileEdits) {
  current = next;
}

/** Re-reads the edits whenever the screen regains focus (e.g. after saving in the edit screen). */
export function useMyEdits(): MyProfileEdits {
  const [value, setValue] = useState(current);
  useFocusEffect(
    useCallback(() => {
      setValue(current);
    }, []),
  );
  return value;
}
