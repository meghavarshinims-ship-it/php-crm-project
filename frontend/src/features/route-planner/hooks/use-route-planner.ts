import { useState, useMemo } from 'react'
import { RoutePlan, Lead } from '../types'
import { NearbyLead } from './use-find-nearby'
import { useListAppointments } from '@/features/calendar-event-v2/hooks/useListAppointments'
import { format, subDays, addDays } from 'date-fns'
import { getSavedRoute, createSavedRoute } from '../api/saved-routes'
import { toast } from '@/lib/toast-utils'
import { useGeocodedContacts, GeocodedContact } from '../api/geocoded-contacts'
import { useGeolocation } from './use-geolocation'
import { useTranslation } from 'react-i18next'

export type MapType = 'standard' | 'satellite' | 'street'

export function useRoutePlanner() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLeads, setSelectedLeads] = useState<string[]>([])
  const [currentRoute, setCurrentRoute] = useState<RoutePlan | null>(null)
  const [aiInsight, setAiInsight] = useState<string | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)
  const [hoveredLeadId, setHoveredLeadId] = useState<string | null>(null)
  const [mapType, setMapType] = useState<MapType>('standard')
  const [timeFilter, setTimeFilter] = useState<'all' | 'morning' | 'afternoon'>('all')
  const [sortBy, setSortBy] = useState<'default' | 'time' | 'name'>('default')
  const [targetDate, setTargetDate] = useState<Date>(new Date())
  // Nearby search state
  const [referenceLeadId, setReferenceLeadId] = useState<string | null>(null)
  const [nearbyLeads, setNearbyLeads] = useState<NearbyLead[]>([])
  const [showNearbyPanel, setShowNearbyPanel] = useState(false)
  const [isSearchingNearby, setIsSearchingNearby] = useState(false)
  const {i18n,t} = useTranslation();

  // Fetch appointments with +/- 1 day buffer to handle timezone shifts
  const { data: rawAppointments, isLoading } = useListAppointments({
    start_date: format(subDays(targetDate, 1), 'MM-dd-yyyy'),
    end_date: format(addDays(targetDate, 1), 'MM-dd-yyyy'),
  },i18n.language)

  // Normalize appointments to Lead format and strict filter by date
  const leads: Lead[] = useMemo(() => {
    if (!rawAppointments) return []
    
    // Check if rawAppointments is an array or object (sometimes listRawAppointments returns data.data)
    const appointmentsArray = Array.isArray(rawAppointments) ? rawAppointments : (rawAppointments as any).data || []
    const targetDateStr = format(targetDate, 'yyyy-MM-dd')

    return appointmentsArray
      .filter((app: any) => app && (app.id || app.meta?.id))
      .map((app: any) => {
        const meta = app.meta || app
        const contact = meta.contact || {}
        const appId = app.id || meta.id
      
        const latitude = contact.latitude ? parseFloat(contact.latitude) : 0;
        const longitude = contact.longitude ? parseFloat(contact.longitude) : 0;
        
        return {
          id: appId.toString(),
          name: contact.full_name || app.title || 'Unknown Contact',
          company: contact.company_name || contact.company || 'N/A',
          address: meta.person_address || contact.address || 'No location provided',
          city: meta.city || (typeof contact.city === 'object' ? contact.city?.name : contact.city) || '',
          state: meta.state || (typeof contact.state === 'object' ? contact.state?.name : contact.state) || '',
          lat: (latitude !== 0 && !isNaN(latitude)) ? latitude : null,
          lng: (longitude !== 0 && !isNaN(longitude)) ? longitude : null,
          timeAvailability: {
            start: app.start_time || '09:00',
            end: app.end_time || '10:00',
          },
          status: meta.status || app.status || 'scheduled',
          appointment_date: app.date ? format(new Date(app.date), 'yyyy-MM-dd') : format(targetDate, 'yyyy-MM-dd'),
          phone: contact.primary_number || '',
          email: contact.primary_email || '',
          meeting_location: meta.meeting_location || 'Standard',
          avatar: contact.profile_picture || contact.profile,
          contactId: contact.id,
          geoStatus: contact.geo_status,
          type: 'appointment' as const,
        } as Lead
    })
    // Strictly filter to match the selected local date
    .filter((lead: Lead) => lead.appointment_date === targetDateStr)

  }, [rawAppointments, targetDate, i18n.languages])

  // Get user location
  const { location: userLocation, error: locationError, isLoading: isLocationLoading, isWatchActive } = useGeolocation()

  // Fetch geocoded contacts when search query has 2+ characters
  const { data: geocodedContactsData } = useGeocodedContacts(
    searchQuery,
    {
      lat: userLocation?.lat || 0,
      lng: userLocation?.lng || 0,
      limit: 20,
      enabled: searchQuery.length >= 2,
    }
  )

  // ... (rest of the filteredLeads logic remains largely the same, but depends on newly fetched contacts)

  // Convert geocoded contacts to Lead format
  const contactLeads: Lead[] = useMemo(() => {
    if (!geocodedContactsData?.data) return []
    
    return geocodedContactsData.data.map((contact: GeocodedContact) => ({
      id: `contact-${contact.id}`,
      name: contact.full_name || `${contact.first_name} ${contact.last_name}`.trim() || 'Unknown',
      company: 'Contact',
      address: contact.address || contact.city || 'No address',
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
      distance: contact.distance,
    }))
  }, [geocodedContactsData])

  // Filter leads based on search query and time filter
  const filteredLeads = useMemo(() => {
    let filtered: Lead[] = []

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      
      // Filter appointments by search query
      const filteredAppointments = leads.filter(
        (lead) =>
          lead.name.toLowerCase().includes(query) ||
          lead.company.toLowerCase().includes(query) ||
          lead.address.toLowerCase().includes(query)
      )
      filtered = [...filteredAppointments]
      
      // When searching with 2+ characters, always add geocoded contacts from API
      if (searchQuery.length >= 2 && contactLeads.length > 0) {
        // Filter out contacts that are already in the appointments list (by contactId)
        const existingContactIds = new Set(filtered.map(l => l.contactId))
        const newContacts = contactLeads.filter(c => !existingContactIds.has(c.contactId))
        filtered = [...filtered, ...newContacts]
      }
    } else {
      // No search - show all leads (appointments)
      filtered = leads
    }

    if (timeFilter !== 'all') {
      filtered = filtered.filter((lead) => {
        // Only apply time filter to appointments, not contacts
        if (lead.type === 'contact') return true
        const [hours] = lead.timeAvailability.start.split(':').map(Number)
        if (timeFilter === 'morning') return hours < 12
        if (timeFilter === 'afternoon') return hours >= 12
        return true
      })
    }

    // Apply sorting
    if (sortBy === 'time') {
      filtered = [...filtered].sort((a, b) => a.timeAvailability.start.localeCompare(b.timeAvailability.start))
    } else if (sortBy === 'name') {
      filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortBy === 'default' && searchQuery.length >= 2) {
      // For search results, sort appointments first, then contacts by distance
      filtered = [...filtered].sort((a, b) => {
        if (a.type === 'appointment' && b.type === 'contact') return -1
        if (a.type === 'contact' && b.type === 'appointment') return 1
        if (a.type === 'contact' && b.type === 'contact') {
          return (a.distance || 0) - (b.distance || 0)
        }
        return 0
      })
    }

    return filtered
  }, [leads, contactLeads, searchQuery, timeFilter, sortBy])

  const toggleLeadSelection = (leadId: string) => {
    setSelectedLeads((prev) => {
      if (prev.includes(leadId)) {
        return prev.filter((id) => id !== leadId)
      } else {
        return [...prev, leadId]
      }
    })
  }

  const loadSavedRoute = async (id: string | number) => {
    setIsCalculating(true)
    try {
      const data = await getSavedRoute(id)
      if (!data || !data.stops) {
        throw new Error('Invalid route data')
      }

      // Map stops back to Lead objects
      const loadedLeads: Lead[] = data.stops.map((stop: any) => {
        const app = stop.appointment || {}
        const contact = stop.contact || {}

        const latitude = contact.latitude ? parseFloat(contact.latitude) : 0;
        const longitude = contact.longitude ? parseFloat(contact.longitude) : 0;

        return {
          id: stop.appointment_id?.toString() || `stop-${stop.id}`,
          name: contact.full_name || app.title || stop.meta?.name || 'Unknown',
          company: contact.company_name || 'N/A',
          address: contact.address || stop.meta?.address || 'N/A',
          lat: (latitude !== 0 && !isNaN(latitude)) ? latitude : null,
          lng: (longitude !== 0 && !isNaN(longitude)) ? longitude : null,
          timeAvailability: {
            start: app.start_time || '09:00',
            end: app.end_time || '10:00',
          },
          status: app.status || stop.meta?.status || 'saved',
        }
      })

      const orderedIds = data.stops
        .sort((a: any, b: any) => a.order_index - b.order_index)
        .map((s: any) => s.appointment_id?.toString() || `stop-${s.id}`)

      setSelectedLeads(orderedIds)
      setCurrentRoute({
        leads: loadedLeads,
        order: orderedIds,
      })
      setAiInsight('Loaded saved route.')
      toast.success(t('route_planner.route_loaded_successfully'), {duration: 3000})
    } catch (error) {
      console.error('Failed to load route:', error)
      toast.error(t('route_planner.failed_to_load_saved_route'), {duration: 3000})
    } finally {
      setIsCalculating(false)
    }
  }

  const clearSelection = () => {
    setSelectedLeads([])
    setCurrentRoute(null)
    setAiInsight(null)
  }

  return {
    state: {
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
      isLocationLoading,
      isWatchActive,
    },
    actions: {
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
      createSavedRoute, // Expose for direct usage if needed, but preferably wrapped
    },
  }
}

