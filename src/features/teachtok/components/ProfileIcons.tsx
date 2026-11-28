import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

// Icons exported from Figma TOK profile / edit / DM screens (nodes 4:4974, 4:5149, 4:5652, 4:5279).
// Svg is the default export; the named imports above are the shapes used.

export function BackIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <G>
        <Path d="M15 5L8 12L15 19" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" stroke="#1B2620" />
      </G>
    </Svg>
  );
}

export function PlusIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <G>
        <Path d="M12 4V20M4 12H20" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" stroke="#1B2620" />
      </G>
    </Svg>
  );
}

export function KebabIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <G>
        <Circle cx={12} cy={6} r={2} fill="#1B2620" />
        <Circle cx={12} cy={13} r={2} fill="#1B2620" />
        <Circle cx={12} cy={20} r={2} fill="#1B2620" />
      </G>
    </Svg>
  );
}

export function ShareBoxIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
      <G>
        <Path d="M9 2V11M13 6L9 2L5 6M3 9V15C3 15.6 3.4 16 4 16H14C14.6 16 15 15.6 15 15V9" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" stroke="#1B2620" />
      </G>
    </Svg>
  );
}

export function HeartOutlineIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <G>
        <Path d="M8 14C8 14 1.5 9.8 1.5 5.8C1.5 3.7 3.1 2.2 5.1 2.2C6.3 2.2 7.4 2.8 8 3.8C8.6 2.8 9.7 2.2 10.9 2.2C12.9 2.2 14.5 3.7 14.5 5.8C14.5 9.8 8 14 8 14Z" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" stroke="#A3AEA7" />
      </G>
    </Svg>
  );
}

export function PlayTriIcon() {
  return (
    <Svg width={6} height={7} viewBox="0 0 6 7" fill="none">
      <Path d="M0 0L6 3.5L0 7V0Z" fill="white" />
    </Svg>
  );
}

export function CardMoreIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <G>
        <Rect width={24} height={24} rx={12} fill="#0F1A13" fillOpacity={0.35} />
        <Circle cx={7} cy={12} r={1.5} fill="white" />
        <Circle cx={12} cy={12} r={1.5} fill="white" />
        <Circle cx={17} cy={12} r={1.5} fill="white" />
      </G>
    </Svg>
  );
}

export function CardMoreLightIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <G>
        <Rect width={24} height={24} rx={12} fill="#25B851" />
        <Circle cx={7} cy={12} r={1.5} fill="white" />
        <Circle cx={12} cy={12} r={1.5} fill="white" />
        <Circle cx={17} cy={12} r={1.5} fill="white" />
      </G>
    </Svg>
  );
}

export function PinBadgeIcon() {
  return (
    <Svg width={10} height={11.2} viewBox="0 0 10 11.2" fill="none">
      <G>
        <Path d="M5 6.6V10.6M3 0.6H7L6.5 4.6L9 6.6H1L3.5 4.6L3 0.6Z" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" stroke="white" />
      </G>
    </Svg>
  );
}

export function LockBadgeIcon() {
  return (
    <Svg width={10} height={10.15} viewBox="0 0 10 10.15" fill="none">
      <G>
        <Rect x={1} y={4.15} width={8} height={6} rx={1.5} fill="white" />
        <Path d="M2.5 4.65V3.15C2.5 1.75 3.6 0.65 5 0.65C6.4 0.65 7.5 1.75 7.5 3.15V4.65" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" stroke="white" />
      </G>
    </Svg>
  );
}

export function MenuEditIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
      <G>
        <Path d="M2 14V11.5L11 2.5C11.6 1.9 12.5 1.9 13.1 2.5L13.5 2.9C14.1 3.5 14.1 4.4 13.5 5L4.5 14H2Z" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" stroke="#1B2620" />
      </G>
    </Svg>
  );
}

export function MenuGlobeIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
      <G>
        <Circle cx={9} cy={9} r={6.2} strokeWidth={1.6} stroke="#1B2620" />
        <Path d="M2 9H16M9 2C6 5 6 13 9 16C12 13 12 5 9 2Z" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" stroke="#1B2620" />
      </G>
    </Svg>
  );
}

export function MenuPinIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
      <G>
        <Path d="M9 9.5V16M6 2H12L11.3 7L14 9.5H4L6.7 7L6 2Z" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" stroke="#1B2620" />
      </G>
    </Svg>
  );
}

export function MenuTrashIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
      <G>
        <Path d="M3 5H15M7 5V3H11V5M4.5 5L5.5 16H12.5L13.5 5" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" stroke="#E2553F" />
      </G>
    </Svg>
  );
}

export function FollowPlusIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
      <G>
        <Path d="M7 1V13M1 7H13" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" stroke="white" />
      </G>
    </Svg>
  );
}

export function AddBadgeIcon() {
  return (
    <Svg width={26} height={26} viewBox="0 0 26 26" fill="none">
      <G>
        <Rect x={1.5} y={1.5} width={23} height={23} rx={11.5} fill="#25B851" />
        <Rect x={1.5} y={1.5} width={23} height={23} rx={11.5} stroke="#FFFDFA" strokeWidth={3} />
        <Path d="M13 8V18M8 13H18" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" stroke="white" />
      </G>
    </Svg>
  );
}

export function Chevron16Icon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <G>
        <Path d="M6 3L11 8L6 13" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" stroke="#A3AEA7" />
      </G>
    </Svg>
  );
}

export function PlayCircleIcon() {
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
      <G>
        <Rect width={28} height={28} rx={14} fill="white" />
        <Path d="M10.5 8.5L19.5 14L10.5 19.5V8.5Z" fill="#25B851" />
      </G>
    </Svg>
  );
}

export function MicIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <G>
        <Rect x={7.85} y={2.85} width={6.3} height={11.3} rx={3.15} strokeWidth={1.7} stroke="#5E6B63" />
        <Path d="M4.5 10C4.5 14 7.5 16.5 11 16.5M11 16.5C14.5 16.5 17.5 14 17.5 10M11 16.5V19.5" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" stroke="#5E6B63" />
      </G>
    </Svg>
  );
}

export function ImageIconIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <G>
        <Rect x={2.85} y={3.85} width={16.3} height={14.3} rx={3.15} strokeWidth={1.7} stroke="#5E6B63" />
        <Path d="M3 12L8 7L12 11L15 8.5L19 12" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" stroke="#5E6B63" />
      </G>
    </Svg>
  );
}

export function ReactionHeartIcon() {
  return (
    <Svg width={27} height={18} viewBox="0 0 27 18" fill="none">
      <G>
        <Rect x={0.5} y={0.5} width={26} height={17} rx={8.5} fill="white" />
        <Rect x={0.5} y={0.5} width={26} height={17} rx={8.5} stroke="#E4EAE6" />
        <Path d="M13.5 14C13.5 14 8 10.5 8 7.1C8 5.3 9.3 4 10.9 4C12 4 12.9 4.6 13.5 5.5C14.1 4.6 15 4 16.1 4C17.7 4 19 5.3 19 7.1C19 10.5 13.5 14 13.5 14Z" fill="#E2553F" />
      </G>
    </Svg>
  );
}

export function WaveAxesIcon() {
  return (
    <Svg width={121.4} height={73.4} viewBox="0 0 121.4 73.4" fill="none">
      <Path opacity={0.7} d="M0.7 36.7H120.7M10.7 0.7V72.7" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" stroke="white" />
    </Svg>
  );
}

export function WaveSineIcon() {
  return (
    <Svg width={112.201} height={65.3381} viewBox="0 0 112.201 65.3381" fill="none">
      <Path d="M1.10026 31.1C11.1003 -8.9 21.1003 -8.9 31.1003 31.1C41.1003 71.1 51.1003 71.1 61.1003 31.1C71.1003 -8.9 81.1003 -8.9 91.1003 31.1C101.1 71.1 106.1 71.1 111.1 51.1" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" stroke="#A6E07A" />
    </Svg>
  );
}
