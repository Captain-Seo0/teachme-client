import { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { randomId } from '@/features/lesson/materialValidation';
import { colors } from '@/theme';
import type { MemoStroke, StrokeColor, StrokeWidth } from '@/types/lesson';

// Figma 연필 메모 (손글씨): black / red / blue pens, three widths, stroke eraser.
export const PEN_COLORS: Record<StrokeColor, string> = {
  black: colors.green[900],
  red: colors.semantic.error,
  blue: colors.semantic.info,
};
export const PEN_WIDTHS: Record<StrokeWidth, number> = { 1: 2, 2: 3.5, 3: 6 };
const ERASE_RADIUS = 14;
export const MEMO_LINE_COLOR = '#E9DC86'; // ruled lines on the yellow memo (Figma value, not a token)

function toPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0].x} ${points[0].y} l0.1 0.1`;
  // Quadratic curves through midpoints for a smooth line.
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i].x + points[i + 1].x) / 2;
    const my = (points[i].y + points[i + 1].y) / 2;
    d += ` Q${points[i].x} ${points[i].y} ${mx} ${my}`;
  }
  const last = points[points.length - 1];
  return `${d} L${last.x} ${last.y}`;
}

type Props = {
  strokes: MemoStroke[];
  onChange: (next: MemoStroke[]) => void;
  color: StrokeColor;
  width: StrokeWidth;
  eraser: boolean;
  lineGap: number;
};

export function HandwritingCanvas({ strokes, onChange, color, width, eraser, lineGap }: Props) {
  const [live, setLive] = useState<MemoStroke | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const height = size.height;
  // PanResponder is created once; it reads the latest props through this ref.
  const latest = useRef({ strokes, onChange, color, width, eraser, live: null as MemoStroke | null });
  latest.current = { ...latest.current, strokes, onChange, color, width, eraser };

  const pan = useMemo(() => {
    const eraseAt = (x: number, y: number) => {
      const c = latest.current;
      const next = c.strokes.filter((s) => !s.points.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < ERASE_RADIUS ** 2));
      if (next.length !== c.strokes.length) c.onChange(next);
    };
    const finish = () => {
      const c = latest.current;
      if (c.live) c.onChange([...c.strokes, c.live]);
      c.live = null;
      setLive(null);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        const c = latest.current;
        if (c.eraser) return eraseAt(x, y);
        c.live = { id: randomId(), color: c.color, width: c.width, points: [{ x, y }] };
        setLive(c.live);
      },
      onPanResponderMove: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        const c = latest.current;
        if (c.eraser) return eraseAt(x, y);
        if (!c.live) return;
        c.live = { ...c.live, points: [...c.live.points, { x, y }] };
        setLive(c.live);
      },
      onPanResponderRelease: finish,
      onPanResponderTerminate: finish,
    });
  }, []);

  const lines = Math.max(0, Math.floor(height / lineGap));

  return (
    <View
      style={styles.wrap}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      accessibilityLabel="손글씨 메모"
      {...pan.panHandlers}
    >
      {Array.from({ length: lines }, (_, i) => (
        <View key={i} pointerEvents="none" style={[styles.line, { top: (i + 1) * lineGap }]} />
      ))}
      {/* Explicit size: on the web an <svg> without width/height is only 300×150, so only that corner was drawn. */}
      <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
        {[...strokes, ...(live ? [live] : [])].map((s) => (
          <Path
            key={s.id}
            d={toPath(s.points)}
            stroke={PEN_COLORS[s.color]}
            strokeWidth={PEN_WIDTHS[s.width]}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, overflow: 'hidden' },
  line: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: MEMO_LINE_COLOR },
});
