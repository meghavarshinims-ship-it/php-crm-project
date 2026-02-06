export interface Contact {
  id: number
  name: string
  email: string
  phone: string
  tags: { id: number; name: string }[]
  status: string
  agent: {
    name: string
    avatar: string
  }
  date: string
  privateProfile: boolean
  priority: string
  profile: string
  lastContacted: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  utm_term?: string
  utm_content?: string
  page_url?: string
}

export interface Employee {
  id: number
  name: string
  email: string
  role: string
  status: string
}
