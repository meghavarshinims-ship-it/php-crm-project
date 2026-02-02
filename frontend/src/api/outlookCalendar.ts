import axios from 'axios'

export interface OutlookCalendarAccount {
    id: number
    email: string
    name: string | null
    connected_at: string
    last_sync_at: string
    is_default: boolean
    image?: string
}

export interface OutlookCalendarStatus {
    connected: boolean
    status: string
    connected_account: string | null
    connected_at: string | null
    last_sync_at: string | null
}

export const createOutlookCalendarIntegration = async () => {
    // The user provided the full URL in the request, but usually we fetch the redirect URL from backend
    // Request says: get https://login.microsoftonline.com/...
    // But usually frontend calls backend /outlook-calendar/redirect to get that URL
    // The user request says: "Api - /outlook-calendar/redirect ... get ... https://login..."
    // So I assume GET /outlook-calendar/redirect returns the URL string or object containing it.
    const { data } = await axios.get('/outlook-calendar/redirect')
    return data
}

export const getOutlookCalendarStatus = async (): Promise<OutlookCalendarStatus> => {
    const { data } = await axios.get('/outlook-calendar/status')
    return data
}

export const getOutlookCalendarAccounts = async (): Promise<OutlookCalendarAccount[]> => {
    const { data } = await axios.get('/outlook-calendar/connected-accounts')
    return data.accounts || []
}

export const setDefaultOutlookCalendarAccount = async (integrationId: number) => {
    const { data } = await axios.post('/outlook-calendar/set-default-account', { integration_id: integrationId })
    return data
}

export const disconnectOutlookCalendarAccount = async (id: number) => {
    const { data } = await axios.post(`/outlook-calendar/disconnect?integration_id=${id}`)
    return data
}

export const disconnectAllOutlookCalendarAccounts = async () => {
    const { data } = await axios.post('/outlook-calendar/disconnect')
    return data
}

export interface OutlookMeetingPayload {
    account_id: number;
    subject: string;
    start_time: string;
    end_time: string;
}

export const createOutlookMeeting = async (payload: OutlookMeetingPayload) => {
    const { data } = await axios.post('/outlook-calendar/create-meeting', payload)
    return data
}
