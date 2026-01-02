import { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Lead, RoutePlan, UserLocation } from '../types'
import { MapType } from '../hooks/use-route-planner'
import { MapTypeSelector } from './map-type-selector'
import { MapLegend } from './map-legend'

// Fix for default marker icons in React-Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

interface MapViewProps {
  leads: Lead[]
  selectedLeads: string[]
  currentRoute: RoutePlan | null
  userLocation: UserLocation | null
  onMarkerClick: (leadId: string) => void
  hoveredLeadId: string | null
  mapType: MapType
  onMapTypeChange: (type: MapType) => void
}

// Tile layer URLs for different map types
const TILE_LAYERS = {
  standard: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  street: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
}

// Component to handle map bounds updates
function MapBoundsUpdater({
  route,
  userLocation,
  leads,
  selectedLeads,
}: {
  route: RoutePlan | null
  userLocation: UserLocation | null
  leads: Lead[]
  selectedLeads: string[]
}) {
  const map = useMap()

  useEffect(() => {
    // Validate userLocation
    if (!userLocation || typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number' ||
      isNaN(userLocation.lat) || isNaN(userLocation.lng)) {
      return
    }

    // Determine which leads to show based on selection
    let leadsToShow = leads
    if (selectedLeads.length > 0) {
      // If leads are selected, only show selected leads
      leadsToShow = leads.filter((lead) => selectedLeads.includes(lead.id))
    }

    if (route && route.leads && route.leads.length > 0) {
      // Filter valid coordinates
      const validCoords = route.leads
        .map((lead) => ({ ...lead, lat: Number(lead.lat), lng: Number(lead.lng) }))
        .filter((lead) => !isNaN(lead.lat) && !isNaN(lead.lng))
        .map((lead) => [lead.lat, lead.lng] as [number, number])

      if (validCoords.length > 0) {
        const bounds = L.latLngBounds([
          [userLocation.lat, userLocation.lng],
          ...validCoords,
        ])
        map.fitBounds(bounds, { padding: [50, 50] })
      }
    } else if (leadsToShow && leadsToShow.length > 0) {
      // Fit to show selected leads (or all if none selected) - filter valid coordinates
      const validCoords = leadsToShow
        .map((lead) => ({ ...lead, lat: Number(lead.lat), lng: Number(lead.lng) }))
        .filter((lead) => !isNaN(lead.lat) && !isNaN(lead.lng))
        .map((lead) => [lead.lat, lead.lng] as [number, number])

      if (validCoords.length > 0) {
        const bounds = L.latLngBounds([
          [userLocation.lat, userLocation.lng],
          ...validCoords,
        ])
        map.fitBounds(bounds, { padding: [50, 50] })
      }
    }
  }, [route, map, userLocation, leads, selectedLeads])

  return null
}

// Animated Polyline Component
function AnimatedPolyline({
  positions,
  pathOptions,
}: {
  positions: [number, number][]
  pathOptions: any
}) {
  const [animatedPositions, setAnimatedPositions] = useState<[number, number][]>([])
  const animationRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    // Validate positions array
    if (!positions || positions.length === 0) {
      setAnimatedPositions([])
      return
    }

    // Filter out invalid positions
    const validPositions = positions.filter(
      (pos) => pos && Array.isArray(pos) && pos.length === 2 &&
        typeof pos[0] === 'number' && typeof pos[1] === 'number' &&
        !isNaN(pos[0]) && !isNaN(pos[1])
    )

    if (validPositions.length === 0) {
      setAnimatedPositions([])
      return
    }

    // Reset animation when positions change
    setAnimatedPositions([validPositions[0]])

    let currentIndex = 1
    const animate = () => {
      if (currentIndex < validPositions.length) {
        const nextPos = validPositions[currentIndex]
        if (nextPos && Array.isArray(nextPos) && nextPos.length === 2) {
          setAnimatedPositions((prev) => [...prev, nextPos])
          currentIndex++
          animationRef.current = requestAnimationFrame(animate)
        } else {
          // Stop animation if invalid position found
          if (animationRef.current) {
            cancelAnimationFrame(animationRef.current)
          }
        }
      }
    }

    // Start animation after a short delay
    const timeout = setTimeout(() => {
      animationRef.current = requestAnimationFrame(animate)
    }, 300)

    return () => {
      clearTimeout(timeout)
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [positions])

  if (animatedPositions.length < 2) return null

  return <Polyline positions={animatedPositions} pathOptions={pathOptions} />
}

// Animated Arrow Marker Component
function AnimatedRouteArrow({
  positions,
}: {
  positions: [number, number][]
}) {
  const map = useMap()
  const [currentIndex, setCurrentIndex] = useState(0)
  const markerRef = useRef<L.Marker | null>(null)

  useEffect(() => {
    // Validate positions array
    if (!positions || positions.length === 0) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current)
        markerRef.current = null
      }
      return
    }

    // Filter out invalid positions
    const validPositions = positions.filter(
      (pos) => pos && Array.isArray(pos) && pos.length === 2 &&
        typeof pos[0] === 'number' && typeof pos[1] === 'number' &&
        !isNaN(pos[0]) && !isNaN(pos[1])
    )

    if (validPositions.length === 0 || currentIndex >= validPositions.length) {
      // Clean up marker when done
      if (markerRef.current) {
        map.removeLayer(markerRef.current)
        markerRef.current = null
      }
      return
    }

    const currentPos = validPositions[currentIndex]
    if (!currentPos || !Array.isArray(currentPos) || currentPos.length !== 2) {
      return
    }

    const [lat, lng] = currentPos

    // Validate lat/lng
    if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) {
      return
    }

    // Create arrow icon
    const arrowIcon = L.divIcon({
      className: 'animated-route-arrow',
      html: `
        <div style="
          width: 0;
          height: 0;
          border-left: 8px solid transparent;
          border-right: 8px solid transparent;
          border-bottom: 16px solid #3b82f6;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
        "></div>
      `,
      iconSize: [16, 16],
      iconAnchor: [8, 16],
    })

    // Remove old marker
    if (markerRef.current) {
      map.removeLayer(markerRef.current)
    }

    // Add new marker
    const marker = L.marker([lat, lng], { icon: arrowIcon }).addTo(map)
    markerRef.current = marker

    // Animate to next position
    const interval = setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev < validPositions.length - 1) {
          return prev + 1
        }
        return prev
      })
    }, 800)

    return () => {
      clearInterval(interval)
      if (markerRef.current) {
        map.removeLayer(markerRef.current)
        markerRef.current = null
      }
    }
  }, [currentIndex, positions, map])

  return null
}

export function MapView({
  leads,
  selectedLeads,
  currentRoute,
  userLocation,
  onMarkerClick,
  hoveredLeadId: _hoveredLeadId,
  mapType,
  onMapTypeChange,
}: MapViewProps) {
  const [shouldAnimate, setShouldAnimate] = useState(false)
  const [isClient, setIsClient] = useState(false)

  // Avoid rendering MapContainer during SSR / before window exists
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsClient(true)
    }
  }, [])

  // Trigger animation when route changes
  useEffect(() => {
    if (currentRoute && currentRoute.order.length > 0) {
      setShouldAnimate(true)
      // Reset animation after 5 seconds
      const timeout = setTimeout(() => {
        setShouldAnimate(false)
      }, 5000)
      return () => clearTimeout(timeout)
    }
  }, [currentRoute])
  // Create custom icons - Red Pin for user (matching legend)
  const createUserIcon = () => {
    return L.divIcon({
      className: 'user-location-marker',
      html: `
        <svg width="32" height="32" viewBox="0 0 20 26" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
          <path d="M10 0C6.686 0 4 2.686 4 6C4 11 10 22 10 22C10 22 16 11 16 6C16 2.686 13.314 0 10 0Z" fill="#ed0202" stroke="white" stroke-width="1.5"/>
          <circle cx="10" cy="6" r="2.5" fill="white"/>
        </svg>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 32], // Anchor at bottom center
    })
  }

  const createSelectedIcon = () => {
    return L.divIcon({
      className: 'custom-selected-marker',
      html: `
        <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 0C8.477 0 4 4.477 4 10C4 17 14 32 14 32C14 32 24 17 24 10C24 4.477 19.523 0 14 0Z" fill="#3b82f6" stroke="white" stroke-width="2"/>
          <circle cx="14" cy="10" r="3.5" fill="white"/>
        </svg>
      `,
      iconSize: [28, 36],
      iconAnchor: [14, 36],
    })
  }

  const createRouteIcon = (position: number) => {
    return L.divIcon({
      className: 'custom-route-marker',
      html: `
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 0C11.373 0 6 5.373 6 12C6 19 18 40 18 40C18 40 30 19 30 12C30 5.373 24.627 0 18 0Z" fill="#2563eb" stroke="white" stroke-width="2.5"/>
          <text x="18" y="16" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="white" text-anchor="middle" dominant-baseline="middle">${position}</text>
        </svg>
      `,
      iconSize: [36, 44],
      iconAnchor: [18, 44],
    })
  }

  const createDefaultIcon = () => {
    return L.divIcon({
      className: 'custom-default-marker',
      html: `
        <svg width="24" height="32" viewBox="0 0 24 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 0C7.582 0 4 3.582 4 8C4 15 12 28 12 28C12 28 20 15 20 8C20 3.582 16.418 0 12 0Z" fill="#3b82f6" stroke="white" stroke-width="1.5"/>
          <circle cx="12" cy="8" r="2.5" fill="white"/>
        </svg>
      `,
      iconSize: [24, 32],
      iconAnchor: [12, 32],
    })
  }

  // Get route order for leads
  const getRoutePosition = (leadId: string): number | undefined => {
    if (!currentRoute) return undefined
    const index = currentRoute.order.indexOf(leadId)
    return index >= 0 ? index + 1 : undefined
  }

  // Check if lead is in route
  const isInRoute = (leadId: string): boolean => {
    return currentRoute ? currentRoute.order.includes(leadId) : false
  }

  // Get polyline coordinates for route
  const getRoutePolyline = (): [number, number][] => {
    if (!currentRoute || !currentRoute.order || currentRoute.order.length === 0) return []

    // Validate userLocation
    if (!userLocation || typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number') {
      return []
    }

    const polyline: [number, number][] = [[userLocation.lat, userLocation.lng]]

    for (const id of currentRoute.order) {
      const lead = currentRoute.leads.find((l) => l.id === id)
      if (lead) {
        const lat = Number(lead.lat)
        const lng = Number(lead.lng)
        if (!isNaN(lat) && !isNaN(lng)) {
          polyline.push([lat, lng])
        }
      }
    }

    return polyline
  }

  const hasValidLocation =
    userLocation &&
    typeof userLocation.lat === 'number' &&
    typeof userLocation.lng === 'number' &&
    !isNaN(userLocation.lat) &&
    !isNaN(userLocation.lng)

  if (!isClient || !hasValidLocation) {
    return (
      <div className='relative h-full w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900'>
        <div className='flex flex-col items-center gap-3'>
          <div className='h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin' />
          <p className='text-sm font-medium text-slate-500 dark:text-slate-400 animate-pulse'>
            Detecting your location...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className='relative h-full w-full'>
      <MapContainer
        center={[userLocation.lat, userLocation.lng]}
        zoom={11}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        className='z-0'
      >
        <TileLayer
          key={mapType}
          attribution=''
          url={TILE_LAYERS[mapType]}
        />

        {/* Map Bounds Updater */}
        <MapBoundsUpdater route={currentRoute} userLocation={userLocation} leads={leads} selectedLeads={selectedLeads} />

        {/* User Location Marker */}
        <Marker
          position={[userLocation.lat, userLocation.lng]}
          icon={createUserIcon()}
        >
          <Popup>Current Location</Popup>
        </Marker>

        {/* Route Polyline - Animated or Static */}
        {currentRoute && currentRoute.order.length > 0 && (
          <>
            {shouldAnimate ? (
              <AnimatedPolyline
                positions={getRoutePolyline()}
                pathOptions={{
                  color: '#3b82f6',
                  weight: 4,
                  opacity: 0.8,
                  dashArray: '10, 10',
                }}
              />
            ) : (
              <Polyline
                positions={getRoutePolyline()}
                pathOptions={{
                  color: '#3b82f6',
                  weight: 4,
                  opacity: 0.8,
                  dashArray: '10, 10',
                }}
              />
            )}
            {/* Animated Arrow - Only show during animation */}
            {shouldAnimate && <AnimatedRouteArrow positions={getRoutePolyline()} />}
          </>
        )}

        {/* Lead Markers - Show only selected leads if any are selected, otherwise show all */}
        {(selectedLeads.length > 0
          ? leads.filter((lead) => selectedLeads.includes(lead.id))
          : leads
        )
          .map((lead) => ({ ...lead, lat: Number(lead.lat), lng: Number(lead.lng) }))
          .filter(lead => !isNaN(lead.lat) && !isNaN(lead.lng) && lead.lat !== 0 && lead.lng !== 0)
          .map((lead) => {
            const isSelected = selectedLeads.includes(lead.id)
            const routePosition = getRoutePosition(lead.id)
            const inRoute = isInRoute(lead.id)

            // Determine icon based on state
            let icon
            if (routePosition !== undefined) {
              icon = createRouteIcon(routePosition)
            } else if (isSelected) {
              icon = createSelectedIcon()
            } else {
              icon = createDefaultIcon()
            }

            // Determine opacity
            const opacity = inRoute ? 1 : currentRoute ? 0.4 : 1

            return (
              <Marker
                key={lead.id}
                position={[lead.lat, lead.lng]}
                icon={icon}
                eventHandlers={{
                  click: () => onMarkerClick(lead.id),
                }}
                opacity={opacity}
              >
                <Popup>
                  <div className='space-y-1'>
                    <div className='font-semibold'>{lead.name}</div>
                    <div className='text-sm text-muted-foreground'>{lead.company}</div>
                    <div className='text-sm text-muted-foreground'>
                      {lead.timeAvailability.start} - {lead.timeAvailability.end}
                    </div>
                  </div>
                </Popup>
              </Marker>
            )
          })}
      </MapContainer>

      {/* Map Type Selector */}
      <MapTypeSelector mapType={mapType} onMapTypeChange={onMapTypeChange} />

      {/* Map Legend */}
      <MapLegend />
    </div>
  )
}

