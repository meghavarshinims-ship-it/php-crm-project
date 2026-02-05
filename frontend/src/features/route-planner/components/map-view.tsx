import { useEffect, useState, useMemo } from 'react'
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
import { useTranslation } from 'react-i18next'
import { OpenStreetMapView } from './open-street-map-view'
import axios from 'axios'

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

// function DirectionsRenderer({ route, userLocation }: { route: RoutePlan | null, userLocation: UserLocation | null }) {
//   const map = useMap();
//   const maps = useMapsLibrary('maps');
//   const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer | null>(null);
//   const [directionsService, setDirectionsService] = useState<google.maps.DirectionsService | null>(null);

//   // Initialize services
//   useEffect(() => {
//     if (!maps || !map) return;
//     setDirectionsRenderer(new maps.DirectionsRenderer({
//       map,
//       suppressMarkers: true, // We draw our own markers
//       preserveViewport: true, // Let BoundsUpdater handle viewport
//       polylineOptions: {
//         strokeColor: '#3b82f6',
//         strokeWeight: 4,
//         strokeOpacity: 0.8
//       }
//     }));
//     setDirectionsService(new maps.DirectionsService());
//   }, [maps, map]);

//   // Calculate and display route
//   useEffect(() => {
//     if (!directionsService || !directionsRenderer || !route || !route.order.length || !userLocation) {
//       if (directionsRenderer) directionsRenderer.setDirections({ routes: [] });
//       return;
//     }

//     // Just drawing a polyline connecting points is faster and free-er than Directions API for rendering known paths if we just have points.
//     // However, the previous implementation drew straight lines? 
//     // "calculateEuclideanDistance" suggests straight lines were used in logic.
//     // Leaflet implementation used "getRoutePolyline" which just connected dots.
//     // Google Maps Directions Service costs money per request.
//     // If the backend already provided an optimized order, we might just want to draw a Polyline connecting them.
//     // Let's stick to a simple Polyline for now to avoid Directions API costs unless requested.

//   }, [directionsService, directionsRenderer, route, userLocation]);

//   return null;
// }

type LatLngLiteral = { lat: number; lng: number };

function SimplePolyline({ points }: { points: LatLngLiteral[] }) {
  const map = useMap();
  const maps = useMapsLibrary('maps');

  const [polyline, setPolyline] =
    useState<InstanceType<NonNullable<typeof maps>['Polyline']> | null>(null);

  // Create once
  useEffect(() => {
    if (!map || !maps) return;

    const line = new maps.Polyline({
      path: [],
      geodesic: false,
      strokeColor: '#2563eb',
      strokeOpacity: 1.0,
      strokeWeight: 6,
      map: null,
      zIndex: 9999,
    });

    setPolyline(line);

    return () => {
      line.setMap(null);
    };
  }, [map, maps]);

  // Update path only
  useEffect(() => {
    if (!polyline) return;

    if (points.length > 1) {
      polyline.setPath(points);
      polyline.setMap(map);
    } else {
      polyline.setMap(null);
    }
  }, [polyline, points, map]);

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
  const { t } = useTranslation();
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  // State to hold map config and connection status
  const [mapConfig, setMapConfig] = useState<{ provider: 'google' | 'openstreetmap', key: string | null } | null>(null);

  useEffect(() => {
    // Fetch map configuration on load
    const fetchConfig = async () => {
      try {
        const { data } = await axios.get('/integrations/maps/config');
        setMapConfig(data);
      } catch (error) {
        console.error("Failed to fetch map config", error);
        // Default to OpenStreetMap on error
        setMapConfig({ provider: 'openstreetmap', key: null });
      }
    }
    fetchConfig();
  }, []);

  // Combine all leads (local appointments + leads from current route)
  const allLeads = useMemo<Lead[]>(() => {
    const leadsMap = new window.Map<string, Lead>();
    // Add current date leads
    leads.forEach(l => leadsMap.set(l.id, l));
    // Add leads from current route (priority)
    if (currentRoute) {
      currentRoute.leads.forEach(l => leadsMap.set(l.id, l));
    }
    return Array.from(leadsMap.values());
  }, [leads, currentRoute]);

  const validLeads = useMemo(() => {
    const sourceList = (selectedLeads.length > 0)
      ? allLeads.filter(l => selectedLeads.includes(l.id))
      : allLeads;

    return sourceList.filter(l =>
      l.lat !== null && l.lat !== undefined &&
      l.lng !== null && l.lng !== undefined &&
      !isNaN(Number(l.lat)) && !isNaN(Number(l.lng)) &&
      Number(l.lat) !== 0 && Number(l.lng) !== 0
    ).map(l => ({ ...l, lat: Number(l.lat), lng: Number(l.lng) }));

  }, [allLeads, selectedLeads]);

  const routePoints = useMemo<LatLngLiteral[]>(() => {
    if (!currentRoute || !currentRoute.order.length || !userLocation) return [];

    const points: LatLngLiteral[] = [
      { lat: userLocation.lat, lng: userLocation.lng }
    ];

    currentRoute.order.forEach(id => {
      const lead = currentRoute.leads.find(l => l.id === id);
      if (lead?.lat != null && lead?.lng != null) {
        const lat = Number(lead.lat);
        const lng = Number(lead.lng);

        if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
          points.push({ lat, lng });
        }
      }
    });

    return points;
  }, [currentRoute, userLocation]);

  if (!mapConfig) {
    return <div className="flex items-center justify-center h-full bg-slate-50">Loading map...</div>;
  }

  // Automatic fallback to openstreetmap if provider is google but key is missing
  if (mapConfig.provider === 'openstreetmap' || (mapConfig.provider === 'google' && !mapConfig.key)) {
    return <OpenStreetMapView
      leads={leads}
      selectedLeads={selectedLeads}
      currentRoute={currentRoute}
      userLocation={userLocation}
      onMarkerClick={onMarkerClick}
      hoveredLeadId={_hoveredLeadId}
    />
  }

  const API_KEY = mapConfig.key;

  if (!API_KEY) {
    // Should not happen if provider is google, but safety check
    return (
      <div className="flex items-center justify-center h-full bg-slate-50 text-red-500">
        {t("route_planner.missing_google_maps_api_key")}
      </div>
    )
  }

  const defaultCenter = { lat: 0, lng: 0 };
  // const center = userLocation && !isNaN(userLocation.lat) ? { lat: userLocation.lat, lng: userLocation.lng } : defaultCenter;




  return (
    <div className='relative h-full w-full'>
      <APIProvider apiKey={API_KEY}>
        <Map
          defaultCenter={defaultCenter}
          defaultZoom={11}
          mapId="DEMO_MAP_ID"
          style={{ width: '100%', height: '100%' }}
          mapTypeId={mapTypeToGoogleMapTypeId(mapType)}
          options={{
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
          }}
        >
          <MapBoundsUpdater
            route={currentRoute}
            userLocation={userLocation}
            leads={leads}
            selectedLeads={selectedLeads}
          />

          {/* Render unconditionally so it initializes early */}
          <SimplePolyline points={routePoints} />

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

