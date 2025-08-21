export interface profile {
    id: number
    username: string
    password: string
    personal_email: string
    first_name: string
    last_name: string
    work_email: string
    country_id: string
    state_id: string
    city_id: string
    job_title: string
    profile_picture?: string;
    mobile_no: string
    work_phone_no: string
    preferred_language: string
    preferred_calendar: string
    signature_description: string
    is_signature_enabled: boolean
}

export interface language {
    id: number
    name: string,

}
export interface calender {
    id: number
    name: string,

}



