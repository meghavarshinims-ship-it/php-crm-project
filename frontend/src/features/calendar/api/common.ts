import axios from 'axios'

type UserLocationResponse = {
  code: number
  message: string
  data: {
    timezone: {
      id: number
      name: string
    }
    country: {
      id: number
      name: string
      iso_code: string
    }
  }
}

type Appointment = {
  id: number
  calendar_id: number
  first_name: string
  last_name: string
  email: string
  phone: string
  appointment_title: string
  status: string
  start_time: string
  end_time: string
  additional_info: string | null
  meeting_location: string | null
  meeting_url: string | null
  appointment_source: string | null
  opportunity_id: number | null
  opportunity: any | null
  reminder_enabled: number
  reminder_before_minutes: number
  user_timezone: string
  reminder_type: string | null
  person_address: string | null
  calendar: {
    id: number
    name: string
    unique_id: string
    description: string
    team_member_id: number
    custom_url: string
    status: string
    is_archive: number
    timezone_id: number
    timezone_details: {
      id: number
      name: string
      offset: string | null
      abbreviation: string | null
    }
    meeting_duration: {
      value: number
      unit: string
      original_value: string
      display_value: string
    }
    slot_interval: string
    weekly_availability: {
      [day: string]: {
        start_time: string
        end_time: string
      }[]
    }
    widget_shape: string | null
    meeting_colour: string
    type: string
    logo: string
    created_at: string
    date_updated: string
  }
}

export const getTimezone = async () => {
  const { data } = await axios.get<UserLocationResponse>(`/user/location`)
  return data?.data
}

export const getAvailability = async (id: string) => {
  const { data } = await axios.get<{ data: Appointment }>(
    `/calendar-appointment/${id}/details`
  )
  return data?.data
}
