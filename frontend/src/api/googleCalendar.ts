import axios from 'axios'

export interface GoogleCalendarAccount {
    id: number
    email: string
    name: string | null
    connected_at: string
    last_sync_at: string
    isActive?: number
    image?: string
}

export const createGoogleCalendarIntegration = async () => {
    const { data } = await axios.get('/google-calendar/redirect')
    return data
}

export const getGoogleCalendarStatus = async () => {
    const { data } = await axios.get('/google-calendar/status')
    return data
}

export const getGoogleCalendarAccounts = async (): Promise<GoogleCalendarAccount[]> => {
    const { data } = await axios.get('/google-calendar/connected-accounts')
    return data.accounts || []
}

export const disconnectGoogleCalendarAccount = async (id: number) => {
    const { data } = await axios.post(`/google-calendar/disconnect?integration_id=${id}`)
    return data
}

export const disconnectAllGoogleCalendarAccounts = async () => {
    const { data } = await axios.post('/google-calendar/disconnect')
    return data
}

export const createGoogleCalendarMeeting = async (payload: {
    summary: string,
    start_time: string,
    end_time: string,
    description: string,
    attendees?: string[]
}, integrationId?: number) => {
    const url = integrationId 
        ? `/google-calendar/create-meeting?integration_id=${integrationId}` 
        : '/google-calendar/create-meeting'
        
    const { data } = await axios.post(url, payload)
    return data
}
