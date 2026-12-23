const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

/**
 * Haversine distance in metres between two GPS coordinates.
 */
export function distanceMeters(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number,
): number {
  const dLat = toRadians(toLat - fromLat);
  const dLon = toRadians(toLon - fromLon);
  const lat1 = toRadians(fromLat);
  const lat2 = toRadians(toLat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

export type GeofenceResult = {
  distanceMeters: number;
  withinGeofence: boolean;
};

/**
 * Validates a GPS fix against a site geofence.
 * Locations without coordinates or radius cannot be validated, so they are
 * treated as "not verifiable" and reported as within the fence.
 */
export function checkGeofence(input: {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  siteLatitude: number | null | undefined;
  siteLongitude: number | null | undefined;
  radiusMeters: number | null | undefined;
}): GeofenceResult {
  const { latitude, longitude, siteLatitude, siteLongitude, radiusMeters } = input;

  if (
    latitude == null ||
    longitude == null ||
    siteLatitude == null ||
    siteLongitude == null ||
    !radiusMeters ||
    radiusMeters <= 0
  ) {
    return { distanceMeters: 0, withinGeofence: true };
  }

  const distance = distanceMeters(
    Number(latitude),
    Number(longitude),
    Number(siteLatitude),
    Number(siteLongitude),
  );

  return { distanceMeters: Math.round(distance * 100) / 100, withinGeofence: distance <= radiusMeters };
}
