import * as Location from 'expo-location';

/**
 * Request permission and grab a high-accuracy fix.
 * Returns { latitude, longitude, gps_accuracy }.
 * Throws a user-friendly Error on permission denial / failure.
 */
export async function getCurrentPosition() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Izin lokasi ditolak. Aktifkan izin lokasi untuk melakukan absensi.');
  }

  const services = await Location.hasServicesEnabledAsync();
  if (!services) {
    throw new Error('GPS tidak aktif. Aktifkan layanan lokasi di perangkat Anda.');
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    gps_accuracy: Math.round((pos.coords.accuracy ?? 9999) * 100) / 100,
  };
}
