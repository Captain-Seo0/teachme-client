import { Platform, useWindowDimensions } from 'react-native';

/** Widest the app is drawn on a wide web screen (a large phone). */
export const APP_FRAME_MAX_WIDTH = 430;
/** Web windows wider than this show the app as a centered phone-width column. */
const APP_FRAME_BREAKPOINT = 500;

/**
 * Size of the area the app is drawn in. Same as the window on native and on narrow web
 * windows; on a wide web window it is the centered column (see AppFrame).
 * `offsetX` is the column's left edge in window coordinates (0 when not framed).
 */
export function useAppFrame() {
  const { width, height } = useWindowDimensions();
  const framed = Platform.OS === 'web' && width > APP_FRAME_BREAKPOINT;
  const frameWidth = framed ? APP_FRAME_MAX_WIDTH : width;
  return { width: frameWidth, height, offsetX: framed ? (width - frameWidth) / 2 : 0, framed };
}
