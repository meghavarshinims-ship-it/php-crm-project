export interface Contact {
  id: number
  firstName: string
  lastName: string
  email: string
  nickName: string
  gender: string
  personalNumber: string
  homePhone: string
  password: string
  address: string
  officeNo: string
  country: string
  city: string
  state: string
  zipCode: string
  preferredCommunities: string[]
  preferredRegion: string[]
  preferredHomeDesign: string[]
  priceRange: string
  tag: string[]
  preferredCities: string[]
  financialFit: boolean
  secondaryFirstName: string
  secondaryLastName: string
  secondaryEmail: string
  secondaryPhone: string
  secondaryRelationship: string
  realtorFirstName: string
  realtorLastName: string
  realtorEmail: string
  realtorPhone: string
  realtor: string
  brokerage: string
  comment: string
  profilePicture: File | Blob | null
  isPreferredRealtor: boolean
  SellThrough: boolean
  LeaseThrough: boolean
  status: string
  priority: string
  phone_number_country_code: any
  home_phone_number_country_code: any
  owner_id: string
  followers: string[]
  contactSource: string
  tags: any
  source_id: string
  dob: string | null
  source: string
  source_url: string
  custom_fields?: Record<string, any>
}
export interface ContactList {
  id: number;
  first_name: string;
  last_name: string;
  email: string | null;
  phone_no: string | null;
  home_phone_no: string | null;
  office_no: string | null;
  status: string | null;
  priority: string;
  profile: string | null;
  created_at: string;
  last_contacted_at: string | null;
  formatted_created_at: string;
  formatted_last_contacted_at: string | null;
  agent: {
    id: number;
    first_name: string;
    last_name: string | null;
    profile_picture: string | null;
  } | null;
  tags: any[];
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
  utm_content?: string | null;
  page_url?: string | null;
}
export interface FormattedContact {
  id: number
  name: string
  email: string
  phone: string
  tags: { id: number; name: string }[]
  agent: {
    name: string
    avatar: string
  }
  date: string
  privateProfile: boolean
  priority: string
  profile: string
  lastContacted: string
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
  utm_content?: string | null;
  page_url?: string | null;
}

export interface RawContact {
  id: number
  first_name: string
  last_name: string
  gender: 'MALE' | 'FEMALE' | string
  nick_name: string
  email: string
  phone_no: string
  home_phone_no: string
  address: string | null
  office_no: string
  city_id: number
  country_id: number
  state_id: number
  zip_code: string
  price_range_id: number
  financial_fit: number
  profile: string
  status: 'UNPROTECT' | 'PROTECT' | string
  sell_through: number
  lease_through: number
  description: string
  home_type: string
  social_reference_id: number
  project_deadline: string
  bedrooms: string
  job_title: string
  facebook_url: string
  instagram_url: string
  linkedin_url: string
  estimated_move_in: string
  additional_information: string
  no_of_people: string
  business_email: string
  is_email_subscribed: number
  is_message_subscribed: number
  business_name: string | null
  first_contact_date: string
  second_contact_date: string
  currently_renting: number
  no_of_children: string
  documents: any[]
  pipline_id: number | null
  send_whatsapp_sms: number
  send_sms: number
  priority: string
  agent_id: number | null
  agent_assign_date: string | null
  formatted_agent_assign_date: string | null
  agent: any
  pipline: any
  dob: string | null

  socialReference: {
    id: number
    name: string
  }

  secondaryContact: {
    id: number
    contact_id: number
    first_name: string
    last_name: string
    relationship: string
    email: string
    mobile_no: string
  }

  realtorInfo: {
    id: number
    realtor_id: number | null
    contact_id: number
    is_preferred_realtor: number
    first_name: string
    last_name: string
    phone_no: string | null
    email: string
    brokerage: string
    comment: string
    realtor: any
  }

  city: {
    id: number
    state_id: number
    name: string
  }

  country: {
    id: number
    name: string
    iso_code: string
  }

  state: {
    id: number
    country_id: number
    name: string
    iso_code: string | null
  }

  priceRange: {
    id: number
    range: string
  }

  cities: {
    id: number
    state_id: number
    name: string
  }[]

  tags: any[]
  communities: any[]
  regions: any[]
  homeDesigns: any[]
  formatted_created_at: string
  formatted_last_contacted_at: string
  created_at: string
  last_contacted_at: string
}

export type PaginationMeta = {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export type PaginationLink = {
  url: string | null
  label: string
  active: boolean
}

export type PaginatedResponseMeta = {
  meta: PaginationMeta
  links: PaginationLink[]
}
