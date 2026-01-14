import { Lead, UserLocation, RoutePlan } from '../types'
import { optimizeRoute } from '../utils/route-optimizer'
import { optimizeRouteWithAI } from '../utils/ai-optimizer'
import { t } from 'i18next';

/**
 * Hook for route optimization
 * Handles both AI and fallback optimization
 */
export function useRouteOptimization() {
  const createRoute = async (
    userLocation: UserLocation,
    leads: Lead[],
    selectedLeadIds: string[]
  ): Promise<{ route: RoutePlan; insight: string }> => {
    // Check if Gemini API key exists
    const hasAIKey = !!import.meta.env.VITE_GEMINI_API_KEY

    if (hasAIKey) {
      try {
        return await optimizeRouteWithAI(userLocation, leads, selectedLeadIds)
      } catch (error) {
        // Fallback on error
        const route = optimizeRoute(userLocation, leads, selectedLeadIds)
        return {
          route,
          insight: t("route_planner.optimization_service_unavailable"),
        }
      }
    } else {
      // Use fallback optimizer
      const route = optimizeRoute(userLocation, leads, selectedLeadIds)
      return {
        route,
        insight: t("route_planner.optimization_service_unavailable"),
      }
    }
  }

  return { createRoute }
}

