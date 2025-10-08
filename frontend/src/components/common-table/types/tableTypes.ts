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
}

export interface Employee {
  id: number
  name: string
  email: string
  role: string
  status: string
}
