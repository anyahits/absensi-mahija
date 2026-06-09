import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Resolve the backend base URL.
 *  - Android emulator reaches the host machine via 10.0.2.2
 *  - iOS simulator can use localhost
 *  - On a physical device, set EXPO_PUBLIC_API_BASE_URL to your machine's LAN IP
 *    (e.g. http://192.168.1.10:4000) or your deployed API URL.
 */
function resolveBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (fromEnv) return fromEnv;

  const fromExtra = Constants.expoConfig?.extra?.apiBaseUrl;
  if (fromExtra && Platform.OS !== 'ios') return fromExtra;

  return Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';
}

export const API_BASE_URL = resolveBaseUrl();
