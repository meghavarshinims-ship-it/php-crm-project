import { useEffect } from 'react'
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps'
import { Lead, RoutePlan, UserLocation } from '../types'

interface MapBoundsUpdaterProps {
    route: RoutePlan | null
    userLocation: UserLocation | null
    leads: Lead[]
    selectedLeads: string[]
}

export function MapBoundsUpdater({
    route,
    userLocation,
    leads,
    selectedLeads,
}: MapBoundsUpdaterProps) {
    const map = useMap()
    const coreLib = useMapsLibrary('core')

    useEffect(() => {
        if (!map || !coreLib || !userLocation?.lat || !userLocation?.lng) return

        // Use lib.LatLngBounds instead of global google.maps.LatLngBounds
        const bounds = new coreLib.LatLngBounds()

        // Always include user location
        bounds.extend({ lat: userLocation.lat, lng: userLocation.lng })

        let hasPoints = false

        // Determine which leads to include
        if (route?.leads?.length) {
            route.leads.forEach(lead => {
                const lat = Number(lead.lat)
                const lng = Number(lead.lng)
                if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
                    bounds.extend({ lat, lng })
                    hasPoints = true
                }
            })
        } else if (selectedLeads.length > 0) {
            leads
                .filter(lead => selectedLeads.includes(lead.id))
                .forEach(lead => {
                    const lat = Number(lead.lat)
                    const lng = Number(lead.lng)
                    if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
                        bounds.extend({ lat, lng })
                        hasPoints = true
                    }
                })
        } else if (leads.length > 0) {
            // Optional: show all leads if none selected? 
            // For now, let's keep behaviour similar to previous: fit to user + provided leads
            leads.forEach(lead => {
                const lat = Number(lead.lat)
                const lng = Number(lead.lng)
                if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
                    bounds.extend({ lat, lng })
                    hasPoints = true
                }
            })
        }

        if (hasPoints) {
            map.fitBounds(bounds)
        } else {
            map.setCenter({ lat: userLocation.lat, lng: userLocation.lng })
            map.setZoom(12) // Default zoom if only user location
        }

    }, [map, coreLib, route, userLocation, leads, selectedLeads])

    return null
}
