import { useEffect, useState } from 'react'
import Map, { NavigationControl, Marker, Popup, Source, Layer } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Lead, RoutePlan, UserLocation } from '../types'
import { MapLegend } from './map-legend'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'

interface OpenFreeMapViewProps {
    leads: Lead[]
    selectedLeads: string[]
    currentRoute: RoutePlan | null
    userLocation: UserLocation | null
    onMarkerClick: (leadId: string) => void
    hoveredLeadId: string | null
}

export function OpenFreeMapView({
    leads,
    selectedLeads,
    currentRoute,
    userLocation,
    onMarkerClick,
    hoveredLeadId
}: OpenFreeMapViewProps) {
    const { t } = useTranslation()
    const [popupInfo, setPopupInfo] = useState<Lead | null>(null)

    // Filter valid leads
    const validLeads = leads.filter(l =>
        l.lat && l.lng && !isNaN(Number(l.lat)) && !isNaN(Number(l.lng)) && Number(l.lat) !== 0 && Number(l.lng) !== 0
    )

    const defaultCenter = {
        longitude: userLocation?.lng || 0,
        latitude: userLocation?.lat || 0,
        zoom: 11
    }

    // Draw route line
    const routeGeoJSON = {
        type: 'Feature',
        geometry: {
            type: 'LineString',
            coordinates: [
                ...(userLocation ? [[userLocation.lng, userLocation.lat]] : []),
                ...(currentRoute?.order.map(id => {
                    const l = leads.find(lead => lead.id === id)
                    return l ? [Number(l.lng), Number(l.lat)] : null
                }).filter(Boolean) as number[][]) || []
            ]
        }
    }

    return (
        <div className="relative h-full w-full">
            <Map
                initialViewState={defaultCenter}
                style={{ width: '100%', height: '100%' }}
                mapStyle="https://tiles.openfreemap.org/styles/bright"
            >
                <NavigationControl position="top-right" />

                {/* Route Line */}
                {routeGeoJSON.geometry.coordinates.length > 1 && (
                    <Source id="route" type="geojson" data={routeGeoJSON as any}>
                        <Layer
                            id="route-line"
                            type="line"
                            layout={{
                                'line-join': 'round',
                                'line-cap': 'round'
                            }}
                            paint={{
                                'line-color': '#2563eb',
                                'line-width': 4,
                                'line-opacity': 0.8
                            }}
                        />
                    </Source>
                )}

                {/* User Location */}
                {userLocation && (
                    <Marker longitude={userLocation.lng} latitude={userLocation.lat} color="#ed0202" />
                )}

                {/* Leads */}
                {validLeads.map((lead) => {
                    const isSelected = selectedLeads.includes(lead.id);
                    const routeOrder = currentRoute?.order.indexOf(lead.id);
                    const indexInRoute = routeOrder !== undefined && routeOrder !== -1 ? routeOrder + 1 : null;

                    const color = indexInRoute !== null ? '#2563eb' : (isSelected ? '#3b82f6' : '#3b82f6');
                    const scale = indexInRoute !== null || isSelected ? 1.2 : 1;

                    return (
                        <Marker
                            key={lead.id}
                            longitude={Number(lead.lng)}
                            latitude={Number(lead.lat)}
                            onClick={(e) => {
                                e.originalEvent.stopPropagation()
                                onMarkerClick(lead.id)
                                setPopupInfo(lead)
                            }}
                            style={{ cursor: 'pointer' }}
                        >
                            <div
                                className="relative transform transition-transform hover:scale-110"
                                style={{ transform: `scale(${scale})` }}
                            >
                                {/* Using the same SVG style as Google Maps View for consistency */}
                                <svg width="24" height="30" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-md">
                                    <path
                                        d="M17 0C7.61116 0 0 7.61116 0 17C0 29.75 17 42 17 42C17 42 34 29.75 34 17C34 7.61116 26.3888 0 17 0Z"
                                        fill={color}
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
                        </Marker>
                    )
                })}

                {popupInfo && (
                    <Popup
                        longitude={Number(popupInfo.lng)}
                        latitude={Number(popupInfo.lat)}
                        anchor="bottom"
                        onClose={() => setPopupInfo(null)}
                        closeOnClick={false}
                    >
                        <div className="p-2 min-w-[150px]">
                            <div className="font-semibold text-sm">{popupInfo.name}</div>
                            <div className="text-xs text-gray-500">{popupInfo.company}</div>
                            <div className='text-xs text-gray-400 mt-1'>
                                {popupInfo.timeAvailability?.start} - {popupInfo.timeAvailability?.end}
                            </div>
                        </div>
                    </Popup>
                )}
            </Map>

            <div className="absolute top-2 right-12 z-10 bg-white/90 backdrop-blur px-2 py-1 rounded-md shadow text-xs font-semibold text-slate-700">
                OpenFreeMap
            </div>

            <MapLegend />
        </div>
    )
}
