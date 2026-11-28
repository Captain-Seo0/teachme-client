import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';
import type { MaterialChunk } from '@/types/lesson';

import { fetchMaterialChunks, type LessonForSession } from '../sessionService';

import { PdfIcon, XIcon } from './LiveIcons';

// Figma "수업 진행중 - 수업 자료 (PDF)" (REQ-32): the uploaded material as page cards with a
// page counter. It shows the processed text (material_chunks), so it appears once the
// `materials` job is done. Closing returns to the lesson; the clock keeps running.

type Props = {
  lessonId: string;
  materials: LessonForSession['materials'];
  top: number;
  bottom: number;
  onClose: () => void;
};

type Page = { key: string; materialId: string; page: number; text: string };

export function MaterialSheet({ lessonId, materials, top, bottom, onClose }: Props) {
  const [chunks, setChunks] = useState<MaterialChunk[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState(1);
  const [offsets, setOffsets] = useState<number[]>([]);

  useEffect(() => {
    let alive = true;
    fetchMaterialChunks(lessonId)
      .then((c) => alive && setChunks(c))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [lessonId]);

  const pages = useMemo<Page[]>(() => {
    const byPage = new Map<string, Page>();
    for (const m of materials) {
      for (const c of (chunks ?? []).filter((x) => x.material_id === m.id)) {
        const key = `${m.id}:${c.page}`;
        const prev = byPage.get(key);
        if (prev) prev.text += `\n${c.content}`;
        else byPage.set(key, { key, materialId: m.id, page: c.page, text: c.content });
      }
    }
    return [...byPage.values()];
  }, [chunks, materials]);

  const first = materials[0];
  const processing = materials.some((m) => m.processing_status === 'pending' || m.processing_status === 'processing');

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y + 40;
    let p = 1;
    offsets.forEach((o, i) => {
      if (y >= o) p = i + 1;
    });
    setCurrent(p);
  };

  return (
    <View style={[styles.sheet, { top, bottom }]}>
      <View style={styles.head}>
        <PdfIcon />
        <View style={{ flex: 1 }}>
          <Text style={styles.fileName} numberOfLines={1}>
            {first?.file_name ?? '수업 자료'}
            {materials.length > 1 ? ` 외 ${materials.length - 1}개` : ''}
          </Text>
          <Text style={styles.sub}>수업 전 업로드한 자료{pages.length ? ` · ${pages.length}쪽` : ''}</Text>
        </View>
        <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="교재 닫기">
          <XIcon size={16} />
        </Pressable>
      </View>

      {chunks === null && !failed ? (
        <ActivityIndicator style={styles.center} color={colors.green[500]} />
      ) : pages.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.empty}>
            {failed
              ? '자료를 불러오지 못했어요.'
              : processing
                ? '자료를 읽는 중이에요.\n잠시 후 다시 열어 주세요.'
                : '보여줄 수 있는 자료가 없어요.'}
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} onScroll={onScroll} scrollEventThrottle={32}>
          {pages.map((p, i) => (
            <View
              key={p.key}
              style={styles.page}
              onLayout={(e) => {
                const y = e.nativeEvent.layout.y;
                setOffsets((prev) => {
                  const next = [...prev];
                  next[i] = y;
                  return next;
                });
              }}
            >
              <Text style={styles.pageNo}>p.{p.page}</Text>
              <Text style={styles.pageText}>{p.text}</Text>
            </View>
          ))}
        </ScrollView>
      )}

      {pages.length > 0 ? (
        <View style={styles.counter} pointerEvents="none">
          <Text style={styles.counterText}>
            {current} / {pages.length}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: spacing[16],
    right: spacing[16],
    backgroundColor: colors.bg.surface,
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[16],
    borderBottomWidth: 1,
    borderColor: colors.border.default,
  },
  fileName: { ...typography.title1, color: colors.text.primary },
  sub: { ...typography.caption, color: colors.text.tertiary, marginTop: 2 },
  close: { width: 28, height: 28, borderRadius: radius.full, backgroundColor: colors.bg.subtle, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing[24] },
  empty: { ...typography.body1, color: colors.text.secondary, textAlign: 'center' },
  body: { flex: 1, backgroundColor: colors.bg.default },
  bodyContent: { padding: spacing[16], gap: spacing[16], paddingBottom: spacing[40] + spacing[16] },
  page: { backgroundColor: colors.bg.surface, borderRadius: radius.xs, padding: spacing[20], borderWidth: 1, borderColor: colors.border.default },
  pageNo: { ...typography.micro, color: colors.text.tertiary, marginBottom: spacing[8] },
  pageText: { ...typography.body2, color: colors.text.primary },
  counter: {
    position: 'absolute',
    bottom: spacing[12],
    alignSelf: 'center',
    backgroundColor: 'rgba(27, 38, 32, 0.75)',
    borderRadius: radius.lg,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[4],
  },
  counterText: { ...typography.caption, color: colors.text.onBrand },
});
