import axios from 'axios'
import { ServiceRequestListResponse, TicketCategory } from '@/types/serviceRequest'

const ninjaAxios = axios.create({
    headers: {
        'Accept': 'application/json',
    }
})

export const getServiceRequests = async (apiKey: string): Promise<ServiceRequestListResponse> => {
    const { data } = await ninjaAxios.get<ServiceRequestListResponse>(`https://ninjasupport.net/api/list_tickets`, {
        headers: {
            'X-API-KEY': apiKey
        }
    })
    return data
}

export const getTicketCategories = async (apiKey: string): Promise<TicketCategory[]> => {
    const { data } = await ninjaAxios.get<TicketCategory[]>(`https://ninjasupport.net/api/ticket_category_list`, {
        headers: {
            'X-API-KEY': apiKey
        }
    })
    return data
}

export const createServiceRequest = async ({ formData, apiKey }: { formData: FormData, apiKey: string }) => {
    const { data } = await ninjaAxios.post(`https://ninjasupport.net/api/create_ticket`, formData, {
        headers: {
            'X-API-KEY': apiKey
        },
    })
    return data
}
