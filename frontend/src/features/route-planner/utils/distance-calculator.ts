/**
 * Calculate Euclidean distance between two points
 * @param lat1 Latitude of first point
 * @param lng1 Longitude of first point
 * @param lat2 Latitude of second point
 * @param lng2 Longitude of second point
 * @returns Distance in kilometers
 */
export function calculateEuclideanDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  // Convert degrees to radians
  const R = 6371 // Earth's radius in kilometers
  const lat1Num = Number(lat1)
  const lng1Num = Number(lng1)
  const lat2Num = Number(lat2)
  const lng2Num = Number(lng2)

  if (isNaN(lat1Num) || isNaN(lng1Num) || isNaN(lat2Num) || isNaN(lng2Num)) {
    return 0
  }

  const dLat = ((lat2Num - lat1Num) * Math.PI) / 180
  const dLng = ((lng2Num - lng1Num) * Math.PI) / 180

  // Haversine formula (more accurate than simple Euclidean for geographic coordinates)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1Num * Math.PI) / 180) *
      Math.cos((lat2Num * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const distance = R * c

  return distance
}

