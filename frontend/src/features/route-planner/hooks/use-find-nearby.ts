import { Lead } from '../types'
import { calculateEuclideanDistance } from '../utils/distance-calculator'

/**
 * Hook for finding nearby leads
 * Returns a function that finds the 3 nearest leads to a given lead
 */
export function useFindNearby() {
  return (leadId: string, allLeads: Lead[]): string[] => {
    const targetLead = allLeads.find((lead) => lead.id === leadId)
    if (!targetLead) return []

    // Calculate distances from target lead to all other leads
    const leadsWithDistance = allLeads
      .filter((lead) => lead.id !== leadId)
      .map((lead) => ({
        lead,
        distance: calculateEuclideanDistance(
          targetLead.lat,
          targetLead.lng,
          lead.lat,
          lead.lng
        ),
      }))

    // Sort by distance and take top 3
    const nearestLeads = leadsWithDistance
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3)
      .map((item) => item.lead.id)

    return nearestLeads
  }
}

