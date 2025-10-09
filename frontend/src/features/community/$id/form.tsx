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
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import { Command, CommandGroup, CommandItem } from "@/components/ui/command"
import { X } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"


import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover"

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

interface PhoneInputFieldProps {
  name: string
  // label: string;
  placeholder?: string
  value: string
  onChange: (value: string) => void
  onCountryCodeChange?: (code: string) => void
  required?: boolean
}


interface MultiSelectProps {
  label: string
  options: Option[]
  value: string[]             // <-- controlled value from parent
  onChange: (value: string[]) => void // <-- like setValue(fieldName, newValue)
  required?: boolean
}




const MultiSelect = ({
  label,
  options,
  value = [],
  onChange,
  required = false,
}: MultiSelectProps) => {
  const toggleOption = (id: string) => {
    const next = value.includes(id)
      ? value.filter((v) => v !== id)
      : [...value, id]
    onChange(next)
  }

  const removeItem = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation()
    e?.preventDefault()
    onChange(value.filter((v) => v !== id))
  }

  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </Label>

      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            className="w-full justify-start flex-wrap gap-2 h-auto min-h-[2.5rem]"
          >
            {value.length > 0 ? (
              value.map((id) => {
                const opt = options.find((o) => String(o.id) === id)
                return (
                  <span
                    key={id}
                    className="flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-sm text-blue-800"
                  >
                    {opt?.name}
                    <button
                      type="button"
                      onClick={(e) => removeItem(id, e)}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="ml-1 text-blue-600 hover:text-blue-800"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )
              })
            ) : (
              <span className="text-muted-foreground/70">
                Select {label}
              </span>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
          <Command>
            <CommandGroup>
              {options.map((opt) => {
                const id = String(opt.id)
                const selected = value.includes(id)
                return (
                  <CommandItem
                    key={id}
                    onSelect={() => toggleOption(id)}
                    className="flex items-center gap-2"
                  >
                    <Checkbox
                      checked={selected}
                      onCheckedChange={() => toggleOption(id)}
                      className="h-4 w-4"
                    />
                    <span>{opt.name}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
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

const FormSkeleton = () => {
    return (
        <Card className="w-full rounded-xl shadow-sm bg-white">
            <CardContent className="p-6 space-y-6">
                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div className="flex justify-end mt-4">
                    <Skeleton className="h-10 w-24 rounded-md" />
                    <Skeleton className="h-10 w-24 rounded-md ml-4" />
                </div>
            </CardContent>
        </Card>
    );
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

   video: z
    .any()
    .optional() // makes it optional
    .refine(
      (files) =>
        !files || (files[0] && files[0].type.startsWith("video/")),
      "Only video files are allowed"
    ),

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
      status_c: 1,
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
        video: null,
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
  const [communityModalHome, setCommunityModalHome] = useState<Option[]>([])
  const [communityHomeDesign, setCommunityHomeDesign] = useState<Option[]>([])
  const [agents, setAgents] = useState<OptionStatus[]>([])
  const [searchAgent, setAgentSearch] = useState('')
  const selectedCountryId = form.watch('country')
  const selectedStateId = form.watch('state')
  const watchedName = watch('communityName')
  const [isPopulating, setIsPopulating] = useState(false)
  const [initialStateId, setInitialStateId] = useState<string | null>(null)
  const [initialCityId, setInitialCityId] = useState<string | null>(null)
  const [loadingStatic, setLoadingStatic] = useState(true);


  useEffect(() => {
    if (watchedName) {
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
      const [

        modalHomeRes,
        homeDesignRes,
        countriesRes
      ] = await Promise.all([
     
        getAllCommunityModalHome(),
        getAllCommunityHomeDesigns(),
        getAllCommunityRegions(),
        getCountries()
      ])

    
      setCommunityModalHome([{ id: '0', name: 'Select Model Homes' }, ...modalHomeRes])
      setCommunityHomeDesign(homeDesignRes)
   
      setCountries(countriesRes.map((c: any) => ({ label: c.name, value: String(c.id) })))

      await fetchAgents(searchAgent || '')

      if (communityId) {
        await loadCommunityData()
      } else {
        setLoadingStatic(false);
      }
    } catch (error) {
      console.error('Error loading initial data:', error)
      toast.error('Failed to load initial data.')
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
    setValue('modelHomes', res.modelHomes?.[0]?.id ? String(res.modelHomes[0].id) : '')
    setValue('description', res.description || '')
    setValue('phoneNumber', res.phone || '')
    setValue('address', res.address || '')
    setValue('latitude', res.latitude?.toString() || '')
    setValue('longitude', res.longitude?.toString() || '')
    setValue('zip_code', res.zip_code || '')
    setValue('communityWebsite', res.page_url || '')
    setValue('nearbyLandmarks', res.nearby_landmarks || '')
    setValue('sales_agent_id', res.sales_agent_id ? String(res.sales_agent_id) : '')
    setValue("country", res.country_id?.toString())
    if (res.state_id) setInitialStateId(String(res.state_id))
    if (res.city_id) setInitialCityId(String(res.city_id))

    
    if (res.country_id) {
      const statesRes = await getStatesByCountry(res.country_id)
      const statesData = statesRes.map((s:any) => ({
        label: s.name,
        value: String(s.id),
      }))
      setStates(statesData)

      // Only load cities if a valid state exists
      if (res.state_id && statesData.some((s:any) => s.value === String(res.state_id))) {
        const citiesRes = await getCitiesByState(res.state_id)
        const citiesData = citiesRes.map((c:any) => ({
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
      setValue('homeDesign', res.homeDesigns.map((d: any) => String(d.id)))
    }
  } catch (error) {
    toast.error('Failed to load community data.')
  } finally {
    setIsPopulating(false)
     setLoadingStatic(false);
  }
}


useEffect(() => {
  if (isPopulating) return
  fetchAgents(searchAgent || '')
}, [searchAgent])

useEffect(() => {
  if (states.length && initialStateId) {
    const validState = states.find((s) => s.value === initialStateId)
    if (validState) setValue("state", initialStateId)
  }
}, [states, initialStateId, setValue])

useEffect(() => {
  if (cities.length && initialCityId) {
    const validCity = cities.find((c) => c.value === initialCityId)
    if (validCity) setValue("city", initialCityId)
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
      const statesData = res.map((s: any) => ({ label: s.name, value: String(s.id) }))
      setStates(statesData)

      const currentState = form.getValues('state')
      if (currentState && !statesData.some((s: any) => s.value === currentState)) {
        setValue('state', '')
        setValue('city', '')
        setCities([])
      }
    } catch {
      toast.error('Failed to load states.')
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
      const citiesData = res.map((c: any) => ({ label: c.name, value: String(c.id) }))
      setCities(citiesData)

      const currentCity = form.getValues('city')
      if (currentCity && !citiesData.some((c:any) => c.value === currentCity)) {
        setValue('city', '')
      }
    } catch {
      toast.error('Failed to load cities.')
    }
  }

  fetchCities()
}, [selectedStateId, form, setValue, isPopulating])

// ---------- FILTERED LISTS ----------
const filteredCountries = countries.filter(c =>
  c.label.toLowerCase().includes(countrySearch.toLowerCase())
)
const filteredStates = states.filter(s =>
  s.label.toLowerCase().includes(stateSearch.toLowerCase())
)
const filteredCities = cities.filter(c =>
  c.label.toLowerCase().includes(citySearch.toLowerCase())
)



  const onSubmit = (data: any) => {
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

    if (data.sales_agent_id && data.sales_agent_id != 'null') {
      formData.append('sales_agent_id', data.sales_agent_id)
    }

    if (data.homeDesign && Array.isArray(data.homeDesign)) {
      data.homeDesign.forEach((item: string | Blob, index: any) => {
        formData.append(`home_designs[${index}]`, item)
      })
    }

    if (data.modelHomes) {
      formData.append('model_homes[0]', data.modelHomes )
    } else {
      formData.append('model_homes[]', '')
    }

    if(data.video) formData.append('video_url',data.video?.[0])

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




 if (loadingStatic) return <FormSkeleton/>;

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
                  {agents.length > 1 ? ( agents.map((option) => (
                    <SelectItem key={option.value} value={String(option.value)}>
                      {option.label}
                    </SelectItem>
                  )) ): (
                    <div className='text-muted-foreground px-4 py-2 text-sm'>
                          No data found
                        </div>
                  )}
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
              {/*<Controller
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
                )
              />*/ }
        <Controller
  control={form.control}
  name="homeDesign"
  render={({ field }) => (
    <MultiSelect
      label="Home Designs"
      options={communityHomeDesign}
      // normalize to strings so includes() works as expected:
      value={(field.value || []).map(String)}
      onChange={(v) => field.onChange(v)}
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
              <Label>Contact Number</Label>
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
              <Label>Nearby Landmarks</Label>
              <Input
                placeholder='Enter Nearby Landmarks'
                {...register('nearbyLandmarks')}
                className='font-funnel w-full'
              />
            </div>

           
          </div>

          <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
           

            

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
              <Label>Upload Video</Label>
             
                 <Controller
              name="video"
              control={form.control}
              render={({ field }) => (
                <>
                  <Input
                    id="video"
                    type="file"
                    accept="video/*"
                    onChange={(e) => field.onChange(e.target.files)}
                  />
                </>
              )}
            />

           {form.formState.errors.video?.message && (
            <p className="text-destructive mt-1 flex items-center gap-1 text-xs">
              <AlertCircle className="h-4 w-4" />
              {String(form.formState.errors.video?.message || '')}
            </p>
          )}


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
