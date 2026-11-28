import { Pressable } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, spacing } from '@/theme';

// Source: Figma "이메일 로그인" 비밀번호 보기 icon (node 16:251, 20 x 20).
const SIZE = 20;

export function PasswordToggle({ visible, onToggle }: { visible: boolean; onToggle: () => void }) {
  const stroke = colors.text.tertiary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={visible ? '비밀번호 숨기기' : '비밀번호 보기'}
      hitSlop={spacing[8]}
      onPress={onToggle}
    >
      <Svg width={SIZE} height={SIZE} viewBox="0 0 20 20" fill="none">
        <Path
          d="M1.5 10C3 6.5 6.2 4.2 10 4.2S17 6.5 18.5 10C17 13.5 13.8 15.8 10 15.8S3 13.5 1.5 10Z"
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Circle cx={10} cy={10} r={2.6} stroke={stroke} strokeWidth={1.6} />
        {visible ? null : <Path d="M3.5 16.5L16.5 3.5" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />}
      </Svg>
    </Pressable>
  );
}
