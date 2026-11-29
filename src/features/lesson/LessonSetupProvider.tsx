import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type { MaterialMime } from '@/types/lesson';
import type { AiStudent } from '@/types/profile';

import { MAX_NOTE_LENGTH } from './constants';
import { randomId } from './materialValidation';

/** A picked file waiting to be uploaded when the lesson is saved. */
export type PickedMaterial = {
  /** Local key only (not the storage id). */
  key: string;
  uri: string;
  name: string;
  /** May be unknown for some pickers; the real size is measured at upload. */
  size: number | undefined;
  mime: MaterialMime;
  note: string;
};

type NewMaterial = Omit<PickedMaterial, 'key' | 'note'>;

type LessonSetupContextValue = {
  subjectName: string;
  /** True when the subject was typed in ("직접 입력") instead of chosen from the list. */
  subjectCustom: boolean;
  setSubject: (name: string, custom: boolean) => void;
  materials: PickedMaterial[];
  addMaterials: (items: NewMaterial[]) => void;
  removeMaterial: (key: string) => void;
  setMaterialNote: (key: string, note: string) => void;
  /** Null until chosen; the student screen starts from profile.matched_student. */
  aiStudent: AiStudent | null;
  setAiStudent: (student: AiStudent) => void;
  /** Clears everything (subject, materials, student). Call once the lesson has been saved. */
  reset: () => void;
};

const LessonSetupContext = createContext<LessonSetupContextValue | null>(null);

/** Holds the lesson being set up across the subject and student screens. Mounted in app/lesson/_layout. */
export function LessonSetupProvider({ children }: { children: ReactNode }) {
  const [subjectName, setSubjectName] = useState('');
  const [subjectCustom, setSubjectCustom] = useState(false);
  const [materials, setMaterials] = useState<PickedMaterial[]>([]);
  const [aiStudent, setAiStudent] = useState<AiStudent | null>(null);

  const setSubject = useCallback((name: string, custom: boolean) => {
    setSubjectName(name);
    setSubjectCustom(custom);
  }, []);

  const addMaterials = useCallback((items: NewMaterial[]) => {
    setMaterials((prev) => [...prev, ...items.map((item) => ({ ...item, key: randomId(), note: '' }))]);
  }, []);

  const removeMaterial = useCallback((key: string) => {
    setMaterials((prev) => prev.filter((m) => m.key !== key));
  }, []);

  const setMaterialNote = useCallback((key: string, note: string) => {
    setMaterials((prev) =>
      prev.map((m) => (m.key === key ? { ...m, note: note.slice(0, MAX_NOTE_LENGTH) } : m)),
    );
  }, []);

  const reset = useCallback(() => {
    setSubjectName('');
    setSubjectCustom(false);
    setMaterials([]);
    setAiStudent(null);
  }, []);

  const value = useMemo(
    () => ({
      subjectName,
      subjectCustom,
      setSubject,
      materials,
      addMaterials,
      removeMaterial,
      setMaterialNote,
      aiStudent,
      setAiStudent,
      reset,
    }),
    [subjectName, subjectCustom, setSubject, materials, addMaterials, removeMaterial, setMaterialNote, aiStudent, reset],
  );

  return <LessonSetupContext.Provider value={value}>{children}</LessonSetupContext.Provider>;
}

export function useLessonSetup(): LessonSetupContextValue {
  const value = useContext(LessonSetupContext);
  if (!value) throw new Error('useLessonSetup must be used inside LessonSetupProvider');
  return value;
}
