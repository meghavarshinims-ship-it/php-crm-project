import { useEffect, useState,useRef } from 'react'
import * as z from 'zod'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertCircle } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'

import {
  getAllCommunityHomeDesigns,
  getAllCommunityModalHome,
  getIndividualCommunity,
  saveCommunity,
  updateCommunity,
  getSalesAgent,
  deleteVideo
} from '@/api/Community'
import {
  getCountries,
  getStatesByCountry,
  getCitiesByState,
} from '@/api/contact'
import { toast } from '@/lib/toast-utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
//import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import MultiSelect from '@/components/multi-select'
import { Separator } from '@/components/ui/separator'
import { getCommunities } from '@/api/Dropdown'

interface FormProps {
  id: string
    initialFile?: File

}

type Option = {
  id: string | number | null
  name: string
}

type OptionStatus = {
  value: string | number | null
  label: string
}

interface PhoneInputFieldProps {
  name: string
  placeholder?: string
  value?: string
  onChange: (value: string) => void
  onCountryCodeChange?: (code: string) => void
  required?: boolean
}


const PhoneInputField: React.FC<PhoneInputFieldProps> = ({
  name,
  placeholder,
  value,
  onChange,
  onCountryCodeChange,
  required = false,
}) => {
  return (
    <PhoneInput
      country='in'
      value={value}
       onChange={(_val, data, _event, formattedValue) => {
      
        onChange(formattedValue)
        if (onCountryCodeChange) {
          onCountryCodeChange((data as any)?.dialCode || '')
        }
      }}
      inputClass='flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300'
      buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
      dropdownClass='overflow-auto top-8'
      containerClass='w-full'
      inputProps={{
        name,
        placeholder,
        required,
      }}
      enableSearch
    />
  )
}

const FormSkeleton = () => {
  return (
    <Card className='w-full rounded-xl bg-white shadow-sm'>
      <CardContent className='space-y-6 p-6'>
        <div>
          <Skeleton className='mb-2 h-6 w-48' />
          <Skeleton className='h-10 w-full rounded-md' />
        </div>

        <div>
          <Skeleton className='mb-2 h-6 w-48' />
          <Skeleton className='h-10 w-full rounded-md' />
        </div>

        <div>
          <Skeleton className='mb-2 h-6 w-48' />
          <Skeleton className='h-10 w-full rounded-md' />
        </div>

        <div>
          <Skeleton className='mb-2 h-6 w-48' />
          <Skeleton className='h-10 w-full rounded-md' />
        </div>

        <div>
          <Skeleton className='mb-2 h-6 w-48' />
          <Skeleton className='h-10 w-full rounded-md' />
        </div>

        <div className='mt-4 flex justify-end'>
          <Skeleton className='h-10 w-24 rounded-md' />
          <Skeleton className='ml-4 h-10 w-24 rounded-md' />
        </div>
      </CardContent>
    </Card>
  )
}

const generateSeoUrl = (name: string) => {
  if (!name) return ''

  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

const preventLeadingSpace = (e: React.ChangeEvent<HTMLInputElement>) => {
  if (e.target.value.startsWith(' ')) {
    e.target.value = e.target.value.trimStart()
  }
}



const schema = z.object({
  communityName: z.string().trim().min(1, 'Community name is required').min(3, 'Minimum 3 characters required').max(50, 'Maximum 50 characters allowed').regex(/^[A-Za-z0-9 ]+$/, 'Only letters, numbers, and spaces are allowed'),
  slugCode: z.string().optional(),
  modelHomes: z.string().optional(),
  homeDesign: z.array(z.string()).optional(),
  otherCommunities: z.array(z.string()).optional(),

  video: z
    .any()
    .optional()
    .refine(
      (file) => {
        if (!file) return true // optional
        if (!(file instanceof File)) return true // existing URL
        return file.type.startsWith("video/")
      },
      { message: "Only video files are allowed" }
    )
    .refine(
      (file) => {
        if (!file) return true
        if (!(file instanceof File)) return true
        return file.size <= 40 * 1024 * 1024 // 40 MB in bytes
      },
      { message: "Video must be 40 MB or less" }
    ),
    
    video_url: z.string().optional(),

  startPrice: z
    .string()
    .trim()
    .min(1, 'Price is required')
    .refine((val) => /^[0-9]+$/.test(val), {
      message: 'Price must contain a valid number',
    })
    .refine((val) => {
      const num = Number(val);
      return !isNaN(num) && num > 0;
    }, {
      message: 'Price must be greater than zero',
    })
    .refine((val) => val.length <= 20, {
      message: 'Price cannot exceed 20 digits',
    }),

  status_c: z.number().optional(),
  address: z.string().optional(),
  phoneNumber: z
    .string()
    .optional()
    .refine((val) => {
      if (!val) return true // optional

      // Remove all non-digit characters, except leading +
      const numericValue = val.replace(/[^\d+]/g, '')

      // Must start with + or a digit, and have 10–14 digits total
      const digitsOnly = numericValue.replace(/\D/g, '')

      return digitsOnly.length >= 8 && digitsOnly.length <= 20
    }, {
      message: 'Invalid phone number',
    }),
  nearbyLandmarks: z.string().nullable().optional(),
  latitude: z.string().nullable().optional(),
  longitude: z.string().nullable().optional(),
  communityWebsite: z
    .string()
    .optional()
    .refine((val) => !val || val.trim().length > 0, 'URL cannot be just spaces')
    .refine(
      (val) => !val || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(val.trim()),
      'Enter a valid URL'
  ),
  description: z.string().optional(),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  zip_code: z.string().nullable().optional(),
  phone_number_country_code: z.string().optional(),
  sales_agent_id: z.string().optional(),
  video_id: z.number().nullable().optional(),

  amenities: z.string().optional(),
  educationZone: z.string().optional(),
  hospital: z.string().optional(),
  supermarket: z.string().optional(),
  parks: z.string().nullable().optional(),
})

type FormValues = z.infer<typeof schema>
const Form: React.FC<FormProps> = ({ id, initialFile }) => {

  let communityId: any
  if (id !== 'add') {
    communityId = id
  }
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      communityName: '',
      slugCode: '',
      modelHomes: '',
      status_c: 1,
      startPrice: '',
      address: '',
      phoneNumber: '',
      nearbyLandmarks: '',
      latitude: null,
      longitude: null,
      homeDesign: [],
      otherCommunities: [],
      communityWebsite: '',
      description: '',
      country: '',
      state: '',
      city: '',
      zip_code: null,
      phone_number_country_code: '91',
      sales_agent_id: '',
      video: initialFile || null,
      video_url:'',
      video_id: null,

        amenities: '',
      educationZone: '',
      hospital: '',
      supermarket: '',
      parks: '',
      
    },
  })
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors , isSubmitting},
  } = form

  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const [countries, setCountries] = useState<
    { label: string; value: string }[]
  >([])
  const [states, setStates] = useState<{ label: string; value: string }[]>([])
  const [cities, setCities] = useState<{ label: string; value: string }[]>([])
  const [countrySearch, setCountrySearch] = useState('')
  const [stateSearch, setStateSearch] = useState('')
  const [citySearch, setCitySearch] = useState('')
  const [communityModalHome, setCommunityModalHome] = useState<Option[]>([])
  const [communityHomeDesign, setCommunityHomeDesign] = useState<Option[]>([])
  const [communitiesRelated, setCommunitiesRelated] = useState<Option[]>([])
  const [agents, setAgents] = useState<OptionStatus[]>([])
  const [searchAgent, setAgentSearch] = useState('')

  const selectedCountryId = form.watch('country')
  const selectedStateId = form.watch('state')
  const watchedName = watch('communityName')
  const videoUrl = watch('video_url')
  const video_id = watch('video_id')

  const [isPopulating, setIsPopulating] = useState(false)
  const [initialStateId, setInitialStateId] = useState<string | null>(null)
  const [initialCityId, setInitialCityId] = useState<string | null>(null)
  const [loadingStatic, setLoadingStatic] = useState(true)
  const [searchAgentChanged, setSearchAgentChanged] = useState(false)
  const videoInputRef = useRef<HTMLInputElement | null>(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)




  const [prefilledFile, setPrefilledFile] = useState<{ name: string; size: number } | null>(
  initialFile ? { name: initialFile.name, size: initialFile.size } : null
)


  useEffect(() => {
    if (watchedName !=null) {
      const newCode = generateSeoUrl(watchedName.trim())
      setValue('slugCode', newCode, { shouldValidate: true })
    }
  }, [watchedName, setValue])

  // ---------- FETCH AGENTS ----------
  const fetchAgents = async (search: string = '') => {
    try {
      const data = await getSalesAgent(search)
      const formattedOptions = [
        { label: 'Select Sales Agent', value: '0' },
        ...data.map((item: any) => ({
          label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
          value: String(item.id),
        })),
      ]
      setAgents(formattedOptions)
    } catch (error) {
      console.error(error)
    }
  }

  // ---------- INITIAL LOAD ----------
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [modalHomeRes, homeDesignRes, countriesRes, communityRelatedRes] = await Promise.all([
          getAllCommunityModalHome(),
          getAllCommunityHomeDesigns(),
          getCountries(),
          getCommunities()
        ])

        setCommunityModalHome([
          { id: '0', name: 'Select Model Homes' },
          ...modalHomeRes,
        ])

      

        setCommunityHomeDesign(homeDesignRes)

        setCountries(
          countriesRes.map((c: any) => ({ label: c.name, value: String(c.id) }))
        )

        if (communityRelatedRes && Array.isArray(communityRelatedRes)) {
          const filtered = communityId
            ? communityRelatedRes.filter((c: any) => String(c.id) !== String(communityId))
            : communityRelatedRes

          setCommunitiesRelated(filtered)
        }


        await fetchAgents(searchAgent || '')

        if (communityId) {
          await loadCommunityData()
        } else {
          setLoadingStatic(false)
        }
      } catch (error) {
        console.error('Error loading initial data:', error)
      //  toast.error('Failed to load initial data.')
      }
    }

    fetchInitialData()
  }, [communityId])

  // ---------- SEARCH AGENTS ----------

  // ---------- LOAD COMMUNITY DATA ----------
  const loadCommunityData = async () => {
    setIsPopulating(true)
    try {
      const res = await getIndividualCommunity(communityId)

      // Populate basic fields
      setValue('communityName', res.name || '')
      setValue('startPrice', res.starting_price || '')
      setValue(
        'modelHomes',
        res.modelHomes?.[0]?.id ? String(res.modelHomes[0].id) : ''
      )
      setValue('description', res.description || '')
      setValue('phoneNumber', res.phone || '')
      setValue('address', res.address || '')
      setValue('latitude', res.latitude?.toString() || '')
      setValue('longitude', res.longitude?.toString() || '')
      setValue('zip_code', res.zip_code || '')
      setValue('communityWebsite', res.page_url || '')
      setValue('nearbyLandmarks', res.nearby_landmarks || '')
      setValue('video_url', res.video_url || '')
      setValue('status_c', res.status_c || 0)
      setValue('video_id', res.video_id || null)

      setValue('amenities', res.community_amenities || '')
      setValue('educationZone', res.nearest_school || '')
      setValue('hospital', res.hospitals || '')
      setValue('supermarket', res.nearest_supermarket || '')
      setValue('parks', res.parks || '')

      setValue(
        'sales_agent_id',
        res.sales_agent_id ? String(res.sales_agent_id) : ''
      )
      setValue('country', res.country_id?.toString())
      if (res.state_id) setInitialStateId(String(res.state_id))
      if (res.city_id) setInitialCityId(String(res.city_id))

      if (res.country_id) {
        const statesRes = await getStatesByCountry(res.country_id)
        const statesData = statesRes.map((s: any) => ({
          label: s.name,
          value: String(s.id),
        }))
        setStates(statesData)

        // Only load cities if a valid state exists
        if (
          res.state_id &&
          statesData.some((s: any) => s.value === String(res.state_id))
        ) {
          const citiesRes = await getCitiesByState(res.state_id)
          const citiesData = citiesRes.map((c: any) => ({
            label: c.name,
            value: String(c.id),
          }))
          setCities(citiesData)
        } else {
          setCities([])
        }
      } else {
        setStates([])
        setCities([])
      }

      // Populate home designs
      if (Array.isArray(res.homeDesigns) && res.homeDesigns.length > 0) {
        setValue(
          'homeDesign',
          res.homeDesigns.map((d: any) => String(d.id))
        )
      }

       if (Array.isArray(res.otherCommunities) && res.otherCommunities.length > 0) {
        setValue(
          'otherCommunities',
          res.otherCommunities.map((d: any) => String(d.id))
        )
      }


    } catch (error) {
      toast.error('Failed to load community data.', { duration: 3000 })
    } finally {
      setIsPopulating(false)
      setLoadingStatic(false)
    }
  }

  useEffect(() => {
    if (isPopulating || !searchAgentChanged) return
    fetchAgents(searchAgent)
  }, [searchAgent, isPopulating])

  useEffect(() => {
    if (states.length && initialStateId) {
      const validState = states.find((s) => s.value === initialStateId)
      if (validState) setValue('state', initialStateId)
    }
  }, [states, initialStateId, setValue])

  useEffect(() => {
    if (cities.length && initialCityId) {
      const validCity = cities.find((c) => c.value === initialCityId)
      if (validCity) setValue('city', initialCityId)
    }
  }, [cities, initialCityId, setValue])

  // ---------- CASCADING EFFECTS ----------
  useEffect(() => {
    if (isPopulating) return

    if (!selectedCountryId) {
      setStates([])
      setCities([])
      setValue('state', '')
      setValue('city', '')
      return
    }

    const fetchStates = async () => {
      try {
        const res = await getStatesByCountry(Number(selectedCountryId))
        const statesData = res.map((s: any) => ({
          label: s.name,
          value: String(s.id),
        }))
        setStates(statesData)

        const currentState = form.getValues('state')
        if (
          currentState &&
          !statesData.some((s: any) => s.value === currentState)
        ) {
          setValue('state', '')
          setValue('city', '')
          setCities([])
        }
      } catch {
        toast.error('Failed to load states.', { duration: 3000 })
      }
    }

    fetchStates()
  }, [selectedCountryId, form, setValue, isPopulating])

  useEffect(() => {
    if (isPopulating) return

    if (!selectedStateId) {
      setCities([])
      setValue('city', '')
      return
    }

    const fetchCities = async () => {
      try {
        const res = await getCitiesByState(Number(selectedStateId))
        const citiesData = res.map((c: any) => ({
          label: c.name,
          value: String(c.id),
        }))
        setCities(citiesData)

        const currentCity = form.getValues('city')
        if (
          currentCity &&
          !citiesData.some((c: any) => c.value === currentCity)
        ) {
          setValue('city', '')
        }
      } catch {
        toast.error('Failed to load cities.', { duration: 3000 })
      }
    }

    fetchCities()
  }, [selectedStateId, form, setValue, isPopulating])

  // ---------- FILTERED LISTS ----------
  const filteredCountries = countries.filter((c) =>
    c.label.toLowerCase().includes(countrySearch.toLowerCase())
  )
  const filteredStates = states.filter((s) =>
    s.label.toLowerCase().includes(stateSearch.toLowerCase())
  )
  const filteredCities = cities.filter((c) =>
    c.label.toLowerCase().includes(citySearch.toLowerCase())
  )


    const handleDeleteConfirm = async () => {
    try {
      setLoading(true)
      await deleteVideo(video_id as number) 
       setValue('video_id', null)
       toast.success('Video deleted Successfully', { duration: 3000 })
    } catch (error) {
      console.error("Error deleting video:", error)
      toast.success('Video delete failed', { duration: 3000 })
    } finally {
      setLoading(false)
       setOpen(false)
    }
  }


  const onSubmit =  async (data: any) => {
    const formData = new FormData()

    formData.append('name', data.communityName)
    formData.append('code', data.slugCode)
    formData.append('starting_price', data.startPrice)
    formData.append('description', data.description)
    formData.append('phone', data.phoneNumber)
    formData.append('address', data.address)
    if (data.city) formData.append('city_id', data.city)
    if (data.country) formData.append('country_id', data.country)
    if (data.state) formData.append('state_id', data.state)
    if (data.zip_code) formData.append('zip_code', data.zip_code)
    formData.append('latitude', data.latitude)
    formData.append('longitude', data.longitude)
    formData.append('nearby_landmarks', data.nearbyLandmarks)
    formData.append('status_c', data.status_c)
    formData.append('page_url', data.communityWebsite)

        if (data.amenities) formData.append('community_amenities', data.amenities)
      if (data.educationZone) formData.append('nearest_school', data.educationZone)
      if (data.hospital) formData.append('hospitals', data.hospital)
      if (data.supermarket) formData.append('nearest_supermarket', data.supermarket)
      if (data.parks) formData.append('parks', data.parks)

    if (data.sales_agent_id && data.sales_agent_id != 'null') {
      formData.append('sales_agent_id', data.sales_agent_id)
    }

    if (data.homeDesign && Array.isArray(data.homeDesign)) {
      data.homeDesign.forEach((item: string | Blob, index: any) => {
        formData.append(`home_designs[${index}]`, item)
      })
    }

    if (data.otherCommunities && Array.isArray(data.otherCommunities)) {
      data.otherCommunities.forEach((item: string | Blob, index: any) => {
        formData.append(`other_communities[${index}]`, item)
      })
    }

    if (data.modelHomes) {
      formData.append('model_homes[0]', data.modelHomes)
    } else {
      formData.append('model_homes[]', '')
    }

      if (data.video instanceof File) {
    formData.append('video', data.video)
  }

    if (communityId) formData.append('_method', 'PUT')

    if (communityId) {
      await updateCommunity(communityId, formData, 'form-data')
        .then((res: any) => {
          if (res) {
            toast.success('Community Updated Successfully', { duration: 3000 })
            navigate({ to: `/${identifier}/community` })
          }
        })
        .catch((err: any) => {
          const errorData = err?.response?.data
          if (errorData?.message) {
            toast.error(errorData.message, { duration: 3000 })
          } else {
            toast.error('Something went wrong', { duration: 3000 })
          }
        })
    } else {
      await saveCommunity(formData, 'form-data')
        .then((res: any) => {
          if (res) {
            toast.success('Community Added Successfully', { duration: 3000 })
            navigate({ to: `/${identifier}/community` })
          }
        })
        .catch((err: any) => {
          const errorData = err?.response?.data
          if (errorData?.message) {
            toast.error(errorData.message, { duration: 3000 })
          } else {
            toast.error('Something went wrong', { duration: 3000 })
          }
        })
    }
  }

  if (loadingStatic) return <FormSkeleton />

  return (
    <div className='bg-white px-0 py-4'>
      <form onSubmit={handleSubmit(onSubmit)} className='w-full'>
        {/* Basic Information */}
        <div className='space-y-6'>
       <h3 className='text-md mb-3 font-semibold text-[#111322]'>
            About this Community
          </h3>
          <Separator className='mb-5' />

          <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
            <div className='space-y-2'>
              <Label className='gap-1'>
                Community Name<span className='text-destructive'>*</span>
              </Label>
              <Input
                placeholder='Enter Community Name'
                {...register('communityName')}
                className='font-funnel w-full'
                // onChange={preventLeadingSpace}
              />
              {errors.communityName && (
                <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />{' '}
                  {errors.communityName.message}
                </p>
              )}
            </div>

            <div className='space-y-2'>
              <Label className='gap-1'>
                Price <span className='text-destructive'>*</span>
              </Label>
              <Input
                type='number'
                placeholder='Enter price'
                {...register('startPrice')}
                onKeyDown={(e) => {
                  if (['e', 'E', '+', '-',].includes(e.key)) {
                    e.preventDefault();
                  }
                }}
                className='font-funnel w-full'
              />

              {errors.startPrice && (
                <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />{' '}
                  {errors.startPrice.message}
                </p>
              )}
            </div>

            <div className='space-y-2'>
              <Label>Sales Agent</Label>

              <Select
                value={watch('sales_agent_id')}
                onValueChange={(val) => {
                  setValue('sales_agent_id', val === '0' ? '' : val)
                  setSearchAgentChanged(true)
                }}
              >
                <SelectTrigger className='font-funnel mb-0 w-full'>
                  <SelectValue placeholder='Select Sales Agent' />
                </SelectTrigger>
                <SelectContent>
                  <div className='p-2'>
                    <Input
                      placeholder='Search Agents...'
                      value={searchAgent}
                      onChange={(e) => setAgentSearch(e.target.value)}
                      className='mb-2 w-full'
                    />
                  </div>
                  {agents.length > 1 ? (
                    agents.map((option) => (
                      <SelectItem
                        key={option.value}
                        value={String(option.value)}
                      >
                        {option.label}
                      </SelectItem>
                    ))
                  ) : (
                    <div className='text-muted-foreground px-4 py-2 text-sm'>
                      No data found
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

       

           <div className='space-y-2'>
                <Label>Contact Number</Label>

                <Controller
                  name="phoneNumber"
                  control={form.control}
                  rules={{ required: 'Phone number is required' }}
                  render={({ field, fieldState: { error } }) => (
                    <div>
                      <PhoneInputField
                        {...field} 
                        onCountryCodeChange={(code) =>
                          form.setValue('phone_number_country_code', code)
                        }
                        placeholder="Enter Contact Number"
                        required
                      />
                      {error && (
                        <p className="text-destructive mt-1 text-xs">{error.message}</p>
                      )}
                    </div>
                  )}
                />
            </div>

           



            <Controller
              control={form.control}
              name='status_c'
              render={({ field }) => (
                <div className='flex flex-col gap-2'>
                  <label className='text-sm font-medium'>Status</label>
                  <RadioGroup
                    value={field.value === 1 ? 'active' : 'inactive'}
                    onValueChange={(val) => field.onChange(val === 'active' ? 1 : 0)}
                    className='flex gap-6'
                  >
                    <label className='flex items-center space-x-2 cursor-pointer'>
                      <RadioGroupItem
                        value='active'
                        className='h-5 w-5 border-gray-400 text-blue-600 
                                  data-[state=checked]:border-blue-600 
                                  data-[state=checked]:ring-[2px] 
                                  data-[state=checked]:ring-blue-200 
                                  transition-colors'
                      />
                      <span className='text-sm select-none'>Active</span>
                    </label>

                    <label className='flex items-center space-x-2 cursor-pointer'>
                      <RadioGroupItem
                        value='inactive'
                        className='h-5 w-5 border-gray-400 text-blue-600 
                                  data-[state=checked]:border-blue-600 
                                  data-[state=checked]:ring-[2px] 
                                  data-[state=checked]:ring-blue-200 
                                  transition-colors'
                      />
                      <span className='text-sm select-none'>Inactive</span>
                    </label>
                  </RadioGroup>

                </div>
              )}
            />

           

          </div>
   
        <h3 className='text-md mb-3 font-semibold text-[#111322]'>
            Location Info
          </h3>
          <Separator className='mb-5' />
     
          <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>

      
             <div className='space-y-2'>
             <Label>
                <span>Address</span>
                <span className="text-xs text-gray-500">
                  (Max 500 characters)
                </span>
              </Label>
              <Textarea
                placeholder='Enter Address'
                {...register('address')}
                maxLength={500}
                className='font-funnel w-full'
              />
            </div>

            <div className='space-y-2'>
              <Label>Country</Label>
              <Controller
                name='country'
                control={form.control}
                render={({ field }) => (
                  <Select
                    {...field}
                    onValueChange={(val) => {
                      field.onChange(val)
                    }}
                  >
                    <SelectTrigger className='mb-0 w-full'>
                      <SelectValue placeholder='Select Country' />
                    </SelectTrigger>
                    <SelectContent>
                      <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                        <input
                          placeholder='Search...'
                          value={countrySearch}
                          onChange={(e) => setCountrySearch(e.target.value)}
                          className='w-full rounded border p-1 text-sm'
                        />
                      </div>
                      {filteredCountries.length ? (
                        filteredCountries.map((c) => (
                          <SelectItem key={c.value} value={c.value}>
                            {c.label}
                          </SelectItem>
                        ))
                      ) : (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>
                          No data found
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* State */}
            <div className='space-y-2'>
              <Label>State</Label>
              <Controller
                name='state'
                control={form.control}
                render={({ field }) => (
                  <Select
                    {...field}
                    //  disabled={!selectedCountryId}
                    onValueChange={(val) => field.onChange(val)}
                  >
                    <SelectTrigger className='mb-0 w-full'>
                      <SelectValue placeholder='Select State' />
                    </SelectTrigger>
                    <SelectContent>
                      <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                        <input
                          placeholder='Search...'
                          value={stateSearch}
                          onChange={(e) => setStateSearch(e.target.value)}
                          className='w-full rounded border p-1 text-sm'
                        />
                      </div>
                      {filteredStates.length ? (
                        filteredStates.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))
                      ) : (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>
                          No data found
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* City */}
            <div className='space-y-2'>
              <Label>City</Label>
              <Controller
                name='city'
                control={form.control}
                render={({ field }) => (
                  <Select
                    {...field}
                    //   disabled={!selectedStateId}
                    onValueChange={(val) => field.onChange(val)}
                  >
                    <SelectTrigger className='mb-0 w-full'>
                      <SelectValue placeholder='Select City' />
                    </SelectTrigger>
                    <SelectContent>
                      <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                        <input
                          placeholder='Search...'
                          value={citySearch}
                          onChange={(e) => setCitySearch(e.target.value)}
                          className='w-full rounded border p-1 text-sm'
                        />
                      </div>
                      {filteredCities.length ? (
                        filteredCities.map((c) => (
                          <SelectItem key={c.value} value={c.value}>
                            {c.label}
                          </SelectItem>
                        ))
                      ) : (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>
                          No data found
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className='space-y-2'>
              <Label>Zip Code</Label>
              <Input
                placeholder='Enter Zip Code'
                {...register('zip_code')}
                className='font-funnel w-full'
                maxLength={10}
               onKeyDown={(e) => {
                  if (
                    !/[a-zA-Z0-9]/.test(e.key) &&
                    !['Backspace', 'Tab', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key)
                  ) {
                    e.preventDefault()
                  }
                }}
              />
            </div>

            <div className='space-y-2'>
              <Label>
                <span>Nearby Landmarks</span>
                <span className="text-xs text-gray-500">
                  (Max 150 characters)
                </span>
              </Label>
              <Input
                placeholder='Enter Nearby Landmarks'
                {...register('nearbyLandmarks')}
                maxLength={150}
                className='font-funnel w-full'
              />
            </div>

              <div className='space-y-2'>
              <Label>Latitude</Label>
              <Input
                type='number'
                placeholder='e.g. 40.7608'
                {...register('latitude')}
                value={watch('latitude') ?? ''}
                onChange={(e) => {
                  preventLeadingSpace(e)
                  const val = e.target.value.trim()
                  setValue('latitude', val === '' ? null : val)
                }}
                className='font-funnel w-full'
              />
            </div>

             <div className='space-y-2'>
              <Label>Longitude</Label>
              <Input
                type='number'
                placeholder='e.g. 111.8910'
                {...register('longitude')}
                value={watch('longitude') ?? ''}
                onChange={(e) => {
                  preventLeadingSpace(e)
                  const val = e.target.value.trim()
                  setValue('longitude', val === '' ? null : val)
                }}
                className='font-funnel w-full'
              />
            </div>


          </div>




           <div className='space-y-6'>
          <h3 className='text-md mt-7 mb-3 font-semibold text-[#111322]'>
           Community Neighbourhoods
          </h3>
          <Separator />
          <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
            <div className='space-y-2'>
              <Label>Amenities</Label>
              <Input
                type='text'
                placeholder='Enter Amenities (separated by commas)'
                {...register('amenities')}
                className='font-funnel w-full'
              />
            </div>
            <div className='space-y-2'>
              <Label>Education Zone</Label>
              <Input
                type='text'
                placeholder='Enter Education Zone'
                {...register('educationZone')}
                className='font-funnel w-full'
              />
            </div>
            <div className='space-y-2'>
              <Label>Hospital</Label>
              <Input
                type='text'
                placeholder='Enter Hospital'
                {...register('hospital')}
                className='font-funnel w-full'
              />
            </div>
            <div className='space-y-2'>
              <Label>Supermarket</Label>
              <Input
                type='text'
                placeholder='Enter Supermarket'
                {...register('supermarket')}
                className='font-funnel w-full'
              />
            </div>
            <div className='space-y-2'>
              <Label>Parks</Label>
              <Input
                type='number'
                placeholder='Enter Parks'
                {...register('parks')}
                className='font-funnel w-full'
              />
            </div>
          </div>
        </div>




         <h3 className='text-md mt-5 mb-3 font-semibold text-[#111322]'>
         Sales & Marketing
        </h3>
        <Separator />

          <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
          

            <div className='space-y-2'>
              <Label>Model Homes</Label>
              <Select
                value={watch('modelHomes')}
                onValueChange={(val) =>
                  setValue('modelHomes', val === '0' ? '' : val)
                }
              >
                <SelectTrigger className='font-funnel mb-0 w-full'>
                  <SelectValue placeholder='Select Model Homes' />
                </SelectTrigger>
                <SelectContent>
                  {communityModalHome.map((item: any) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>




            
            <div className='space-y-2'>
        
              <Controller
                control={form.control}
                name='homeDesign'
                render={({ field }) => (
                  <MultiSelect
                    label='Home Designs'
                    options={communityHomeDesign}
                    // normalize to strings so includes() works as expected:
                    value={(field.value || []).map(String)}
                    onChange={(v) => field.onChange(v)}
                  />
                )}
              />
            </div>

             <div className='space-y-2'>
        
              <Controller
                control={form.control}
                name='otherCommunities'
                render={({ field }) => (
                  <MultiSelect
                    label='Nearby Communities'
                    options={communitiesRelated}
                    // normalize to strings so includes() works as expected:
                    value={(field.value || []).map(String)}
                    onChange={(v) => field.onChange(v)}
                  />
                )}
              />
            </div>

            <div className='space-y-2 hidden'>
              <Label>Community URL</Label>
              <Input
                placeholder='Enter Slug'
                {...register('slugCode')}
                className='font-funnel w-full'
                readOnly
              />
            </div>
        

         
            <div className='space-y-2'>
              <Label>Community Website URL</Label>
              <Input
                placeholder='Enter Community Website URL'
                {...register('communityWebsite')}
                className='w-full'
              />
              {errors.communityWebsite && (
                <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                  {errors.communityWebsite.message}
                </p>
              )}
            </div>

             <div className='space-y-2'>
              <Label>Upload Video</Label>

<Controller
  name="video"
  control={form.control}
  render={({ field, fieldState }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files || e.target.files.length === 0) return
      const selectedFile = e.target.files[0]

      field.onChange(selectedFile)
      setPrefilledFile(null) // remove prefilled
    }

    const handleRemove = () => {
      field.onChange(null)
      setPrefilledFile(null)
      if (videoInputRef.current) videoInputRef.current.value = ""
    }

    const displayFile = field.value || prefilledFile

    return (
      <div>
        <Input type="file" accept="video/*" onChange={handleChange} ref={videoInputRef} />

        {displayFile && (
          <div className="flex items-center gap-2 mt-2 bg-blue-100 px-3 py-1 rounded justify-between">
            <span className="text-sm max-w-[calc(100%-20px)] truncate inline-block">
              {displayFile.name} ({(displayFile.size / 1024 / 1024).toFixed(2)} MB)
            </span>
            <X
                  className="h-4 w-4 cursor-pointer text-red-500 hover:text-red-700 flex-shrink-0"
                  onClick={handleRemove}
                />
          </div>
        )}


       {video_id && (
        <div className="flex items-center gap-2 mt-2 bg-blue-100 px-3 py-1 rounded justify-between">
          <span className="text-sm max-w-[calc(100%-20px)] truncate inline-block">
            <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
            {videoUrl ? videoUrl.split('/').pop() : 'No Video'}
            </a>
          </span>

          {/* Delete icon */}
          <X
            className="h-4 w-4 cursor-pointer text-red-500 hover:text-red-700 flex-shrink-0"
            onClick={() => setOpen(true)}
          />
        </div>
      )}

      {/* ShadCN confirmation dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Video?</DialogTitle>
          </DialogHeader>

          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete this video? This action cannot be undone.
          </p>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm} disabled={loading}>
              {loading ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

        {fieldState.error && (
          <p className="text-sm text-red-500">{fieldState.error.message}</p>
        )}
      </div>
    )
  }}
/>
              

          
            </div>
          
          </div>


        </div>

  


        {/* Description */}
        <div className='mt-4 space-y-2'>
          <Label>
            <span>Description</span>
            <span className="text-xs text-gray-500">
              (Max 1500-2000 characters)
            </span>
          </Label>
          <Textarea
            placeholder='Description'
            {...register('description')}
            maxLength={1000}
            className='font-funnel w-full'
          />
        </div>

        {/* Actions */}
        <div className='mt-5 flex flex-col items-center justify-end gap-3 pt-2 sm:flex-row'>
          <Button
            type='reset'
            variant='outline'
            className='w-full sm:w-auto'
            onClick={() => navigate({ to: `/${identifier}/community` })}
          >
            Cancel
          </Button>
           <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
            >
              {(isSubmitting)
                ? (communityId ? 'Updating...' : 'Submitting...')
                : (communityId ? 'Update' : 'Submit')}
            </Button>
                
        </div>
      </form>
    </div>
  )
}

export default Form
