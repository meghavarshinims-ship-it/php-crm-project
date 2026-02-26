export interface TicketCategory {
    id: number | string;
    name: string;
}

export interface ServiceRequest {
    id: string | number;
    email: string;
    summary: string;
    description: string;
    category: string;
    category_name?: string;
    priority: string | number;
    status?: string;
    created_at?: string;
}

export interface ServiceRequestListResponse {
    data: ServiceRequest[];
    status?: string;
    message?: string;
}
