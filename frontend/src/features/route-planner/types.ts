export interface Lead {
  id: string
  name: string
  company: string
  address: string
  city?: string
  state?: string
  lat: number | null
  lng: number | null
  timeAvailability: {
    start: string // HH:mm format
    end: string
  }
  status: string
  appointment_date?: string
  phone?: string
  email?: string
  meeting_location?: string
  avatar?: string
  contactId?: string | number
  geoStatus?: string
  type?: 'appointment' | 'contact' // Type of lead
  distance?: number // Distance in km (for nearby/search results)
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

