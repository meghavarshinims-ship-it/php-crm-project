import { Lead, UserLocation, RoutePlan } from '../types'
import { optimizeRoute } from './route-optimizer'

/**
 * Optimize route using Gemini AI if API key is available
 * Falls back to standard optimizer if AI is unavailable
 */
export async function optimizeRouteWithAI(
  userLocation: UserLocation,
  leads: Lead[],
  selectedLeadIds: string[]
): Promise<{ route: RoutePlan; insight: string }> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY

  // If no API key, use fallback
  if (!apiKey) {
    const route = optimizeRoute(userLocation, leads, selectedLeadIds)
    return {
      route,
      insight: 'Optimization service unavailable. Using standard order.',
    }
  }

  try {
    // Import Google Generative AI
    const { GoogleGenerativeAI } = await import('@google/generative-ai')
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' })

    // Filter selected leads
    const selectedLeads = leads.filter((lead) => selectedLeadIds.includes(lead.id))

    // Prepare prompt for route optimization
    const prompt = `You are a route optimization expert. Optimize the following route:

Starting Location: ${userLocation.lat}, ${userLocation.lng}

Leads to visit:
${selectedLeads
  .map(
    (lead, idx) =>
      `${idx + 1}. ${lead.name} (${lead.company}) - ${lead.address} (${lead.lat}, ${lead.lng}) - Available: ${lead.timeAvailability.start} to ${lead.timeAvailability.end}`
  )
  .join('\n')}

Requirements:
1. Start from the starting location
2. Visit all leads in the most efficient order
3. Respect time windows when possible
4. Minimize total travel distance
5. Return only a JSON array of lead IDs in the optimal order, like: ["id1", "id2", "id3"]`

    const result = await model.generateContent(prompt)
    const response = await result.response
    const text = response.text()

    // Try to parse JSON from response
    let order: string[] = []
    try {
      // Extract JSON array from response
      const jsonMatch = text.match(/\[.*?\]/s)
      if (jsonMatch) {
        order = JSON.parse(jsonMatch[0])
      } else {
        throw new Error('No JSON array found')
      }
    } catch (parseError) {
      // If parsing fails, use fallback
      throw new Error('Failed to parse AI response')
    }

    // Validate order contains all selected lead IDs
    const validOrder = order.filter((id) => selectedLeadIds.includes(id))
    const missingIds = selectedLeadIds.filter((id) => !validOrder.includes(id))
    const finalOrder = [...validOrder, ...missingIds]

    // Reorder leads according to AI suggestion
    const orderedLeads = finalOrder
      .map((id) => selectedLeads.find((lead) => lead.id === id))
      .filter((lead): lead is Lead => lead !== undefined)

    // Calculate total distance and estimated time
    let totalDistance = 0
    let currentLat = userLocation.lat
    let currentLng = userLocation.lng

    const { calculateEuclideanDistance } = await import('./distance-calculator')

    for (const lead of orderedLeads) {
      if (lead.lat && lead.lng) {
        totalDistance += calculateEuclideanDistance(
          currentLat,
          currentLng,
          lead.lat,
          lead.lng
        )
        currentLat = lead.lat
        currentLng = lead.lng
      }
    }

    const estimatedTime = totalDistance / 50 // Assuming 50 km/h

    const route: RoutePlan = {
      leads: orderedLeads,
      order: finalOrder,
      totalDistance: Math.round(totalDistance * 100) / 100,
      estimatedTime: Math.round(estimatedTime * 100) / 100,
    }

    // Generate insight text
    const insight = `AI-optimized route considering time windows and shortest path. Total stops: ${orderedLeads.length}.`

    return { route, insight }
  } catch (error) {
    // On any error, use fallback
    console.warn('AI optimization failed, using fallback:', error)
    const route = optimizeRoute(userLocation, leads, selectedLeadIds)
    return {
      route,
      insight: 'Optimization service unavailable. Using standard order.',
    }
  }
}

