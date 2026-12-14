// Passed to expo-font's useFonts. Keys must match names in typography.ts.
// Font files live in assets/fonts (not @expo-google-fonts) because Vercel does not deploy node_modules,
// so web exports that reference assets/node_modules/... fall back to index.html.
// Paperlogy: only the Bold (700) file is loaded because display tokens use only that weight.
export const fontAssets = {
  Paperlogy_700Bold: require('../../assets/fonts/Paperlogy/Paperlogy-7Bold.ttf'),
  NotoSansKR_400Regular: require('../../assets/fonts/NotoSansKR/NotoSansKR_400Regular.ttf'),
  NotoSansKR_500Medium: require('../../assets/fonts/NotoSansKR/NotoSansKR_500Medium.ttf'),
  NotoSansKR_700Bold: require('../../assets/fonts/NotoSansKR/NotoSansKR_700Bold.ttf'),
  NanumPenScript_400Regular: require('../../assets/fonts/NanumPenScript/NanumPenScript_400Regular.ttf'),
};
