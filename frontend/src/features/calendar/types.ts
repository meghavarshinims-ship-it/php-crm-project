export interface Calendar {
  id: number
  name: string
  description: string
  team_member_id: number
  unique_id: string
  custom_url: string
  status: 'active' | 'inactive' // adjust if there are more statuses
  meeting_duration: string // e.g. "45 minutes"
  date_updated: string // e.g. "September 16, 2025"
  weekly_availability: WeeklyAvailability
  type: string
}

interface TimeSlot {
  start_time: string // format "HH:mm"
  end_time: string // format "HH:mm"
}

interface WeeklyAvailability {
  [day: string]: TimeSlot[] // e.g. "Mon", "Tue", etc.
}

export enum DURATION_TYPE {
  MINUTES = 'minutes',
  HOURS = 'hour',
}

export enum CALENDAR_TYPE {
  PERSONAL = 'Personal',
  EVENT = 'Event',
}

export interface ICalendar {
  id: number
  name: string
  description: string
  team_member_id: number
  unique_id: string
  custom_url: string
  status: 'active' | 'inactive' // adjust if there are more statuses
  meeting_duration:
    | string
    | DURATION_TYPE
    | {
        value: string
        unit: DURATION_TYPE
      }
    | any
  date_updated: string // e.g. "September 16, 2025"
  weekly_availability: WeeklyAvailability
  type: CALENDAR_TYPE
  logo: string
  meeting_colour?: string
  slot_interval?:
    | string
    | DURATION_TYPE
    | {
        value: string
        unit: DURATION_TYPE
      }
  timezone?: number
  timezone_id?: number | null
  timezone_details?: {
    id: number
    name: string
    offset: string | null
    abbreviation: string | null
  } | null
}

interface CompanyTimezone {
  id: number
  name: string
  offset: string | null
  abbreviation: string | null
}

export interface Meta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  company_timezone: CompanyTimezone | null
}

export interface CalendarResponse {
  code: number
  message: string
  data: ICalendar[]
  meta: Meta
  links: any
}

export interface TeamMember {
  id: number
  username: string
  first_name: string
  last_name: string
}

export interface TeamMemberResponse {
  code: number
  message: string
  data: TeamMember[]
  meta: Meta
}
