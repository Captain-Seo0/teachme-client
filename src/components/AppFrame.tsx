import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppFrame } from '@/hooks/useAppFrame';
import { colors } from '@/theme';

type Props = {
  children: ReactNode;
  /**
   * For the content of a <Modal>: a modal is drawn over the whole browser window,
   * so its content is put back into the same centered column, without a background.
   */
  modal?: boolean;
};

/**
 * On a wide web window, draws the app as a phone-width column in the middle of the page.
 * On native and narrow web windows it renders its children as they are.
 */
export function AppFrame({ children, modal = false }: Props) {
  const { framed, width } = useAppFrame();
  if (!framed) return <>{children}</>;

  return (
    <View style={[styles.page, modal ? styles.pageModal : null]}>
      <View style={[styles.column, { width }, modal ? null : styles.columnApp]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: colors.neutral[200],
  },
  pageModal: { backgroundColor: 'transparent' },
  column: {
    height: '100%',
    overflow: 'hidden',
  },
  columnApp: {
    backgroundColor: colors.neutral[25],
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: colors.neutral[300],
    shadowColor: colors.green[900],
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
  },
});
