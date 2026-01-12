import axios from 'axios'

export interface SaveRoutePayload {
  name: string
  route_date: string // YYYY-MM-DD
  total_distance?: number
  estimated_time?: number
  optimize_settings?: any
  stops: {
    appointment_id?: number | string
    contact_id?: number | string
    stop_order: number
    latitude: number
    longitude: number
    meta?: any
  }[]
}

export const listSavedRoutes = async (params?: { route_date?: string, lang?: string }) => {
  const { data } = await axios.get('/saved-routes', { params })
  return data.data
}
export const getSavedRoute = async (id: string | number) => {
  const { data } = await axios.get(`/saved-routes/${id}`)
  return data.data
}

export const createSavedRoute = async (payload: SaveRoutePayload) => {
  const { data } = await axios.post('/saved-routes', payload)
  return data.data
}

export const updateSavedRoute = async (id: string | number, payload: { name: string }) => {
  const { data } = await axios.put(`/saved-routes/${id}`, payload)
  return data.data
}

export const deleteSavedRoute = async (id: string | number) => {
  const { data } = await axios.delete(`/saved-routes/${id}`)
  return data
}
