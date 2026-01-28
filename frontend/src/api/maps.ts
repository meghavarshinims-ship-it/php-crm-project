import { api } from '@/lib/api'

export interface MapConfig {
    provider: 'google' | 'openstreetmap'
    key: string | null
}

export const getMapConfig = async (): Promise<MapConfig> => {
    const { data } = await api.call<MapConfig>('GET', '/integrations/maps/config')
    return data
}

export const connectGoogleMaps = async (apiKey: string) => {
    const { data } = await api.call('POST', '/integrations/maps/google', { api_key: apiKey })
    return data
}

export const disconnectGoogleMaps = async () => {
    const { data } = await api.call('POST', '/integrations/maps/google/disconnect')
    return data
}
