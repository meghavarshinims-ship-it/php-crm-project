import { useRoutePlanner } from './hooks/use-route-planner'
import { useRouteOptimization } from './hooks/use-route-optimization'
import { useFindNearby } from './hooks/use-find-nearby'
import { LeadListPanel } from './components/lead-list-panel'
import { MapView } from './components/map-view'
import { USER_LOCATION } from './constants'
import { Main } from '@/components/layout/main'
import { calculateEuclideanDistance } from './utils/distance-calculator'
import './styles/route-planner.css'

export default function RoutePlanner() {
  const {
    searchQuery,
    selectedLeads,
    currentRoute,
    aiInsight,
    filteredLeads,
    isCalculating,
    hoveredLeadId,
    mapType,
    timeFilter,
    sortBy,
    setSearchQuery,
    toggleLeadSelection,
    clearSelection,
    setCurrentRoute,
    setAiInsight,
    setIsCalculating,
    setHoveredLeadId,
    setMapType,
    setTimeFilter,
    setSortBy,
  } = useRoutePlanner()

  const { createRoute } = useRouteOptimization()
  const findNearby = useFindNearby()

  const handlePlanRoute = async () => {
    if (selectedLeads.length === 0) return

    setIsCalculating(true)
    try {
      const { route, insight } = await createRoute(
        USER_LOCATION,
        filteredLeads,
        selectedLeads
      )
      setCurrentRoute(route)
      setAiInsight(insight)
    } catch (error) {
      console.error('Error creating route:', error)
      setAiInsight('Error creating route. Please try again.')
    } finally {
      setIsCalculating(false)
    }
  }

  const handleReOptimize = async () => {
    if (!currentRoute) return

    setIsCalculating(true)
    try {
      const { route, insight } = await createRoute(
        USER_LOCATION,
        filteredLeads,
        currentRoute.order
      )
      setCurrentRoute(route)
      setAiInsight(insight)
    } catch (error) {
      console.error('Error re-optimizing route:', error)
      setAiInsight('Error re-optimizing route. Please try again.')
    } finally {
      setIsCalculating(false)
    }
  }

  const handleFindNearby = (leadId: string) => {
    const nearbyIds = findNearby(leadId, filteredLeads)
    // Auto-select the 3 nearest leads
    nearbyIds.forEach((id) => {
      if (!selectedLeads.includes(id)) {
        toggleLeadSelection(id)
      }
    })
  }

  const handleMarkerClick = (leadId: string) => {
    toggleLeadSelection(leadId)
  }

  const handleReset = () => {
    // Reset everything to starting state
    clearSelection()
    setSearchQuery('')
  }

  const handleRouteReorder = (newOrder: string[]) => {
    if (!currentRoute) return

    // Update route with new order - get leads from filteredLeads to ensure we have all data
    const reorderedLeads = newOrder
      .map((id) => filteredLeads.find((lead) => lead.id === id))
      .filter((lead): lead is typeof filteredLeads[0] => lead !== undefined)

    // Recalculate distance and time for the new route order using haversine formula
    let totalDistance = 0
    let currentLat = USER_LOCATION.lat
    let currentLng = USER_LOCATION.lng

    for (const lead of reorderedLeads) {
      const distance = calculateEuclideanDistance(currentLat, currentLng, lead.lat, lead.lng)
      totalDistance += distance
      currentLat = lead.lat
      currentLng = lead.lng
    }

    const estimatedTime = totalDistance / 50 // Assuming 50 km/h average speed

    setCurrentRoute({
      ...currentRoute,
      order: newOrder,
      leads: reorderedLeads,
      totalDistance: Math.round(totalDistance * 100) / 100,
      estimatedTime: Math.round(estimatedTime * 100) / 100,
    })
  }

  return (
    <Main className='h-full overflow-hidden p-0'>
      <div className='flex flex-col lg:flex-row h-full w-full'>
        <LeadListPanel
          leads={filteredLeads}
          selectedLeads={selectedLeads}
          currentRoute={currentRoute}
          aiInsight={aiInsight}
          onLeadSelect={toggleLeadSelection}
          onFindNearby={handleFindNearby}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onPlanRoute={handlePlanRoute}
          onReOptimize={handleReOptimize}
          onReset={handleReset}
          onRouteReorder={handleRouteReorder}
          isCalculating={isCalculating}
          hoveredLeadId={hoveredLeadId}
          setHoveredLeadId={setHoveredLeadId}
          userLocation={USER_LOCATION}
          timeFilter={timeFilter}
          sortBy={sortBy}
          onTimeFilterChange={setTimeFilter}
          onSortChange={setSortBy}
        />
        <div className='flex-1 min-h-[400px] lg:min-h-0'>
          <MapView
            leads={filteredLeads}
            selectedLeads={selectedLeads}
            currentRoute={currentRoute}
            userLocation={USER_LOCATION}
            onMarkerClick={handleMarkerClick}
            hoveredLeadId={hoveredLeadId}
            mapType={mapType}
            onMapTypeChange={setMapType}
          />
        </div>
      </div>
    </Main>
  )
}
