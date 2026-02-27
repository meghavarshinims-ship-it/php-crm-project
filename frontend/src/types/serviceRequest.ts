export interface TicketCategory {
    id: number | string;
    name?: string;
    category_name?: string;
}

export interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_cursor?: string | null;
    prev_cursor?: string | null;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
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
    meta?: PaginationMeta;
    links?: PaginationLink;
    status?: string;
    message?: string;
}
