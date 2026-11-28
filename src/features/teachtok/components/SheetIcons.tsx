import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// Icons exported from Figma TOK comments (4:4293) and share sheet (4:4830).

export function CloseSmIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path d="M18 18L12 12M12 12L6 6M12 12L18 6M12 12L6 18" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SheetCloseIcon() {
  return (
    <Svg width={30} height={30} viewBox="0 0 30 30" fill="none">
      <Rect width={30} height={30} rx={15} fill="#E4EAE6" />
      <Path d="M10.5 10.5L19.5 19.5M19.5 10.5L10.5 19.5" stroke="#5E6B63" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ReplyArrowIcon() {
  return (
    <Svg width={10} height={9} viewBox="0 0 10 9" fill="none">
      <Path d="M3 0.5L0.5 3L3 5.5" stroke="#B3B3B3" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M0.5 3H4.5C7.2615 3 9.5 5.2385 9.5 8V8.5" stroke="#B3B3B3" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ReplyDotIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 15 15" fill="none">
      <Circle cx={7} cy={7} r={7} fill="#1B2620" />
    </Svg>
  );
}

/** Chevron shown after "답글 N개" (points right) and "답글 숨기기" (points up). */
export function ReplyChevronIcon({ open }: { open: boolean }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 15 15" fill="none" style={{ transform: [{ rotate: open ? '90deg' : '180deg' }] }}>
      <Path d="M14.7783 3.23554C14.708 3.16087 14.6246 3.10164 14.5327 3.06122C14.4408 3.0208 14.3424 3 14.2429 3C14.1434 3 14.045 3.0208 13.9531 3.06122C13.8612 3.10164 13.7778 3.16087 13.7075 3.23554L10.2221 6.93236C10.1517 7.00687 10.0958 7.09538 10.0577 7.19281C10.0196 7.29024 10 7.39469 10 7.50017C10 7.60565 10.0196 7.7101 10.0577 7.80753C10.0958 7.90497 10.1517 7.99347 10.2221 8.06798L13.7075 11.7648C13.7779 11.8394 13.8613 11.8985 13.9532 11.9389C14.045 11.9792 14.1435 12 14.2429 12C14.3423 12 14.4408 11.9792 14.5326 11.9389C14.6245 11.8985 14.7079 11.8394 14.7783 11.7648C14.8486 11.6902 14.9043 11.6017 14.9424 11.5043C14.9804 11.4069 15 11.3024 15 11.197C15 11.0915 14.9804 10.9871 14.9424 10.8897C14.9043 10.7923 14.8486 10.7037 14.7783 10.6292L11.8319 7.49614L14.7783 4.37116C15.0668 4.05705 15.0668 3.54159 14.7783 3.23554Z" fill="#000000" />
    </Svg>
  );
}

/** Paper plane. Not exported as a clean asset from Figma, so it is drawn to the same 36px box. */
export function SendIcon({ active }: { active: boolean }) {
  const color = active ? '#1B2620' : '#5C5C5C';
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36" fill="none" opacity={active ? 1 : 0.7}>
      <Path d="M32 5L4 15.5L14.5 20L32 5Z" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
      <Path d="M32 5L21 31L14.5 20" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
      <Path d="M14.5 20L14.5 27L18.5 23" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
    </Svg>
  );
}

export function ChatBadgeIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
      <Rect x={1} y={1} width={18} height={18} rx={6} fill="#25B851" />
      <Rect x={1} y={1} width={18} height={18} rx={6} stroke="#F4F7F5" strokeWidth={2} />
      <Path d="M6 6H14C14.6 6 15 6.4 15 7V12C15 12.6 14.6 13 14 13H9L6.5 15V13H6C5.4 13 5 12.6 5 12V7C5 6.4 5.4 6 6 6Z" fill="#FFFFFF" />
    </Svg>
  );
}

export function ThumbPlaceholderIcon() {
  return (
    <Svg width={44} height={56} viewBox="0 0 44 56" fill="none">
      <Rect width={44} height={56} rx={10} fill="#2F5B2C" />
      <Path d="M10 19.5C14 9.5 18 9.5 22 19.5C26 29.5 30 29.5 34 19.5" stroke="#A6E07A" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M18 36L26 41L18 46V36Z" fill="#FFFFFF" />
    </Svg>
  );
}

export type AppShareKind = 'kakao' | 'message' | 'mail' | 'more';

export function AppShareIcon({ kind }: { kind: AppShareKind }) {
  return (
    <Svg width={56} height={56} viewBox="0 0 56 56" fill="none">
      {kind === 'kakao' ? (
        <G>
          <Rect width={56} height={56} rx={16} fill="#FEE500" />
          <Ellipse cx={28} cy={26} rx={15} ry={12} fill="#3A1D1D" />
          <Path d="M17 35H24L18 41L17 35Z" fill="#3A1D1D" />
        </G>
      ) : null}
      {kind === 'message' ? (
        <G>
          <Rect width={56} height={56} rx={16} fill="#34C759" />
          <Ellipse cx={28} cy={26} rx={16} ry={13} fill="#FFFFFF" />
          <Path d="M19 33L13 40L22 36L19 33Z" fill="#FFFFFF" />
        </G>
      ) : null}
      {kind === 'mail' ? (
        <G>
          <Rect width={56} height={56} rx={16} fill="#2F6FE4" />
          <Rect x={12} y={17} width={32} height={22} rx={3} fill="#FFFFFF" />
          <Path d="M12 18L28 29L44 18" stroke="#2F6FE4" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ) : null}
      {kind === 'more' ? (
        <G>
          <Rect x={0.5} y={0.5} width={55} height={55} rx={15.5} fill="#FFFFFF" />
          <Rect x={0.5} y={0.5} width={55} height={55} rx={15.5} stroke="#E4EAE6" />
          <Circle cx={18.5} cy={28} r={2.5} fill="#5E6B63" />
          <Circle cx={28.5} cy={28} r={2.5} fill="#5E6B63" />
          <Circle cx={38.5} cy={28} r={2.5} fill="#5E6B63" />
        </G>
      ) : null}
    </Svg>
  );
}

const INK = '#1B2620';

export function CopyIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Rect x={7.8} y={2.8} width={9.4} height={12.4} rx={2.5} stroke={INK} strokeWidth={1.6} />
      <Rect x={3.8} y={6.8} width={9.4} height={12.4} rx={2.5} stroke={INK} strokeWidth={1.6} fill="#FFFFFF" />
    </Svg>
  );
}

export function QrIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Rect x={2.8} y={2.8} width={5.4} height={5.4} rx={1.5} stroke={INK} strokeWidth={1.6} />
      <Rect x={13.8} y={2.8} width={5.4} height={5.4} rx={1.5} stroke={INK} strokeWidth={1.6} />
      <Rect x={2.8} y={13.8} width={5.4} height={5.4} rx={1.5} stroke={INK} strokeWidth={1.6} />
      <Rect x={15} y={15} width={4} height={4} fill={INK} />
    </Svg>
  );
}

export function DownloadIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Path d="M8 1V12M12.5 7.5L8 12L3.5 7.5M1 16H15" stroke={INK} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SaveBoxIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Path d="M4 4C4 2.9 4.9 2 6 2H16C17.1 2 18 2.9 18 4V20L11 15.5L4 20V4Z" stroke={INK} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function FlagIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Path d="M5 19V2H18L15 6.5L18 11H5" stroke="#E2553F" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
