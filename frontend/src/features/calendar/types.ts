export interface Calendar {
  id: string
  name: string
  owner: string
  duration: string
  type: 'Personal' | 'Event'
  status: 'Active' | 'Inactive'
  dateUpdated: string
  calendarId: string
}
