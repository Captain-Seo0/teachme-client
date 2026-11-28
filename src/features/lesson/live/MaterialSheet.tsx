import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { colors, fontFamily, radius, spacing, typography } from '@/theme';

import { getMaterialUrl, type SessionMaterial } from '../sessionService';

import { PdfIcon, XIcon } from './LiveIcons';
import { pdfViewerHtml } from './pdfViewerHtml';

// Figma "수업 진행중 - 수업 자료 (PDF)" (REQ-32): the uploaded file itself — PDF pages (pdf.js in a
// WebView) or the photo — with a page counter. Several materials get a chip row.
// Closing returns to the lesson; the clock keeps running.

type Props = {
  materials: SessionMaterial[];
  top: number;
  bottom: number;
  onClose: () => void;
};

export function MaterialSheet({ materials, top, bottom, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const material = materials[index];
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pages, setPages] = useState<{ current: number; total: number } | null>(null);

  useEffect(() => {
    if (!material) return;
    let alive = true;
    setUrl(null);
    setFailed(false);
    setPages(null);
    getMaterialUrl(material.file_path)
      .then((u) => alive && setUrl(u))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [material]);

  const html = useMemo(
    () =>
      url && material?.mime_type === 'application/pdf'
        ? pdfViewerHtml(url, { bg: colors.bg.default, page: colors.bg.surface, text: colors.text.secondary })
        : null,
    [url, material?.mime_type],
  );

  function onMessage(e: WebViewMessageEvent) {
    try {
      const m = JSON.parse(e.nativeEvent.data) as { type: string; total?: number; page?: number };
      if (m.type === 'pages' && m.total) setPages({ current: 1, total: m.total });
      if (m.type === 'page' && m.page) setPages((p) => (p ? { ...p, current: m.page! } : p));
      if (m.type === 'error') setFailed(true);
    } catch {
      // ignore malformed messages
    }
  }

  return (
    <View style={[styles.sheet, { top, bottom }]}>
      <View style={styles.head}>
        <PdfIcon />
        <View style={{ flex: 1 }}>
          <Text style={styles.fileName} numberOfLines={1}>
            {material?.file_name ?? '수업 자료'}
          </Text>
          <Text style={styles.sub}>수업 전 업로드한 자료{pages ? ` · ${pages.total}쪽` : ''}</Text>
        </View>
        <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="교재 닫기">
          <XIcon size={16} />
        </Pressable>
      </View>

      {materials.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={styles.chipsContent}>
          {materials.map((m, i) => (
            <Pressable
              key={m.id}
              onPress={() => setIndex(i)}
              style={[styles.chip, i === index && styles.chipOn]}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === index }}
            >
              <Text style={[styles.chipText, i === index && styles.chipTextOn]} numberOfLines={1}>
                {i + 1}. {m.file_name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.body}>
        {!material ? (
          <Message text="업로드한 자료가 없어요." />
        ) : failed ? (
          <Message text="자료를 열지 못했어요. 네트워크를 확인해 주세요." />
        ) : !url ? (
          <ActivityIndicator style={styles.center} color={colors.green[500]} />
        ) : html ? (
          <WebView
            key={material.id}
            source={{ html, baseUrl: 'https://localhost/' }}
            originWhitelist={['*']}
            onMessage={onMessage}
            style={styles.web}
            startInLoadingState
            renderLoading={() => <ActivityIndicator style={styles.center} color={colors.green[500]} />}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.imageWrap} maximumZoomScale={4} minimumZoomScale={1}>
            <Image source={{ uri: url }} style={styles.image} resizeMode="contain" accessibilityLabel={material.file_name} />
          </ScrollView>
        )}
      </View>

      {pages ? (
        <View style={styles.counter} pointerEvents="none">
          <Text style={styles.counterText}>
            {pages.current} / {pages.total}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Message({ text }: { text: string }) {
  return (
    <View style={styles.center}>
      <Text style={styles.empty}>{text}</Text>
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
  chips: { flexGrow: 0, borderBottomWidth: 1, borderColor: colors.border.default },
  chipsContent: { paddingHorizontal: spacing[12], paddingVertical: spacing[8], gap: spacing[8] },
  chip: { maxWidth: 200, paddingHorizontal: spacing[12], paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.bg.subtle },
  chipOn: { backgroundColor: colors.green[100] },
  chipText: { ...typography.caption, color: colors.text.secondary },
  chipTextOn: { fontFamily: fontFamily.body.bold, color: colors.green[700] },
  body: { flex: 1, backgroundColor: colors.bg.default },
  web: { flex: 1, backgroundColor: colors.bg.default },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing[24] },
  empty: { ...typography.body1, color: colors.text.secondary, textAlign: 'center' },
  imageWrap: { flexGrow: 1, padding: spacing[12] },
  image: { width: '100%', aspectRatio: 3 / 4, backgroundColor: colors.bg.surface, borderRadius: radius.xs },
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
