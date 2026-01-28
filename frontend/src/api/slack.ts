import axios from 'axios'

export interface SlackAccount {
    id: number
    email: string
    name: string | null
    connected_at: string
    last_sync_at: string
    isActive?: number
    image?: string
    is_default?: boolean
}

export const setDefaultSlackAccount = async (integrationId: number) => {
    const { data } = await axios.post('/slack/set-default-account', { integration_id: integrationId })
    return data
}

export const createSlackIntegration = async () => {
    const { data } = await axios.get('/slack/redirect')
    return data
}

export const getSlackStatus = async () => {
    const { data } = await axios.get('/slack/status')
    return data
}

export const getSlackAccounts = async (): Promise<SlackAccount[]> => {
    const { data } = await axios.get('/slack/connected-accounts')
    return data.accounts || []
}

export const disconnectSlackAccount = async (id: number) => {
    const { data } = await axios.post(`/slack/disconnect?integration_id=${id}`)
    return data
}

export const disconnectAllSlackAccounts = async () => {
    const { data } = await axios.post('/slack/disconnect')
    return data
}

export const createSlackMeeting = async (payload: {
    summary: string,
    start_time: string,
    end_time: string
}) => {
    const { data } = await axios.post('/slack/create-meeting', payload)
    return data
}
