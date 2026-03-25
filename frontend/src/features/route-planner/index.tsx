import { useRoutePlanner } from './hooks/use-route-planner'
import { useRouteOptimization } from './hooks/use-route-optimization'
import { useFindNearby } from './hooks/use-find-nearby'
import { LeadListPanel } from './components/lead-list-panel'
import { MapView } from './components/map-view'

import { Main } from '@/components/layout/main'
import { calculateEuclideanDistance } from './utils/distance-calculator'
import { useCreateSavedRoute } from './hooks/use-saved-routes'
import { toast } from '@/lib/toast-utils'
import { format } from 'date-fns'
import './styles/route-planner.css'
import { PageHeader } from '@/components/ui/page-header'
import { useTranslation } from 'react-i18next'

export default function RoutePlanner() {
  const { state, actions } = useRoutePlanner()
  const { t } = useTranslation()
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
    targetDate,
    isLoading,
    // Nearby state
    referenceLeadId,
    nearbyLeads,
    showNearbyPanel,
    isSearchingNearby,
    // Location state
    userLocation,
    locationError,
    // isLocationLoading,
    // isWatchActive,
  } = state

  const {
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
    setTargetDate,
    loadSavedRoute,
    // Nearby actions
    setReferenceLeadId,
    setNearbyLeads,
    setShowNearbyPanel,
    setIsSearchingNearby,
  } = actions

  const { createRoute } = useRouteOptimization()
  const { findNearbyLeads } = useFindNearby()
  const { mutateAsync: saveRouteAsync } = useCreateSavedRoute()

  const handlePlanRoute = async () => {
    if (selectedLeads.length === 0 || !userLocation) return

    setIsCalculating(true)

    // Combine all potential leads to ensure we have data for selected nearby contacts
    const allAvailableLeads = [...filteredLeads, ...nearbyLeads]
    // Filter duplicates by ID
    const uniqueLeads = Array.from(new Map(allAvailableLeads.map(item => [item.id, item])).values())

    try {
      const { route, insight } = await createRoute(
        userLocation, // Use dynamic location
        uniqueLeads,
        selectedLeads
      )
      setCurrentRoute(route)
      setAiInsight(insight)

      // Auto-save the route
      try {
        const stops = route.order.map((leadId, index) => {
          const lead = route.leads.find((l) => l.id === leadId)
          if (!lead) return null

          return {
            stop_order: index + 1,
            latitude: lead.lat,
            longitude: lead.lng,
            appointment_id: lead.type === 'appointment'
              ? (typeof lead.id === 'string' && lead.id.startsWith('appointment-')
                ? parseInt(lead.id.replace('appointment-', ''))
                : parseInt(lead.id))
              : undefined,
            contact_id: lead.contactId
              ? (typeof lead.contactId === 'string' && lead.contactId.startsWith('contact-')
                ? parseInt(lead.contactId.replace('contact-', ''))
                : parseInt(lead.contactId.toString()))
              : undefined,
            meta: {
              name: lead.name,
              address: lead.address,
              status: lead.status
            }
          }
        }).filter(Boolean) as any[]

        await saveRouteAsync({
          name: '', // Empty name triggers backend auto-generation
          route_date: format(targetDate, 'yyyy-MM-dd'),
          total_distance: Math.round((route.totalDistance ?? 0) * 1000), // Convert km to meters
          estimated_time: Math.round((route.estimatedTime ?? 0) * 60 * 60), // Convert hours to seconds
          stops: stops
        })
      } catch (saveError) {
        console.error('Error auto-saving route:', saveError)
      }

    } catch (error) {
      console.error('Error creating route:', error)
      setAiInsight(t('route_planner.error_creating_route_message'))
    } finally {
      setIsCalculating(false)
    }
  }

  const handleReOptimize = async () => {
    if (!currentRoute || !userLocation) return

    setIsCalculating(true)
    try {
      const { route, insight } = await createRoute(
        userLocation, // Use dynamic location
        filteredLeads,
        currentRoute.order
      )
      setCurrentRoute(route)
      setAiInsight(insight)
    } catch (error) {
      console.error('Error re-optimizing route:', error)
      setAiInsight(t('route_planner.error_re_optimizing_route_message'))
    } finally {
      setIsCalculating(false)
    }
  }

  const handleFindNearby = async (leadId: string) => {
    console.log('handleFindNearby called with leadId:', leadId)
    const refLead: any = filteredLeads.find((l) => l.id === leadId)
    console.log('Reference lead:', refLead)

    if (!refLead) {
      console.log('Lead not found')
      return
    }

    if (!refLead.lat || !refLead.lng || refLead.lat === 0 || refLead.lng === 0) {
      console.log('Lead has no valid coordinates:', refLead.lat, refLead.lng)
      // Import toast at top of file if not already
      toast.error(t('route_planner.appointment_no_location_coordinates'), { duration: 3000 })
      return
    }

    // Set reference lead and start searching
    setReferenceLeadId(leadId)
    setIsSearchingNearby(true)
    setShowNearbyPanel(true)

    try {
      // 1. Find nearby appointments (client-side)
      const nearbyAppointments = findNearbyLeads(leadId, filteredLeads, 20)

      // 2. Find nearby contacts (server-side)
      const { fetchGeocodedContacts } = await import('./api/geocoded-contacts')
      const contactsResponse = await fetchGeocodedContacts('', refLead.lat, refLead.lng, 20)

      const nearbyContacts = (contactsResponse.data || [])
        .map((contact: any) => ({
          id: `contact-${contact.id}`,
          name: contact.full_name || `${contact.first_name} ${contact.last_name}`.trim() || 'Unknown',
          company: 'Contact',
          address: contact.address || contact.city || 'No address',
          city: contact.city || '',
          state: contact.state || '',
          lat: contact.latitude,
          lng: contact.longitude,
          timeAvailability: {
            start: '09:00',
            end: '17:00',
          },
          status: 'contact',
          appointment_date: '',
          phone: contact.phone_no || '',
          email: contact.email || '',
          meeting_location: '',
          contactId: contact.id,
          geoStatus: contact.geo_status,
          type: 'contact' as const,
          distance: contact.distance || calculateEuclideanDistance(refLead.lat, refLead.lng, contact.latitude, contact.longitude),
        }))
        // Filter out contacts that are already present as appointments (by contactId usually, or loose name match?)
        // For now, simpler to filter by ID if possible, but appointments use numeric ID and contacts use 'contact-ID'
        // Let's filter out if the exact same contact ID is already in the nearby appointments list
        .filter(c => !nearbyAppointments.some(appt => appt.contactId === c.contactId))

      // 3. Merge, filter by radius (500km), and sort
      const allNearby = [...nearbyAppointments, ...nearbyContacts]
        .filter(lead => (lead.distance || 0) <= 500) // Limit to 500km radius
        .sort((a, b) => (a.distance || 0) - (b.distance || 0))
        .slice(0, 50) // Limit total results

      console.log('Found nearby leads (mixed):', allNearby)
      setNearbyLeads(allNearby)

    } catch (error) {
      console.error('Error finding nearby:', error)
      toast.error(t('route_planner.error_loading_nearby_contacts'), { duration: 3000 })
      // Fallback to just appointments if API fails
      const nearby = findNearbyLeads(leadId, filteredLeads, 10)
      setNearbyLeads(nearby)
    } finally {
      setIsSearchingNearby(false)
    }
  }

  const handleCloseNearbyPanel = () => {
    setShowNearbyPanel(false)
    setReferenceLeadId(null)
    setNearbyLeads([])
  }

  const handleAddNearbyToRoute = (nearbyIds: string[]) => {
    // Add each nearby lead to selection
    nearbyIds.forEach((id) => {
      if (!selectedLeads.includes(id)) {
        toggleLeadSelection(id)
      }
    })
    // Close the panel
    handleCloseNearbyPanel()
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
    let currentLat: any = userLocation?.lat || 0 // Use dynamic location
    let currentLng: any = userLocation?.lng || 0

    for (const lead of reorderedLeads as any[]) {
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
    <>
      <PageHeader className='border-b'>{t("menu.route_planner")}</PageHeader>
      <Main className='h-[calc(100vh-4rem)] overflow-hidden p-0'>
        <div className="flex flex-col lg:flex-row h-full w-full">
          {/* Map – TOP on sm, RIGHT on lg */}
          <div className="order-1 lg:order-2 flex-1 min-h-[400px] lg:min-h-0">
            <MapView
              leads={showNearbyPanel ? nearbyLeads : filteredLeads}
              selectedLeads={selectedLeads}
              currentRoute={currentRoute}
              userLocation={userLocation}
              onMarkerClick={handleMarkerClick}
              hoveredLeadId={hoveredLeadId}
              mapType={mapType}
              onMapTypeChange={setMapType}
            />
          </div>

          {/* List – BOTTOM on sm, LEFT on lg */}
          <div className="order-2 lg:order-1 pt-3">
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
              userLocation={userLocation} // Pass dynamic location
              locationError={locationError} // Pass location error
              timeFilter={timeFilter}
              sortBy={sortBy}
              onTimeFilterChange={setTimeFilter}
              onSortChange={setSortBy}
              targetDate={targetDate}
              onDateChange={setTargetDate}
              isLoading={isLoading}
              onLoadRoute={loadSavedRoute}
              // Nearby props
              referenceLeadId={referenceLeadId}
              nearbyLeads={nearbyLeads}
              showNearbyPanel={showNearbyPanel}
              isSearchingNearby={isSearchingNearby}
              onCloseNearbyPanel={handleCloseNearbyPanel}
              onAddNearbyToRoute={handleAddNearbyToRoute}
            />
          </div>
        </div>
      </Main>
    </>
  )
}
