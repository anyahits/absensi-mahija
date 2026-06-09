/**
 * Haversine great-circle distance between two GPS coordinates.
 * @returns distance in meters (rounded to 2 decimals)
 */
export function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

/**
 * Validate that an employee's reported position is acceptable for attendance.
 * Both rules are enforced server-side.
 *
 * @returns {{ ok: boolean, distance: number, reason?: string }}
 */
export function validateLocation({
  lat,
  lon,
  accuracy,
  officeLat,
  officeLon,
  radiusMeter,
  maxAccuracyMeter,
}) {
  const distance = haversineMeters(officeLat, officeLon, lat, lon);

  if (accuracy > maxAccuracyMeter) {
    return {
      ok: false,
      distance,
      reason: `Akurasi GPS ${accuracy}m melebihi batas maksimal ${maxAccuracyMeter}m. Coba lagi di tempat dengan sinyal lebih baik.`,
    };
  }

  if (distance > radiusMeter) {
    return {
      ok: false,
      distance,
      reason: `Anda berada ${distance}m dari kantor (radius diizinkan ${radiusMeter}m).`,
    };
  }

  return { ok: true, distance };
}
