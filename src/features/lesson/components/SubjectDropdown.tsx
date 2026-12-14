import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput as RNTextInput, View } from 'react-native';

import { colors, fontFamily, radius, shadow, spacing, typography } from '@/theme';
import type { Subject } from '@/types/lesson';

import { MAX_SUBJECT_LENGTH } from '../constants';
import { CaretIcon, CloseIcon, SearchIcon } from './LessonIcons';

// Source: Figma 과목 선택 (16:522) and 과목 선택 - 드롭다운 (16:630). The unit field and "recent" chips of
// the Figma dropdown are not part of this design.
const LABEL_TO_MENU = 34;
const ROW_HEIGHT = 28;
const VISIBLE_ROWS = 7;
const SEARCH_HEIGHT = 36;
const SEARCH_RADIUS = 10;
const FIELD_BORDER = colors.green[200];

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, '');

type Props = {
  /** Null while the list is loading. */
  subjects: Subject[] | null;
  loadError?: string;
  onRetry: () => void;
  value: string;
  /** True when `value` was typed in instead of picked from the list. */
  custom: boolean;
  onChange: (name: string, custom: boolean) => void;
  disabled?: boolean;
  /** Reports whether the menu is open, so the screen can hide content the menu would overlap. */
  onOpenChange?: (open: boolean) => void;
};

export function SubjectDropdown({ subjects, loadError, onRetry, value, custom, onChange, disabled, onOpenChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  const filtered = useMemo(() => {
    if (!subjects) return [];
    const q = normalize(query);
    return q ? subjects.filter((s) => normalize(s.name).includes(q)) : subjects;
  }, [subjects, query]);

  function close() {
    setOpen(false);
    setQuery('');
  }

  return (
    <View style={styles.root}>
      <Text style={styles.label}>과목</Text>

      {custom ? (
        <View style={styles.field}>
          <RNTextInput
            accessibilityLabel="과목 직접 입력"
            autoFocus={value.length === 0}
            editable={!disabled}
            maxLength={MAX_SUBJECT_LENGTH}
            placeholder="과목을 입력해주세요."
            placeholderTextColor={colors.text.tertiary}
            selectionColor={colors.green[500]}
            style={[styles.fieldText, styles.input]}
            value={value}
            onChangeText={(text) => onChange(text, true)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="직접 입력 취소"
            hitSlop={spacing[8]}
            disabled={disabled}
            onPress={() => {
              onChange('', false);
              setOpen(true);
            }}
          >
            <CloseIcon />
          </Pressable>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={value ? `과목 ${value}` : '과목 선택'}
          accessibilityState={{ expanded: open }}
          disabled={disabled}
          onPress={() => (open ? close() : setOpen(true))}
          style={styles.field}
        >
          <Text style={[styles.fieldText, { color: value ? colors.text.primary : colors.text.tertiary }]}>
            {value || '과목을 입력해주세요.'}
          </Text>
          <CaretIcon open={open} />
        </Pressable>
      )}

      {open && !custom ? (
        <View style={styles.menu}>
          <View style={styles.searchWrap}>
            <View style={styles.search}>
              <SearchIcon />
              <RNTextInput
                accessibilityLabel="과목 이름으로 검색"
                autoCorrect={false}
                placeholder="과목 이름으로 검색"
                placeholderTextColor={colors.text.tertiary}
                selectionColor={colors.green[500]}
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
              />
            </View>
          </View>
          <View style={styles.divider} />

          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: ROW_HEIGHT * VISIBLE_ROWS + spacing[24] }}
            contentContainerStyle={styles.list}
          >
            {subjects === null && !loadError ? <Text style={styles.empty}>불러오는 중이에요...</Text> : null}
            {loadError ? (
              <Pressable accessibilityRole="button" onPress={onRetry}>
                <Text style={styles.empty}>{loadError} 눌러서 다시 시도해 주세요.</Text>
              </Pressable>
            ) : null}
            {subjects !== null && filtered.length === 0 ? (
              <Text style={styles.empty}>검색 결과가 없어요.</Text>
            ) : null}
            {filtered.map((subject) => {
              const selected = !custom && subject.name === value;
              return (
                <Pressable
                  key={subject.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    onChange(subject.name, false);
                    close();
                  }}
                  style={[styles.row, selected && styles.rowSelected]}
                >
                  <Text style={[styles.rowText, selected && styles.rowTextSelected]}>{subject.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.divider} />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onChange(query.trim().slice(0, MAX_SUBJECT_LENGTH), true);
              close();
            }}
            style={styles.direct}
          >
            <Text style={styles.plus}>+</Text>
            <Text style={styles.directText}>목록에 없는 과목 직접 입력하기</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Above the content that follows, so the menu overlays it (Figma draws it over the upload area).
  root: { gap: spacing[4], zIndex: 10, elevation: 10 },
  label: { ...typography.title2, color: colors.text.primary },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[4],
    minHeight: 33,
    borderBottomWidth: 1,
    borderBottomColor: FIELD_BORDER,
  },
  fieldText: { ...typography.caption, lineHeight: 19 },
  input: { flex: 1, padding: 0, color: colors.text.primary },
  menu: {
    position: 'absolute',
    top: LABEL_TO_MENU,
    left: 0,
    right: 0,
    backgroundColor: colors.bg.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadow.e2,
  },
  searchWrap: { paddingHorizontal: spacing[16], paddingVertical: spacing[12] },
  search: {
    height: SEARCH_HEIGHT,
    borderRadius: SEARCH_RADIUS,
    backgroundColor: colors.bg.subtle,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    paddingHorizontal: spacing[12],
  },
  searchInput: { ...typography.body2, flex: 1, padding: 0, color: colors.text.primary },
  divider: { height: 1, backgroundColor: colors.neutral[100] },
  list: { paddingHorizontal: spacing[8], paddingVertical: spacing[12] },
  row: {
    height: ROW_HEIGHT,
    paddingHorizontal: spacing[12],
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  rowSelected: { backgroundColor: colors.green[100] },
  rowText: { ...typography.caption, fontFamily: fontFamily.body.regular, color: colors.text.primary },
  rowTextSelected: { fontFamily: fontFamily.body.bold, color: colors.green[800] },
  empty: { ...typography.caption, color: colors.text.tertiary, paddingHorizontal: spacing[12], paddingVertical: spacing[8] },
  direct: {
    height: 40,
    paddingHorizontal: spacing[16],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  plus: { fontFamily: fontFamily.body.bold, fontSize: 16, color: colors.green[500] },
  directText: { fontFamily: fontFamily.body.medium, fontSize: 13, color: colors.green[500] },
});
