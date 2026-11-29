import type { AiStudent } from '@/types/profile';
import type { MaterialMime } from '@/types/lesson';

// Limits mirror teachme-server docs/db-schema.md. The DB enforces them too; the client checks first.
export const LESSON_MATERIALS_BUCKET = 'lesson-materials';
export const MIN_MATERIALS = 1;
export const MAX_MATERIALS = 5;
export const MAX_MATERIAL_MB = 32;
export const MAX_MATERIAL_BYTES = MAX_MATERIAL_MB * 1024 * 1024;
/** Files above this size get a "this may take a while" hint while uploading. */
export const LARGE_MATERIAL_BYTES = 10 * 1024 * 1024;
export const MAX_NOTE_LENGTH = 200;
export const MAX_SUBJECT_LENGTH = 50;

export const ALLOWED_MIME: readonly MaterialMime[] = ['application/pdf', 'image/png', 'image/jpeg'];

/** Storage file extension per mime type (the original name is never used in the storage path). */
export const MIME_EXTENSION: Record<MaterialMime, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
};

/** Fallback when the picker does not report a mime type. */
export const EXTENSION_MIME: Record<string, MaterialMime> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
};

/** AI student order in the selection carousel (Figma 16:696~16:869: 답답이 → 똑똑이 → 깐족이 → 초롱이). */
export const STUDENT_ORDER: readonly AiStudent[] = ['dapdapi', 'ttokttogi', 'kkanjogi', 'chorongi'];

export type StudentCardInfo = {
  quote: string;
  description: string;
  tags: string[];
  /** 1~4, fixed per student (Figma star row). Not user-editable and not stored in the DB. */
  difficulty: 1 | 2 | 3 | 4;
};

// Source: Figma "AI 학생 유형 - 카드형" 16:696 (답답이), 16:747 (깐족이), 16:818 (초롱이), 16:869 (똑똑이).
// Names live in STUDENT_INFO (onboarding/constants).
export const STUDENT_CARD: Record<AiStudent, StudentCardInfo> = {
  dapdapi: {
    quote: '"음... 모르겠어요. 더 쉽게\n다시 설명해 주시면 안 돼요?"',
    description:
      '잘 모르겠다며 끊임없이 질문하는 학생이에요. 새로운 접근법으로 다각도 설명을 시도하게 만들어요.',
    tags: ['#뇌정지', '#질문공세', '#다각도설명'],
    difficulty: 2,
  },
  ttokttogi: {
    quote: '“결국 제가 이 개념에서 알아야 되는 부분이 뭐죠?”',
    description:
      '이해가 빠르고 눈치가 백 단인 우등생. 장황한 설명은 지루해하며 원리를 묻고 개념 간 연결까지 설명하게 만들어요.',
    tags: ['#원리질문', '#핵심요약', '#심화연결'],
    difficulty: 3,
  },
  kkanjogi: {
    quote: '“아~ 그러면 이거는 이렇게 하면 되죠?”',
    description:
      '장난기 있지만 핵심을 찌르는 반항아 천재. 예외 상황과 반례를 기습적으로 던져 응용·함정 포인트까지 설명하게 만들어요.',
    tags: ['#반례공격', '#예외상황', '#응용·함정'],
    difficulty: 4,
  },
  chorongi: {
    quote: '“그게 무슨 뜻이에요? 쉽게 알려주세요!”',
    description:
      '호기심 많고 리액션이 풍부한 초보 학생. 어려운 용어가 나오면 바로 되물어서 쉬운 비유부터 설명하게 만들어요.',
    tags: ['#용어질문', '#쉬운비유', '#기초개념'],
    difficulty: 1,
  },
};
