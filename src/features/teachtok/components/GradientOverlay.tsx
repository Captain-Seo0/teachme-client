import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type Props = {
  /** Color at the top edge and at the bottom edge (rgba). Use a transparent end to fade. */
  from: string;
  to: string;
  height: number;
  position: 'top' | 'bottom';
};

/** Vertical fade drawn over the video so white text stays legible (Figma "top gradient" / "bottom gradient"). */
export function GradientOverlay({ from, to, height, position }: Props) {
  const id = `fade-${position}`;
  return (
    <Svg
      pointerEvents="none"
      width="100%"
      height={height}
      style={[styles.base, position === 'top' ? { top: 0 } : { bottom: 0 }]}
    >
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height={height} fill={`url(#${id})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({ base: { position: 'absolute', left: 0, right: 0 } });
