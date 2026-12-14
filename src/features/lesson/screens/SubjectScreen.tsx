import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily, layout, radius, spacing, typography } from '@/theme';
import type { Subject } from '@/types/lesson';

import { CloudUploadIcon } from '../components/LessonIcons';
import { LessonLayout, lessonStyles } from '../components/LessonLayout';
import { MaterialCard } from '../components/MaterialCard';
import { SubjectDropdown } from '../components/SubjectDropdown';
import { MAX_MATERIALS, MIN_MATERIALS } from '../constants';
import { useLessonSetup } from '../LessonSetupProvider';
import { TOO_MANY_MESSAGE, checkPickedFile, normalizeSubjectName } from '../materialValidation';
import { fetchSubjects, SubjectServiceError } from '../subjectService';

// Source: Figma 과목 선택 (16:522), 드롭다운 (16:630). The unit field is removed; the upload area is extended
// into per-material cards (file name, size, delete, note).
export function SubjectScreen() {
  const router = useRouter();
  const { subjectName, subjectCustom, setSubject, materials, addMaterials, removeMaterial, setMaterialNote } =
    useLessonSetup();

  const [subjects, setSubjects] = useState<Subject[] | null>(null);
  const [subjectsError, setSubjectsError] = useState<string>();
  const [pickMessage, setPickMessage] = useState<string>();
  const [picking, setPicking] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const loadSubjects = useCallback(async () => {
    setSubjectsError(undefined);
    try {
      setSubjects(await fetchSubjects());
    } catch (e) {
      setSubjectsError(e instanceof SubjectServiceError ? e.message : '과목 목록을 불러오지 못했어요.');
    }
  }, []);

  useEffect(() => {
    // Loads once per screen mount; the service keeps the list in memory.
    void loadSubjects();
  }, [loadSubjects]);

  const full = materials.length >= MAX_MATERIALS;
  const canConfirm = normalizeSubjectName(subjectName) !== null && materials.length >= MIN_MATERIALS;

  async function pickFiles() {
    if (picking || full) return;
    setPickMessage(undefined);
    setPicking(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*', // everything is shown so unsupported formats (PPT, ...) can get a clear message
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;

      const accepted: Parameters<typeof addMaterials>[0] = [];
      let message: string | undefined;
      let slots = MAX_MATERIALS - materials.length;
      for (const asset of result.assets) {
        const check = checkPickedFile(asset.name, asset.size, asset.mimeType);
        if (!check.ok) {
          message ??= check.message;
        } else if (slots <= 0) {
          message ??= TOO_MANY_MESSAGE;
        } else {
          accepted.push({ uri: asset.uri, name: asset.name, size: asset.size, mime: check.mime });
          slots -= 1;
        }
      }
      if (accepted.length > 0) addMaterials(accepted);
      setPickMessage(message);
    } catch {
      setPickMessage('파일을 불러오지 못했어요. 다시 시도해 주세요.');
    } finally {
      setPicking(false);
    }
  }

  return (
    <LessonLayout
      title="과목 선택하기"
      step={1}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
      cta={{ label: '선택 확정', disabled: !canConfirm, onPress: () => router.push('/lesson/student') }}
    >
      <View style={styles.body}>
        <Text style={lessonStyles.heading}>{'오늘은 어떤 과목을\n가르쳐볼까요?'}</Text>

        <View style={styles.form}>
          <SubjectDropdown
            subjects={subjects}
            loadError={subjectsError}
            onRetry={loadSubjects}
            value={subjectName}
            custom={subjectCustom}
            onChange={setSubject}
            onOpenChange={setDropdownOpen}
          />

          <View style={styles.upload}>
            <Text style={styles.uploadTitle}>수업 자료 업로드</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="수업 자료 첨부하기"
              accessibilityState={{ disabled: full }}
              disabled={full || picking}
              onPress={pickFiles}
              style={[styles.dropzone, full && styles.dropzoneFull]}
            >
              <CloudUploadIcon />
              <Text style={styles.dropzoneText}>
                {full ? `자료는 최대 ${MAX_MATERIALS}개까지 올릴 수 있어요` : 'PDF, PNG/JPG 첨부하기'}
              </Text>
            </Pressable>

            {pickMessage ? (
              <Text accessibilityLiveRegion="polite" style={styles.pickMessage}>
                {pickMessage}
              </Text>
            ) : null}

            {materials.map((material) => (
              <MaterialCard
                key={material.key}
                material={material}
                onRemove={() => removeMaterial(material.key)}
                onChangeNote={(note) => setMaterialNote(material.key, note)}
              />
            ))}
          </View>
        </View>

        {/* Hidden while the dropdown menu is open so it cannot show through the menu. */}
        {dropdownOpen ? null : <Text style={styles.hint}>* AI 학생이 첨부한 교재를 기반으로 질문합니다.</Text>}
      </View>
    </LessonLayout>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: layout.screenMargin, paddingTop: spacing[40], gap: spacing[24] },
  // zIndex only orders siblings, so the dropdown's own zIndex cannot lift it above `hint` (a sibling of this
  // view). Raising the whole form puts the menu above the footnote.
  form: { gap: spacing[40], zIndex: 10, elevation: 10 },
  upload: { gap: spacing[16] },
  uploadTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    lineHeight: 32,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  dropzone: {
    minHeight: 83,
    borderRadius: radius['2xl'],
    backgroundColor: colors.neutral[50],
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[8],
  },
  dropzoneFull: { opacity: 0.6 },
  dropzoneText: { ...typography.caption, color: '#798B80', textAlign: 'center' },
  pickMessage: { ...typography.caption, color: colors.semantic.error },
  hint: { ...typography.caption, color: colors.text.tertiary, textAlign: 'center', zIndex: 0 },
});
