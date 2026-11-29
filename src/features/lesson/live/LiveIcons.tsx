import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

// Simple line icons for the live lesson toolbar, memo and report (Figma 수업 진행중 / 연필 메모 / 리포트).

type IconProps = { color?: string; size?: number };

export function PencilIcon({ color = colors.text.tertiary, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 20h4L18.5 9.5a2.12 2.12 0 0 0-3-3L5 17v3z M13.5 7.5l3 3"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function NoteIcon({ color = colors.text.tertiary, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v9l-5 6H6a1 1 0 0 1-1-1V5z M14 20v-5a1 1 0 0 1 1-1h4 M8.5 9h7 M8.5 12.5h4"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function HelpIcon({ color = colors.text.tertiary, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.8} />
      <Path
        d="M9.6 9.5a2.5 2.5 0 0 1 4.85.85c0 1.65-2.45 2.2-2.45 3.4"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Circle cx={12} cy={16.8} r={1} fill={color} />
    </Svg>
  );
}

export function MicIcon({ color = colors.text.tertiary, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={9} y={3} width={6} height={11} rx={3} stroke={color} strokeWidth={1.8} />
      <Path d="M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5V21" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export function XIcon({ color = colors.text.secondary, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M17 7 7 17M7 7l10 10" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function UndoIcon({ color = colors.text.primary, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 7 5 11l4 4 M5 11h9a5 5 0 0 1 0 10h-2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function EraserIcon({ color = colors.text.primary, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="m15 4 5 5-9.5 9.5H6L3.5 16a1.5 1.5 0 0 1 0-2.1L15 4z M9 10l5 5 M10.5 18.5H20"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function KeyboardIcon({ color = colors.text.primary, size = 16 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={2.5} y={6} width={19} height={12} rx={2} stroke={color} strokeWidth={1.8} />
      <Path
        d="M6.5 10h1 M10 10h1 M13.5 10h1 M17 10h.5 M8 14h8"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CheckIcon({ color = colors.text.onBrand, size = 64 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="m5 12.5 4.5 4.5L19 7.5" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function PlayIcon({ color = colors.text.onBrand, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M7 5v14l12-7L7 5z" fill={color} />
    </Svg>
  );
}

export function PdfIcon({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Rect width={32} height={32} rx={8} fill={colors.semantic.error} />
      <Path
        d="M11 22c3-5 6-11 4.5-12.5S12.5 13 16 17s7 4.5 7 3-5-1.5-12 2z"
        stroke={colors.text.onBrand}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SmallXIcon({ color = colors.text.onBrand }: { color?: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M17 7 7 17M7 7l10 10" stroke={color} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}
