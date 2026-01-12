import axios from 'axios'
import { useQuery } from '@tanstack/react-query'

export interface GeocodedContact {
  id: number
  first_name: string
  last_name: string
  full_name: string
  email: string | null
  phone_no: string | null
  address: string | null
  latitude: number
  longitude: number
  geo_status: string
  city: string | null
  type: 'contact'
  distance?: number
}

export interface GeocodedContactsResponse {
  data: GeocodedContact[]
  meta: {
    total: number
    query: string
  }
}

/**
 * Fetch geocoded contacts from the API
 * @param query - Search query (address/city/name)
 * @param lat - User latitude for distance calculation
 * @param lng - User longitude for distance calculation
 * @param limit - Maximum results (default 20)
 */
export const fetchGeocodedContacts = async (
  query: string,
  lat?: number,
  lng?: number,
  limit = 20
): Promise<GeocodedContactsResponse> => {
  const params = new URLSearchParams()
  params.append('q', query)
  params.append('limit', limit.toString())
  if (lat) params.append('lat', lat.toString())
  if (lng) params.append('lng', lng.toString())

  const { data } = await axios.get<GeocodedContactsResponse>(`/contacts/geocoded?${params.toString()}`)
  return data
}

/**
 * Hook to fetch geocoded contacts
 * Only enabled when search query has at least 2 characters
 */
export const useGeocodedContacts = (
  query: string,
  options?: {
    lat?: number
    lng?: number
    limit?: number
    enabled?: boolean
  }
) => {
  const { lat, lng, limit = 20, enabled = true } = options || {}

  return useQuery({
    queryKey: ['geocoded-contacts', query, lat, lng, limit],
    queryFn: () => fetchGeocodedContacts(query, lat, lng, limit),
    enabled: enabled && query.length >= 2, // Only search when 2+ characters
    staleTime: 30000, // 30 seconds
  })
}
