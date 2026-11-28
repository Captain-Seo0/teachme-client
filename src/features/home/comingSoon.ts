import { Alert } from 'react-native';

/** Shown by entry points whose screens another teammate is still building. */
export function showComingSoon() {
  Alert.alert('준비 중이에요');
}
