import { ServiceRequestListResponse, TicketCategory } from '@/types/serviceRequest'

const BASE_URL = 'https://ninjasupport.net/api'

const ninjaFetch = async (endpoint: string, apiKey: string, options: RequestInit = {}) => {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            'Accept': 'application/json',
            'X-Api-Key': apiKey,
            ...options.headers,
        }
    })
    return res.json()
}

export const getServiceRequests = async (apiKey: string, params: any = {}): Promise<ServiceRequestListResponse> => {
    const queryParams = new URLSearchParams(params).toString()
    const endpoint = `/list_tickets${queryParams ? `?${queryParams}` : ''}`
    return ninjaFetch(endpoint, apiKey)
}

export const getTicketCategories = async (apiKey: string): Promise<TicketCategory[]> => {
    return ninjaFetch('/ticket_category_list', apiKey)
}

export const createServiceRequest = async ({ formData, apiKey }: { formData: FormData, apiKey: string }) => {
    return ninjaFetch('/create_ticket', apiKey, {
        method: 'POST',
        body: formData,
    })
}