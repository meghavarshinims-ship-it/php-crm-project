export interface Contact {
  id: number
  name: string
  email: string
  phone: string
  tags: string[]
  status: string
  agent: {
    name: string
    avatar: string
  }
  date: string
  privateProfile: boolean
}

export interface Employee {
  id: number
  name: string
  email: string
  role: string
  status: string
}
