import { useEffect, useState } from 'react'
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
  getAllCommunityRegions,
  getAllCommunityStatus,
  getIndividualCommunity,
  saveCommunity,
  updateCommunity,
  getSalesAgent,
} from '@/api/Community'
import {
  getCountries,
  getStatesByCountry,
  getCitiesByState,
} from '@/api/contact'
import { toast } from '@/lib/toast-utils'
import { Button } from '@/components/ui/button'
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
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'

interface FormProps {
  id: string
}

type Option = {
  id: string | number | null
  name: string
}

type OptionStatus = {
  value: string | number | null
  label: string
}

type OptionCommunity = {
  id: string | number | null
  status: string
}

interface PhoneInputFieldProps {
  name: string
  // label: string;
  placeholder?: string
  value: string
  onChange: (value: string) => void
  onCountryCodeChange?: (code: string) => void
  required?: boolean
}

interface MultiSelectWithLabelProps {
  label: string
  name: string
  options: Option[]
  value: string[]
  setValue: any
  error?: string
  required?: boolean
}
const MultiSelectWithLabel = ({
  label,
  name,
  options,
  value,
  setValue,
  error,
  required = false,
}: MultiSelectWithLabelProps) => {
  const handleSelectChange = (selectedId: string) => {
    const newValue = value.includes(selectedId)
      ? value.filter((v: string) => v !== selectedId)
      : [...value, selectedId]

    setValue(name, newValue, { shouldValidate: true })
  }

  const removeItem = (id: string) => {
    setValue(
      name,
      value.filter((v: string) => v !== id),
      { shouldValidate: true }
    )
  }

  return (
    <div className='space-y-2'>
      <Label>
        {label}
        {required && <span className='ml-1 text-red-500'>*</span>}
      </Label>

      {value.length > 0 && (
        <div className='mb-2 flex flex-wrap gap-2'>
          {value.map((id: string) => {
            const opt = options.find((o) => String(o.id) === id)
            return (
              <div
                key={id}
                className='flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-800'
              >
                {opt?.name}
                <button
                  type='button'
                  onClick={() => removeItem(id)}
                  className='ml-1 text-blue-600 hover:text-blue-800'
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
      )}

      <Select onValueChange={handleSelectChange}>
        <SelectTrigger className='w-full'>
          <SelectValue placeholder={`Select ${label}`} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem
              key={opt.id}
              value={String(opt.id)}
              disabled={value.includes(String(opt.id))}
            >
              {opt.name} {value.includes(String(opt.id)) && '✓'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {error && <p className='text-sm text-red-500'>{error}</p>}
    </div>
  )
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
      onChange={(val, data) => {
        onChange(val)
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
  communityName: z.string().trim().min(1, 'Community Name is required'),
  slugCode: z.string().optional(),
  modelHomes: z.string().optional(),
  homeDesign: z.array(z.string()).optional(),
  status: z.string().trim().min(1, 'Status is required'),
  region: z.string().trim().min(1, 'Region is required'),

  startPrice: z
    .string()
    .trim()
    .min(1, 'Start Price is required')
    .refine(
      (val) => {
        const num = Number(val)
        return !isNaN(num) && num > 0
      },
      {
        message: 'Start Price must be greater than zero',
      }
    )
    .refine((val) => /^\d{1,10}$/.test(val), {
      message: 'Start Price cannot exceed 10 digits',
    }),

  status_c: z.number().optional(),
  address: z.string().optional(),
  phoneNumber: z.string().optional(),
  nearbyLandmarks: z.string().nullable().optional(),
  latitude: z.string().nullable().optional(),
  longitude: z.string().nullable().optional(),
  communityWebsite: z.string().optional(),
  description: z.string().optional(),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  zip_code: z.string().nullable().optional(),
  phone_number_country_code: z.string().optional(),
  sales_agent_id: z.string().optional(),
})

type FormValues = z.infer<typeof schema>
const Form: React.FC<FormProps> = ({ id }) => {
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
      status: '',
      status_c: 1,
      region: '',
      startPrice: '',
      address: '',
      phoneNumber: '',
      nearbyLandmarks: '',
      latitude: null,
      longitude: null,
      homeDesign: [],
      communityWebsite: '',
      description: '',
      country: '',
      state: '',
      city: '',
      zip_code: null,
      phone_number_country_code: '91',
      sales_agent_id: '',
    },
  })
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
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

  const [communityStatus, setCommunityStatus] = useState<OptionCommunity[]>([])
  const [communityModalHome, setCommunityModalHome] = useState<Option[]>([])
  const [communityHomeDesign, setCommunityHomeDesign] = useState<Option[]>([])
  const [communityRegion, setCommunityRegion] = useState([])

  const [agents, setAgents] = useState<OptionStatus[]>([])
  const [searchAgent, setAgentSearch] = useState('')

  const selectedCountryId = form.watch('country')
  const selectedStateId = form.watch('state')
  const watchedName = watch('communityName')

  useEffect(() => {
    if (watchedName) {
      const newCode = generateSeoUrl(watchedName.trim())
      setValue('slugCode', newCode, { shouldValidate: true })
    }
  }, [watchedName, setValue])

  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const res = await getCountries()
        setCountries(
          res.map((c: any) => ({ label: c.name, value: String(c.id) }))
        )
      } catch {
        toast.error('Failed to load countries.')
      }
    }
    fetchCountries()
  }, [])

  useEffect(() => {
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
        toast.error('Failed to load states.')
      }
    }
    fetchStates()
  }, [selectedCountryId, setValue, form])

  useEffect(() => {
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
        toast.error('Failed to load cities.')
      }
    }
    fetchCities()
  }, [selectedStateId, setValue, form])

  const filteredCountries = countries.filter((c) =>
    c.label.toLowerCase().includes(countrySearch.toLowerCase())
  )
  const filteredStates = states.filter((s) =>
    s.label.toLowerCase().includes(stateSearch.toLowerCase())
  )
  const filteredCities = cities.filter((c) =>
    c.label.toLowerCase().includes(citySearch.toLowerCase())
  )

  useEffect(() => {
    if (!communityId) return

    const loadCommunity = async () => {
      try {
        const res = await getIndividualCommunity(communityId)

        setValue('communityName', res.name || '')
        setValue('status', res.status_id?.toString() || '')
        setValue('startPrice', res.starting_price || '')
        setValue(
          'modelHomes',
          res.modelHomes ? String(res.modelHomes[0].id) : ''
        )
        setValue('description', res.description || '')
        setValue('phoneNumber', res.phone || '')
        setValue('address', res.address || '')
        setValue('region', res.region_id?.toString() || '')
        setValue('latitude', res?.latitude ? String(res.latitude) : null)
        setValue('longitude', res?.latitude ? String(res.longitude) : null)
        setValue('status_c', res.status_c)
        setValue('zip_code', res.zip_code || '')
        setValue('country', res.country_id?.toString() || '')
        setValue('state', '')
        setValue('city', '')
        setValue('communityWebsite', res.page_url || '')
        setValue('nearbyLandmarks', res.nearby_landmarks)

        setValue(
          'sales_agent_id',
          res.sales_agent_id ? String(res.sales_agent_id) : ''
        )

        if (res.country_id) {
          const statesRes = await getStatesByCountry(res.country_id)
          const statesData = statesRes.map((s: any) => ({
            label: s.name,
            value: String(s.id),
          }))
          setStates(statesData)

          if (
            res.state_id &&
            statesData.some((s: any) => s.value === String(res.state_id))
          ) {
            setValue('state', String(res.state_id))

            // Load cities
            const citiesRes = await getCitiesByState(res.state_id)
            const citiesData = citiesRes.map((c: any) => ({
              label: c.name,
              value: String(c.id),
            }))
            setCities(citiesData)

            if (
              res.city_id &&
              citiesData.some((c: any) => c.value === String(res.city_id))
            ) {
              setValue('city', String(res.city_id))
            }
          }
        }

        if (Array.isArray(res.homeDesigns) && res.homeDesigns.length > 0) {
          const homeDesignIds = res.homeDesigns.map((design: any) =>
            String(design.id)
          )

          setValue('homeDesign', homeDesignIds)
        }
      } catch {
        toast.error('Failed to load community data.')
      }
    }

    loadCommunity()
  }, [communityId, setValue])

  const onSubmit = (data: any) => {
    const formData = new FormData()

    formData.append('name', data.communityName)
    formData.append('status_id', data.status)
    formData.append('code', data.slugCode)
    formData.append('starting_price', data.startPrice)
    formData.append('description', data.description)
    formData.append('phone', data.phoneNumber)
    formData.append('address', data.address)
    if (data.city) formData.append('city_id', data.city)
    if (data.country) formData.append('country_id', data.country)
    if (data.state) formData.append('state_id', data.state)
    if (data.zip_code) formData.append('zip_code', data.zip_code)
    formData.append('region_id', data.region)
    formData.append('latitude', data.latitude)
    formData.append('longitude', data.longitude)
    formData.append('nearby_landmarks', data.nearbyLandmarks)
    formData.append('status_c', data.status_c)
    formData.append('page_url', data.communityWebsite)

    if (data.sales_agent_id && data.sales_agent_id != 'null') {
      formData.append('sales_agent_id', data.sales_agent_id)
    }

    if (data.homeDesign && Array.isArray(data.homeDesign)) {
      data.homeDesign.forEach((item: string | Blob, index: any) => {
        formData.append(`home_designs[${index}]`, item)
      })
    }

    if (data.modelHomes) {
      formData.append('model_homes[0]', data.modelHomes)
    }

    if (communityId) formData.append('_method', 'PUT')

    if (communityId) {
      updateCommunity(communityId, formData, 'form-data')
        .then((res: any) => {
          if (res) {
            toast.success('Community Updated Successfully',{ duration: 3000 })
            navigate({ to: `/${identifier}/community` })
          }
        })
        .catch((err: any) => {
          const errorData = err?.response?.data
          if (errorData?.message) {
            toast.error(errorData.message)
          } else {
            toast.error('Something went wrong')
          }
        })
    } else {
      saveCommunity(formData, 'form-data')
        .then((res: any) => {
          if (res) {
            toast.success('Community Added Successfully',{ duration: 3000 })
            navigate({ to: `/${identifier}/community` })
          }
        })
        .catch((err: any) => {
          const errorData = err?.response?.data
          if (errorData?.message) {
            toast.error(errorData.message)
          } else {
            toast.error('Something went wrong')
          }
        })
    }
  }

  useEffect(() => {
    getAllCommunityStatus().then((res: any) => {
      setCommunityStatus(res)
    })

    getAllCommunityModalHome().then((res: any) => {
      setCommunityModalHome([{ id: '0', name: 'Select Model Homes' }, ...res])
    })
    getAllCommunityHomeDesigns().then((res: any) => {
      setCommunityHomeDesign([{ id: '0', name: 'Select Home Designs' }, ...res])
    })
    getAllCommunityRegions().then((res: any) => {
      setCommunityRegion(res)
    })
  }, [])

  const fetchAgents = async () => {
    try {
      const data = await getSalesAgent(searchAgent)
      const formattedOptions = [
        { label: 'Select Sales Agent', value: '0' },
        ...data.map((item: any) => ({
          label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
          value: String(item.id),
        })),
      ]
      setAgents(formattedOptions)
    } catch (error) {
      console.log(error)
    }
  }
  useEffect(() => {
    fetchAgents()
  }, [searchAgent])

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
              <Label>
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
              <Label>
                Price <span className='text-destructive'>*</span>
              </Label>
              <Input
                type='number'
                placeholder='Enter price'
                {...register('startPrice')}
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
                onValueChange={(val) =>
                  setValue('sales_agent_id', val === '0' ? '' : val)
                }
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

                  {agents.map((option) => (
                    <SelectItem key={option.value} value={String(option.value)}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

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
                  <MultiSelectWithLabel
                    label='Home Designs'
                    name='homeDesign'
                    options={communityHomeDesign}
                    value={field.value || []}
                    setValue={setValue}
                  />
                )}
              />
            </div>

            <div className='space-y-2'>
              <Label>Slug</Label>
              <Input
                placeholder='Enter Slug'
                {...register('slugCode')}
                className='font-funnel w-full'
                readOnly
              />
            </div>

            <div className='space-y-2'>
              <Label>
                Community Status <span className='text-destructive'>*</span>
              </Label>

              <Controller
                name='status'
                control={form.control}
                render={({ field }) => (
                  <Select
                    value={field.value || ''}
                    onValueChange={(val) => field.onChange(val)}
                  >
                    <SelectTrigger className='font-funnel mb-0 w-full'>
                      <SelectValue placeholder='Select Status' />
                    </SelectTrigger>
                    <SelectContent>
                      {communityStatus.map((item, index) => (
                        <SelectItem key={index} value={String(item.id)}>
                          {item.status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />

              {form.formState.errors.status && (
                <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />{' '}
                  {form.formState.errors.status.message}
                </p>
              )}
            </div>

            <Controller
              control={form.control}
              name='status_c'
              render={({ field }) => (
                <div className='flex flex-col gap-2'>
                  <label className='text-sm font-medium'>Status</label>
                  <RadioGroup
                    value={field.value === 1 ? 'active' : 'inactive'}
                    onValueChange={(val) =>
                      field.onChange(val === 'active' ? 1 : 0)
                    }
                    className='flex gap-6'
                  >
                    <div className='flex items-center space-x-2'>
                      <RadioGroupItem value='active' className='h-4 w-4' />
                      <span className='text-sm'>Active</span>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <RadioGroupItem value='inactive' className='h-4 w-4' />
                      <span className='text-sm'>Inactive</span>
                    </div>
                  </RadioGroup>
                </div>
              )}
            />
          </div>
        </div>

        {/* Location Details */}
        <div className='space-y-6'>
          <h3 className='text-md mt-5 mb-3 font-semibold text-[#111322]'>
            Location Info
          </h3>
          <Separator />
          <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
            <div className='space-y-2'>
              <Label>Address</Label>
              <Textarea
                placeholder='Enter Site Address'
                {...register('address')}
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
              />
            </div>

            <div className='space-y-2'>
              <Label>
                Region <span className='text-destructive'>*</span>
              </Label>
              <Controller
                name='region'
                control={form.control}
                rules={{ required: 'Region is required' }} // optional if using zod resolver
                render={({ field }) => (
                  <Select
                    value={field.value || ''}
                    onValueChange={(val) => field.onChange(val)}
                  >
                    <SelectTrigger className='font-funnel mb-0 w-full'>
                      <SelectValue placeholder='Select Region' />
                    </SelectTrigger>
                    <SelectContent>
                      {communityRegion.map((item: any) => (
                        <SelectItem key={item.id} value={String(item.id)}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />

              {form.formState.errors.region && (
                <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />{' '}
                  {form.formState.errors.region.message}
                </p>
              )}
            </div>
          </div>

          <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
            <div className='space-y-2'>
              <Label>Phone Number</Label>
              <PhoneInputField
                name='phoneNumber' // map to the same form field
                placeholder='Enter Primary Number'
                value={form.watch('phoneNumber') || ''} // get current value from RHF
                onChange={(val) => form.setValue('phoneNumber', val)} // update RHF
                onCountryCodeChange={(code) =>
                  form.setValue('phone_number_country_code', code)
                }
                required
              />
            </div>

            <div className='space-y-2'>
              <Label>Nearby Landmarks</Label>
              <Input
                placeholder='Enter Nearby Landmarks'
                {...register('nearbyLandmarks')}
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

          <div className='grid grid-cols-1 gap-4 md:grid-cols-1 lg:grid-cols-1'>
            {/*  <Card className="w-full p-4">
               
           <GoogleMap
              latitude={watch("latitude") || 20.5937}
              longitude={watch("longitude") || 78.9629}
              onChange={({ latitude, longitude }) => {
                setValue("latitude", latitude, { shouldValidate: true, shouldDirty: true });
                setValue("longitude", longitude, { shouldValidate: true, shouldDirty: true });
              }}
            />
    

            </Card>*/}
          </div>
        </div>

        {/* Sales & Marketing */}
        <h3 className='text-md mt-5 mb-3 font-semibold text-[#111322]'>
          Sales & Marketing
        </h3>
        <Separator />
        <div className='mt-5 grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
          <div className='space-y-6'>
            <div className='space-y-2'>
              <Label>Community Website</Label>
              <Input
                placeholder='Enter Page URL'
                {...register('communityWebsite')}
                className='w-full'
              />
            </div>
          </div>

          <div className='space-y-6'>
            <div className='space-y-2'>
              <Label>Video</Label>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className='mt-4 space-y-2'>
          <Label>Description</Label>
          <Textarea
            placeholder='Description'
            {...register('description')}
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
            type='submit'
            className='w-full bg-blue-600 hover:bg-blue-700 sm:w-auto'
          >
            Submit
          </Button>
        </div>
      </form>
    </div>
  )
}

export default Form
