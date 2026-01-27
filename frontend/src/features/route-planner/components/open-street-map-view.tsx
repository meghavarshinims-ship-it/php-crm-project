import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Lead, RoutePlan, UserLocation } from '../types'
import { MapLegend } from './map-legend'
import { useTranslation } from 'react-i18next'

// Fix for default marker icons in Leaflet
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface OpenStreetMapViewProps {
    leads: Lead[]
    selectedLeads: string[]
    currentRoute: RoutePlan | null
    userLocation: UserLocation | null
    onMarkerClick: (leadId: string) => void
    hoveredLeadId: string | null
}

// Function to create custom SVG icons for markers
const createCustomIcon = (bgColor: string, indexInRoute: number | null, scale: number) => {
    const size = 34 * scale;
    const height = 42 * scale;

    const svg = `
        <svg width="${size}" height="${height}" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
                d="M17 0C7.61116 0 0 7.61116 0 17C0 29.75 17 42 17 42C17 42 34 29.75 34 17C34 7.61116 26.3888 0 17 0Z"
                fill="${bgColor}"
                stroke="white"
                strokeWidth="2"
            />
            <circle cx="17" cy="17" r="10" fill="white" fillOpacity="0.2" />
            ${indexInRoute !== null ? `
                <text x="17" y="24" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold" fontFamily="Arial">
                    ${indexInRoute}
                </text>
            ` : `
                <circle cx="17" cy="17" r="5" fill="white" />
            `}
        </svg>
    `;

    return L.divIcon({
        html: svg,
        className: 'custom-marker-icon',
        iconSize: [size, height],
        iconAnchor: [size / 2, height],
        popupAnchor: [0, -height]
    });
};

function MapBoundsUpdater({ leads, userLocation }: { leads: Lead[], userLocation: UserLocation | null }) {
    const map = useMap();

    useEffect(() => {
        const points: L.LatLngExpression[] = [];
        if (userLocation) {
            points.push([userLocation.lat, userLocation.lng]);
        }
        leads.forEach(l => {
            if (l.lat && l.lng) {
                points.push([Number(l.lat), Number(l.lng)]);
            }
        });

        if (points.length > 0) {
            const bounds = L.latLngBounds(points);
            map.fitBounds(bounds, { padding: [50, 50] });
        }
    }, [leads, userLocation, map]);

    return null;
}

export function OpenStreetMapView({
    leads,
    selectedLeads,
    currentRoute,
    userLocation,
    onMarkerClick,
}: OpenStreetMapViewProps) {
    const { t } = useTranslation()

    // Combine all leads (local appointments + leads from current route)
    const allLeads = useMemo(() => {
        const leadsMap = new Map<string, Lead>();
        // Add current date leads
        leads.forEach(l => leadsMap.set(l.id, l));
        // Add leads from current route (priority)
        if (currentRoute) {
            currentRoute.leads.forEach(l => leadsMap.set(l.id, l));
        }
        return Array.from(leadsMap.values());
    }, [leads, currentRoute]);

    // Filter valid leads for markers and bounds
    const validLeads = useMemo(() => allLeads.filter(l =>
        l.lat && l.lng && !isNaN(Number(l.lat)) && !isNaN(Number(l.lng)) && Number(l.lat) !== 0 && Number(l.lng) !== 0
    ), [allLeads]);

    const routePositions = useMemo<[number, number][]>(() => {
        if (!currentRoute || !currentRoute.order.length || !userLocation) return [];

        const positions: [number, number][] = [
            [userLocation.lat, userLocation.lng]
        ];

        currentRoute.order.forEach(id => {
            // Priority: Search in currentRoute.leads first
            const l = currentRoute.leads.find(lead => lead.id === id) || leads.find(lead => lead.id === id);
            if (l?.lat != null && l?.lng != null) {
                positions.push([Number(l.lat), Number(l.lng)]);
            }
        });

        return positions;
    }, [currentRoute, userLocation, leads]);

    const center: [number, number] = userLocation ? [userLocation.lat, userLocation.lng] : [0, 0];

    return (
        <div className="relative h-full w-full">
            <MapContainer
                center={center}
                zoom={11}
                style={{ width: '100%', height: '100%' }}
                scrollWheelZoom={true}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapBoundsUpdater leads={validLeads} userLocation={userLocation} />

                {/* Route Line */}
                {routePositions.length > 1 && (
                    <Polyline
                        positions={routePositions}
                        pathOptions={{
                            color: '#2563eb',
                            weight: 4,
                            opacity: 0.8,
                            lineJoin: 'round'
                        }}
                    />
                )}

                {/* User Location */}
                {userLocation && (
                    <Marker
                        position={[userLocation.lat, userLocation.lng]}
                        icon={L.icon({
                            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
                            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
                            iconSize: [25, 41],
                            iconAnchor: [12, 41],
                            popupAnchor: [1, -34],
                            shadowSize: [41, 41]
                        })}
                    >
                        <Popup>{t('route_planner.current_location')}</Popup>
                    </Marker>
                )}

                {/* Leads */}
                {validLeads.map((lead) => {
                    const isSelected = selectedLeads.includes(lead.id);
                    const routeOrder = currentRoute?.order.indexOf(lead.id);
                    const indexInRoute = routeOrder !== undefined && routeOrder !== -1 ? routeOrder + 1 : null;

                    const color = indexInRoute !== null ? '#2563eb' : (isSelected ? '#3b82f6' : '#3b82f6');
                    const scale = indexInRoute !== null || isSelected ? 0.8 : 0.6; // Scale down slightly as Leaflet divIcons can feel big

                    return (
                        <Marker
                            key={lead.id}
                            position={[Number(lead.lat), Number(lead.lng)]}
                            icon={createCustomIcon(color, indexInRoute, scale)}
                            eventHandlers={{
                                click: () => onMarkerClick(lead.id)
                            }}
                        >
                            <Popup>
                                <div className="p-1 min-w-[150px]">
                                    <div className="font-semibold text-sm">{lead.name}</div>
                                    <div className="text-xs text-gray-500">{lead.company}</div>
                                    <div className='text-xs text-gray-400 mt-1'>
                                        {lead.timeAvailability?.start} - {lead.timeAvailability?.end}
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    )
                })}
            </MapContainer>

            <MapLegend />
        </div>
    )
}
