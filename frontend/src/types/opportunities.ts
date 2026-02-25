export interface Opportunity {
    id: number
    opportunity_name: string
    email: string
    owner: {
        id: number
        name: string
        avatar: string
        profile_picture: string
        last_name: string
        first_name: string
    }
    contact: {
        id: number
        name: string
        avatar: string
        profile: string
        last_name: string
        first_name: string
    }
    status: string
    contact_name: string
    business_name?: string | null
    contact_id?: number
    owner_id?: number
    industryType: {
        id: number
        name: string
    }

    opportunity_value: string
    profile_picture: string
    opportunityStatus: {
        id: number
        status: string
    }
    opportunityStage: {
        id: number
        name: string
    }
    tags: {
        id: number
        name: string
    }[]
    created_at: string
    updated_at: string
    created_at_formatted_date: string
    updated_at_formatted_date: string
    last_stage_changed_at?: string
    last_status_changed_at?: string
    last_stage_changed_at_formatted_date?: string
    last_status_changed_at_formatted_date?: string
}
export interface Pipeline {
    id: number
    name: string
    profile_picture: string
    formatted_created_at?: string
    formatted_updated_at?: string
    stages_count?: number
    opportunities_count?: number
}
