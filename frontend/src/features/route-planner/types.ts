export interface Lead {
  id: string
  name: string
  company: string
  address: string
  lat: number
  lng: number
  timeAvailability: {
    start: string // HH:mm format
    end: string
  }
  status: 'scheduled' | 'pending' | 'completed'
  avatar?: string
}

export interface UserLocation {
  lat: number
  lng: number
}

export interface RoutePlan {
  leads: Lead[]
  order: string[] // Array of lead IDs in route order
  totalDistance?: number
  estimatedTime?: number
}

export interface RouteMarker {
  leadId: string
  position: number // Order in route (1, 2, 3...)
  lat: number
  lng: number
}

