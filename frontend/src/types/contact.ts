export  interface Contact  {
  firstName: string
  lastName: string
  email: string
  nickName: string
  gender: string
  cellPhone: string
  homePhone: string
  password: string
  address: string
  officeNo: string
  city: string
  state: string
  zipCode: string
  preferredCommunities: string[]
  preferredRegion: string[]
  preferredHomeDesign: string[]
  priceRange: string
  tag: string
  preferredCities: string[]
  financialFit: string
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
  profilePicture: File | null
  isPreferredRealtor: boolean
  SellThrough: boolean
  LeaseThrough: boolean
}