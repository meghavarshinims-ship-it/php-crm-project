import { useEffect, useState, useCallback, useMemo } from 'react'
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary
} from '@vis.gl/react-google-maps'
import { Lead, RoutePlan, UserLocation } from '../types'
import { MapType } from '../hooks/use-route-planner'
import { MapTypeSelector } from './map-type-selector'
import { MapLegend } from './map-legend'
import { MapBoundsUpdater } from './map-bounds-updater'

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

// Convert our MapType to Google Maps MapTypeId
const mapTypeToGoogleMapTypeId = (mapType: MapType): string => {
  switch (mapType) {
    case 'satellite':
      return 'satellite' // or 'hybrid'
    case 'street':
      return 'roadmap'
    case 'standard':
    default:
      return 'roadmap' // Google doesn't have a direct "standard" different from roadmap, maybe terrain?
  }
}

function DirectionsRenderer({ route, userLocation }: { route: RoutePlan | null, userLocation: UserLocation | null }) {
  const map = useMap();
  const maps = useMapsLibrary('maps');
  const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer | null>(null);
  const [directionsService, setDirectionsService] = useState<google.maps.DirectionsService | null>(null);

  // Initialize services
  useEffect(() => {
    if (!maps || !map) return;
    setDirectionsRenderer(new maps.DirectionsRenderer({
      map,
      suppressMarkers: true, // We draw our own markers
      preserveViewport: true, // Let BoundsUpdater handle viewport
      polylineOptions: {
        strokeColor: '#3b82f6',
        strokeWeight: 4,
        strokeOpacity: 0.8
      }
    }));
    setDirectionsService(new maps.DirectionsService());
  }, [maps, map]);

  // Calculate and display route
  useEffect(() => {
    if (!directionsService || !directionsRenderer || !route || !route.order.length || !userLocation) {
      if (directionsRenderer) directionsRenderer.setDirections({ routes: [] });
      return;
    }

    // Just drawing a polyline connecting points is faster and free-er than Directions API for rendering known paths if we just have points.
    // However, the previous implementation drew straight lines? 
    // "calculateEuclideanDistance" suggests straight lines were used in logic.
    // Leaflet implementation used "getRoutePolyline" which just connected dots.
    // Google Maps Directions Service costs money per request.
    // If the backend already provided an optimized order, we might just want to draw a Polyline connecting them.
    // Let's stick to a simple Polyline for now to avoid Directions API costs unless requested.

  }, [directionsService, directionsRenderer, route, userLocation]);

  return null;
}


function SimplePolyline({ points }: { points: google.maps.LatLngLiteral[] }) {
  const map = useMap();
  const maps = useMapsLibrary('maps');
  const [polyline, setPolyline] = useState<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map || !maps) return;

    // Check availability of SymbolPath, but don't block rendering if missing
    // Cast to any to access SymbolPath if typescript definition is missing it on the library object
    const symbolPath = (maps as any).SymbolPath || (google.maps as any).SymbolPath;

    const icons = symbolPath ? [{
      icon: {
        path: symbolPath.FORWARD_CLOSED_ARROW,
        scale: 3,
        strokeColor: '#2563eb'
      },
      offset: '100%',
      repeat: '100px'
    }] : undefined;

    try {
      const newPolyline = new maps.Polyline({
        path: points,
        geodesic: true,
        strokeColor: '#3b82f6',
        strokeOpacity: 0.8,
        strokeWeight: 4,
        icons: icons,
        map: map
      });

      setPolyline(newPolyline);

      return () => {
        newPolyline.setMap(null);
      };
    } catch (e) {
      console.error('Error creating polyline:', e);
    }
  }, [map, maps, points]); // Added points to dependency to recreate if start changes (though setPath handles updates)

  useEffect(() => {
    if (!polyline) return;
    try {
      polyline.setPath(points);
    } catch (e) {
      console.error('Error updating polyline:', e);
    }
  }, [polyline, points]);

  return null;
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

  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!API_KEY) {
    return (
      <div className="flex items-center justify-center h-full bg-slate-50 text-red-500">
        Missing Google Maps API Key
      </div>
    )
  }

  const defaultCenter = { lat: 0, lng: 0 };
  const center = userLocation && !isNaN(userLocation.lat) ? { lat: userLocation.lat, lng: userLocation.lng } : defaultCenter;

  const validLeads = useMemo(() => {
    // Logic from original: Filter selected if any, else all. Then filter valid coords.
    const sourceList = (selectedLeads.length > 0)
      ? leads.filter(l => selectedLeads.includes(l.id))
      : leads;

    return sourceList.filter(l =>
      l.lat !== undefined && l.lng !== undefined &&
      !isNaN(Number(l.lat)) && !isNaN(Number(l.lng)) &&
      Number(l.lat) !== 0 && Number(l.lng) !== 0
    ).map(l => ({ ...l, lat: Number(l.lat), lng: Number(l.lng) }));

  }, [leads, selectedLeads]);

  const routePoints = useMemo(() => {
    if (!currentRoute || !currentRoute.order.length || !userLocation) return [];

    const points: google.maps.LatLngLiteral[] = [{ lat: userLocation.lat, lng: userLocation.lng }];

    currentRoute.order.forEach(id => {
      const lead = currentRoute.leads.find(l => l.id === id);
      if (lead && lead.lat !== undefined && lead.lng !== undefined) {
        const lat = Number(lead.lat);
        const lng = Number(lead.lng);
        if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
          points.push({ lat, lng });
        }
      }
    });

    return points;
  }, [currentRoute, userLocation]);

  return (
    <div className='relative h-full w-full'>
      <APIProvider apiKey={API_KEY}>
        <Map
          defaultCenter={defaultCenter}
          defaultZoom={11}
          mapId="DEMO_MAP_ID" // Required for AdvancedMarker
          style={{ width: '100%', height: '100%' }}
          mapTypeId={mapTypeToGoogleMapTypeId(mapType)}
          options={{
            streetViewControl: false,
            mapTypeControl: false, // We use our own selector
            fullscreenControl: false,
          }}
        >
          <MapBoundsUpdater
            route={currentRoute}
            userLocation={userLocation}
            leads={leads}
            selectedLeads={selectedLeads}
          />

          {/* Directions / Polyline */}
          {routePoints.length > 1 && <SimplePolyline points={routePoints} />}

          {/* Current Location Marker - Reverted to Standard Pin */}
          {userLocation && !isNaN(userLocation.lat) && (
            <AdvancedMarker position={{ lat: userLocation.lat, lng: userLocation.lng }} title="Current Location" zIndex={1000}>
              <Pin background={'#ed0202'} borderColor={'white'} glyphColor={'white'} />
            </AdvancedMarker>
          )}

          {/* Lead Markers */}
          {validLeads.map(lead => {
            const isSelected = selectedLeads.includes(lead.id);
            const routeOrder = currentRoute?.order.indexOf(lead.id);
            const indexInRoute = routeOrder !== undefined && routeOrder !== -1 ? routeOrder + 1 : null;

            // Color logic
            let bgColor = '#3b82f6'; // blue default
            let scale = 1;

            if (indexInRoute !== null) {
              bgColor = '#2563eb'; // darker blue for route
              scale = 1.1;
            } else if (isSelected) {
              bgColor = '#3b82f6';
              scale = 1.1;
            }

            // Custom SVG Marker Content - Further Decreased size
            const markerContent = (
              <div className="relative transform transition-transform hover:scale-110" style={{ transform: `scale(${scale})` }}>
                <svg width="22" height="27" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-md">
                  <path
                    d="M17 0C7.61116 0 0 7.61116 0 17C0 29.75 17 42 17 42C17 42 34 29.75 34 17C34 7.61116 26.3888 0 17 0Z"
                    fill={bgColor}
                    stroke="white"
                    strokeWidth="2"
                  />
                  <circle cx="17" cy="17" r="10" fill="white" fillOpacity="0.2" />
                  {indexInRoute !== null && (
                    <text x="17" y="22" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold" fontFamily="Arial">
                      {indexInRoute}
                    </text>
                  )}
                  {indexInRoute === null && (
                    <circle cx="17" cy="17" r="5" fill="white" />
                  )}
                </svg>
              </div>
            );

            return (
              <AdvancedMarker
                key={lead.id}
                position={{ lat: lead.lat, lng: lead.lng }}
                onClick={() => {
                  onMarkerClick(lead.id);
                  setSelectedMarkerId(lead.id);
                }}
                zIndex={isSelected ? 100 : 1}
              >
                {markerContent}
              </AdvancedMarker>
            )
          })}

          {/* Info Window for selected/clicked marker? 
                 The original had a Popup directly on the marker. 
                 AdvancedMarker doesn't support children as Popup in the same way.
                 We need to conditionally render InfoWindow.
             */}
          {selectedMarkerId && (
            (() => {
              const lead = validLeads.find(l => l.id === selectedMarkerId);
              if (!lead) return null;
              return (
                <InfoWindow
                  position={{ lat: lead.lat, lng: lead.lng }}
                  onCloseClick={() => setSelectedMarkerId(null)}
                >
                  <div className='space-y-1 text-black'>
                    <div className='font-semibold'>{lead.name}</div>
                    <div className='text-sm text-gray-600'>{lead.company}</div>
                    <div className='text-sm text-gray-600'>
                      {lead.timeAvailability?.start} - {lead.timeAvailability?.end}
                    </div>
                  </div>
                </InfoWindow>
              )
            })()
          )}

        </Map>
      </APIProvider>

      {/* Map Type Selector - We can keep the existing one or map it to Google's types */}
      <MapTypeSelector mapType={mapType} onMapTypeChange={onMapTypeChange} />

      {/* Map Legend */}
      <MapLegend />
    </div>
  )
}

