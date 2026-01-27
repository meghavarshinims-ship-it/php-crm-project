import axios from 'axios'

export interface ZoomAccount {
    id: number
    email: string
    name: string
    connected_at: string
    last_sync_at: string
    is_default: boolean
}

export const createZoomIntegration = async () => {
    const { data } = await axios.get('/zoom/redirect')
    return data
}

export const getZoomStatus = async () => {
    const { data } = await axios.get('/zoom/status')
    return data
}

export const getZoomAccounts = async (): Promise<ZoomAccount[]> => {
    const { data } = await axios.get('/zoom/connected-accounts')
    return data.accounts || []
}

export const setDefaultZoomAccount = async (integrationId: number) => {
    const { data } = await axios.post('/zoom/set-default-account', {
        integration_id: integrationId
    })
    return data
}

export const disconnectZoomAccount = async (integrationId: number) => {
    const { data } = await axios.post(`/zoom/disconnect?integration_id=${integrationId}`)
    return data
}

export const disconnectAllZoomAccounts = async () => {
    const { data } = await axios.post('/zoom/disconnect')
    return data
}

export const createZoomMeeting = async (meetingData: {
    topic: string
    start_time: string
    duration: number
    timezone?: string
    agenda?: string
}, integrationId?: number) => {
    const { data } = await axios.post('/zoom/create-meeting', { ...meetingData, integration_id: integrationId })
    return data
}
