import { Alert } from 'react-native';

import { blockUser } from './moderationStore';

/** Confirms, then blocks. Blocking hides the user's videos and comments and removes follows. */
export function confirmBlock(userId: string, nickname: string, onDone?: () => void) {
  Alert.alert(
    `@${nickname}님을 차단할까요?`,
    '차단하면 서로의 영상과 댓글이 보이지 않고, 팔로우도 해제돼요. 상대방에게는 알리지 않아요. 프로필에서 언제든 해제할 수 있어요.',
    [
      { text: '취소', style: 'cancel' },
      {
        text: '차단',
        style: 'destructive',
        onPress: () => {
          blockUser(userId).then(
            () => onDone?.(),
            (e: unknown) => Alert.alert('차단하지 못했어요', e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.'),
          );
        },
      },
    ],
  );
}
