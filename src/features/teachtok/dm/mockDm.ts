// TODO(server): DM is on hold in the spec; this conversation only exists for the screen.
export type DmItem =
  | { kind: 'time'; id: string; label: string }
  | { kind: 'text'; id: string; from: 'me' | 'them'; text: string; reaction?: 'like' | 'heart'; avatar?: boolean }
  | { kind: 'image'; id: string; from: 'them'; avatar?: boolean }
  | { kind: 'voice'; id: string; from: 'me'; duration: string }
  | { kind: 'read'; id: string };

export const MOCK_DM: DmItem[] = [
  { kind: 'time', id: 't1', label: '오후 1:41' },
  { kind: 'text', id: 'm1', from: 'me', text: '안녕하세요! 삼각함수 그래프 쇼츠 보고 연락드려요' },
  { kind: 'text', id: 'm2', from: 'me', text: '호도법 부분이 아직 헷갈리는데 질문해도 될까요?', reaction: 'like' },
  { kind: 'text', id: 'm3', from: 'them', text: '물론이죠! 어느 부분이 헷갈려요?' },
  { kind: 'image', id: 'm4', from: 'them' },
  { kind: 'text', id: 'm5', from: 'them', text: 'π 라디안 = 180° 이것만 기억하면 돼요', reaction: 'heart', avatar: true },
  { kind: 'time', id: 't2', label: '오후 2:05' },
  { kind: 'voice', id: 'm6', from: 'me', duration: '0:12' },
  { kind: 'text', id: 'm7', from: 'me', text: '감사합니다! 이해됐어요' },
  { kind: 'read', id: 'r1' },
];
