import { Lead, UserLocation, RoutePlan } from '../types'
import { calculateEuclideanDistance } from './distance-calculator'

/**
 * Fallback route optimization using nearest neighbor algorithm
 * Starts from user location and visits nearest unvisited lead
 */
export function optimizeRoute(
  userLocation: UserLocation,
  leads: Lead[],
  selectedLeadIds: string[]
): RoutePlan {
  // Filter leads to only selected ones
  const selectedLeads = leads.filter((lead) => selectedLeadIds.includes(lead.id))

  if (selectedLeads.length === 0) {
    return {
      leads: [],
      order: [],
    }
  }

  // If only one lead, return it
  if (selectedLeads.length === 1) {
    return {
      leads: selectedLeads,
      order: [selectedLeads[0].id],
    }
  }

  // Nearest neighbor algorithm
  const route: Lead[] = []
  const visited = new Set<string>()
  let currentLat = userLocation.lat
  let currentLng = userLocation.lng
  let totalDistance = 0

  // Find nearest unvisited lead repeatedly
  while (route.length < selectedLeads.length) {
    let nearestLead: Lead | null = null
    let nearestDistance = Infinity

    for (const lead of selectedLeads) {
      if (visited.has(lead.id)) continue

      const distance = calculateEuclideanDistance(
        currentLat,
        currentLng,
        lead.lat,
        lead.lng
      )

      if (distance < nearestDistance) {
        nearestDistance = distance
        nearestLead = lead
      }
    }

    if (nearestLead) {
      route.push(nearestLead)
      visited.add(nearestLead.id)
      totalDistance += nearestDistance
      currentLat = nearestLead.lat
      currentLng = nearestLead.lng
    } else {
      break
    }
  }

  // Calculate estimated time (assuming average speed of 50 km/h)
  const estimatedTime = totalDistance / 50 // hours

  return {
    leads: route,
    order: route.map((lead) => lead.id),
    totalDistance: Math.round(totalDistance * 100) / 100, // Round to 2 decimals
    estimatedTime: Math.round(estimatedTime * 100) / 100,
  }
}

