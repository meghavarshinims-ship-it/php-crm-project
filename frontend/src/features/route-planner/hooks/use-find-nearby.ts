import { Lead } from '../types'
import { calculateEuclideanDistance } from '../utils/distance-calculator'

/**
 * Lead with distance information
 */
export interface NearbyLead extends Lead {
  distance: number // in km
}

/**
 * Hook for finding nearby leads
 * Returns a function that finds nearby leads with distance information
 */
export function useFindNearby() {
  /**
   * Find nearby leads from a reference point
   * @param referenceId - ID of the reference lead
   * @param allLeads - All available leads
   * @param limit - Maximum number of nearby leads to return (default 10)
   * @returns Array of leads with distance, sorted by distance
   */
  const findNearbyLeads = (referenceId: string, allLeads: Lead[], limit = 10): NearbyLead[] => {
    const targetLead: any = allLeads.find((lead) => lead.id === referenceId)
    if (!targetLead || !targetLead.lat || !targetLead.lng) return []

    // Calculate distances from target lead to all other leads with valid coordinates
    const leadsWithDistance = allLeads
      .filter((lead: any) => 
        lead.id !== referenceId && 
        lead.lat && 
        lead.lng && 
        lead.lat !== 0 && 
        lead.lng !== 0
      )
      .map((lead: any) => ({
        ...lead,
        distance: calculateEuclideanDistance(
          targetLead.lat,
          targetLead.lng,
          lead.lat,
          lead.lng
        ),
      }))

    // Sort by distance and take top N
    return leadsWithDistance
      .sort((a, b) => a.distance - b.distance)
      .slice(0, limit)
  }

  /**
   * Find nearby leads from specific coordinates
   * @param lat - Reference latitude
   * @param lng - Reference longitude
   * @param allLeads - All available leads
   * @param excludeIds - IDs to exclude from results
   * @param limit - Maximum number of nearby leads to return (default 10)
   */
  const findNearbyFromCoordinates = (
    lat: number,
    lng: number,
    allLeads: Lead[],
    excludeIds: string[] = [],
    limit = 10
  ): NearbyLead[] => {
    if (!lat || !lng) return []

    const leadsWithDistance = allLeads
      .filter((lead: any) => 
        !excludeIds.includes(lead.id) && 
        lead.lat && 
        lead.lng && 
        lead.lat !== 0 && 
        lead.lng !== 0
      )
      .map((lead: any) => ({
        ...lead,
        distance: calculateEuclideanDistance(lat, lng, lead.lat, lead.lng),
      }))

    return leadsWithDistance
      .sort((a, b) => a.distance - b.distance)
      .slice(0, limit)
  }

  return {
    findNearbyLeads,
    findNearbyFromCoordinates,
  }
}
