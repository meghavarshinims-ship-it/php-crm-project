import { useEffect, useState, useRef } from 'react'
import * as z from 'zod'
import { useForm, Controller, FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AlertCircle } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { countryPhoneRules } from '@/features/employees/add/phoneRules'

import {
  getAllCommunityHomeDesigns,
  getIndividualCommunity,
  saveCommunity,
  updateCommunity,
  getSalesAgent,
  deleteVideo,
} from '@/api/Community'
import { getUserLocation } from '@/api/Employee'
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
  error?: boolean
  onBlurOverride?: (phone: string, isoCode: string, dialCode: string) => void
}

const PhoneInputField: React.FC<PhoneInputFieldProps> = ({
  name,
  placeholder,
  value,
  onChange,
  onCountryCodeChange,
  required = false,
  error = false,
  onBlurOverride,
}) => {
  const [defaultCountry, setDefaultCountry] = useState<string>('in')
  const lastCountryRef = useRef<{ isoCode: string; dialCode: string }>({ isoCode: '', dialCode: '' })

  useEffect(() => {
    const detectUserLocation = async () => {
      try {
        const res = await getUserLocation()
        if (res?.country?.iso_code) {
          setDefaultCountry(String(res.country.iso_code).toLowerCase())
        }
      } catch (error) {
        console.warn('Failed to detect user location', error)
        setDefaultCountry('in')
      }
    }
    detectUserLocation()
  }, [])

  return (
    <PhoneInput
      country={defaultCountry}
      value={value}
      onChange={(_val, data: any, _event) => {
        const isoCode = data?.countryCode || "";
        const dialCode = data?.dialCode || "";
        lastCountryRef.current = { isoCode, dialCode }

        let newPhone = _val;
        if (isoCode) {
          const rules = countryPhoneRules[isoCode.toUpperCase()];
          if (rules) {
            const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules;
            const dialCodeLen = dialCode ? dialCode.length : 0;
            if (_val.length > dialCodeLen + maxDigits) {
              newPhone = _val.substring(0, dialCodeLen + maxDigits);
            }
          }
        }

        if (newPhone !== _val) {
          onChange(_val);
          setTimeout(() => onChange(newPhone), 0);
        } else {
          onChange(newPhone);
        }

        if (onCountryCodeChange) {
          onCountryCodeChange(dialCode || '');
        }
      }}
      onBlur={() => {
        if (onBlurOverride && value) {
          onBlurOverride(value, lastCountryRef.current.isoCode, lastCountryRef.current.dialCode)
        }
      }}
      inputClass={`flex items-center border border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${error ? 'ring-1 ring-destructive border-red-500 focus-visible:ring-red-500/30 focus-within:ring-4' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
      buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
      dropdownClass='overflow-auto top-8 z-[90]'
      containerClass={`w-full relative ${error ? 'rounded-md' : ''}`}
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
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="grid grid-cols-12 gap-6 p-6">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="col-span-12 sm:col-span-6 lg:col-span-4 2xl:col-span-3 flex flex-col gap-2">
            <div className="h-5 w-24 bg-gray-300 rounded animate-pulse"></div>
            <div className="h-10 w-full bg-gray-200 rounded-md animate-pulse"></div>
          </div>
        ))}
        <div className="col-span-12 mt-6 flex justify-end gap-4">
          <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
          <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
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
      { message: "Only video file are allowed" }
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
    .regex(
      /^(?:[1-9]\d*|0)?(?:\.\d{1,2})?$/,
      'Price must be a positive number with up to 2 decimal places'
    )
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
  const { t } = useTranslation()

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
      video_url: '',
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
    formState: { errors, isSubmitting },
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
    if (watchedName != null) {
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
        const [homeDesignRes, countriesRes, communityRelatedRes] = await Promise.all([

          getAllCommunityHomeDesigns(),
          getCountries(),
          getCommunities()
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
    if (!searchAgentChanged) return
    fetchAgents(searchAgent)
  }, [searchAgent])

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

  const onSubmit = async (data: any) => {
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
            toast.success('Community updated successfully', { duration: 3000 })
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
            toast.success('Community added successfully', { duration: 3000 })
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
  // error class helper
  const getErrorClass = <TFieldValues extends Record<string, any>>(
    errors: FieldErrors<TFieldValues>,
    field: keyof TFieldValues
  ) => (errors[field] ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : "");


  return (
    <div className='bg-white px-0 py-4 h-full'>
      <form onSubmit={handleSubmit(onSubmit)} className='w-full'>
        {/* Basic Information */}
        <div className='space-y-6'>
          <h3 className='text-md mb-3 font-semibold text-[#111322]'>
            {t('community.form.aboutCommunity')}
          </h3>
          <Separator className='mb-5' />

          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
            <div className='space-y-2'>
              <Label className='gap-1'>
                {t('community.form.communityName')}<span className='text-destructive'>*</span>
              </Label>
              <Input
                placeholder={t('community.form.enterCommunityName')}
                {...register('communityName')}
                className={` w-full ${getErrorClass(errors, "communityName")}`}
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
                {t('community.form.price')} <span className='text-destructive'>*</span>
              </Label>
              <Input
                type='number'
                placeholder={t('community.form.enterPrice')}
                {...register('startPrice')}
                onKeyDown={(e) => {
                  if (['e', 'E', '+', '-',].includes(e.key)) {
                    e.preventDefault();
                  }
                }}
                className={` w-full ${getErrorClass(errors, "startPrice")}`}
              />

              {errors.startPrice && (
                <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />{' '}
                  {errors.startPrice.message}
                </p>
              )}
            </div>

            <div className='space-y-2'>
              <Label>{t('community.form.salesAgent')}</Label>

              <Select
                value={watch('sales_agent_id')}
                onValueChange={(val) => {
                  setValue('sales_agent_id', val === '0' ? '' : val)

                }}
              >
                <SelectTrigger className=' mb-0 w-full [&>svg]:!text-black [&>svg]:opacity-100'>
                  <SelectValue placeholder={t('community.form.selectSalesAgent')} />
                </SelectTrigger>
                <SelectContent>
                  <div className='p-2'>
                    <input
                      placeholder={t('community.form.searchAgents')}
                      value={searchAgent}
                      onChange={(e) => {
                        setAgentSearch(e.target.value)
                        setSearchAgentChanged(true)
                      }}
                      className='w-full rounded border p-1 text-sm'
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
                      {t('common.noDataFound')}
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label>{t('community.form.contactNumber')}</Label>

              <Controller
                name="phoneNumber"
                control={form.control}
                rules={{ required: t('validation.phoneRequired') }}
                render={({ field, fieldState: { error } }) => (
                  <div>
                    <PhoneInputField
                      {...field}
                      onCountryCodeChange={(code) =>
                        form.setValue('phone_number_country_code', code)
                      }
                      placeholder={t('community.form.enterContactNumber')}
                      required
                      error={!!error?.message}
                      onBlurOverride={(val, iso, dialCode) => {
                        let errorMsg: string | undefined = undefined;
                        if (iso) {
                          const rules = countryPhoneRules[iso.toUpperCase()];
                          if (rules) {
                            const digitsStr = val.substring(dialCode.length);
                            if (Array.isArray(rules)) {
                              if (!rules.includes(digitsStr.length) && digitsStr.length > 0) {
                                errorMsg = t("employee.validation.invalid_phone", {
                                  label: t('community.form.contactNumber').toLowerCase(),
                                  expectedLength: rules.join(" or ")
                                });
                              }
                            } else {
                              if (digitsStr.length !== rules && digitsStr.length > 0) {
                                errorMsg = t("employee.validation.invalid_phone", {
                                  label: t('community.form.contactNumber').toLowerCase(),
                                  expectedLength: rules
                                });
                              }
                            }
                          }
                        }

                        if (errorMsg) {
                          form.setError('phoneNumber', { type: 'manual', message: errorMsg })
                        } else {
                          form.clearErrors('phoneNumber')
                          field.onBlur();
                          form.trigger('phoneNumber')
                        }
                      }}
                    />
                    {error && (
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {error.message}
                      </p>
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
                  <label className='text-sm font-medium'>{t('community.form.status')}</label>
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
                      <span className='text-sm select-none'>{t('common.active')}</span>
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
                      <span className='text-sm select-none'>{t('common.inactive')}</span>
                    </label>
                  </RadioGroup>

                </div>
              )}
            />
          </div>

          <h3 className='text-md mb-3 font-semibold text-[#111322]'>
            {t('community.form.locationInfo')}
          </h3>
          <Separator className='mb-5' />

          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
            <div className='space-y-2'>
              <Label>
                <span>{t('community.form.address')}</span>
                <span>&nbsp;</span>
                <span className="text-xs text-gray-500">
                  ({t('community.form.maxCharacters', { count: 500 })})
                </span>
              </Label>
              <Textarea
                placeholder={t('community.form.enterAddress')}
                {...register('address')}
                maxLength={500}
                className=' w-full'
              />
            </div>

            <div className='space-y-2'>
              <Label>{t('community.form.country')}</Label>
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
                    <SelectTrigger className='mb-0 w-full [&>svg]:!text-black [&>svg]:opacity-100'>
                      <SelectValue placeholder={t('community.form.selectCountry')} />
                    </SelectTrigger>
                    <SelectContent>
                      <div className='sticky top-[-5px] z-10 bg-white px-4 py-2'>
                        <input
                          placeholder={t('common.search')}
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
                          {t('common.noDataFound')}
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* State */}
            <div className='space-y-2'>
              <Label>{t('community.form.state')}</Label>
              <Controller
                name='state'
                control={form.control}
                render={({ field }) => (
                  <Select
                    {...field}
                    //  disabled={!selectedCountryId}
                    onValueChange={(val) => field.onChange(val)}
                  >
                    <SelectTrigger className='mb-0 w-full [&>svg]:!text-black [&>svg]:opacity-100'>
                      <SelectValue placeholder={t('community.form.selectState')} />
                    </SelectTrigger>
                    <SelectContent>
                      <div className='sticky top-[-5px] z-10 bg-white px-4 py-2'>
                        <input
                          placeholder={t('common.search')}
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
                          {t('common.noDataFound')}
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* City */}
            <div className='space-y-2'>
              <Label>{t('community.form.city')}</Label>
              <Controller
                name='city'
                control={form.control}
                render={({ field }) => (
                  <Select
                    {...field}
                    //   disabled={!selectedStateId}
                    onValueChange={(val) => field.onChange(val)}
                  >
                    <SelectTrigger className='mb-0 w-full [&>svg]:!text-black [&>svg]:opacity-100'>
                      <SelectValue placeholder={t('community.form.selectCity')} />
                    </SelectTrigger>
                    <SelectContent>
                      <div className='sticky top-[-5px] z-10 bg-white px-4 py-2'>
                        <input
                          placeholder={t('common.search')}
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
                          {t('common.noDataFound')}
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className='space-y-2'>
              <Label>{t('community.form.zipCode')}</Label>
              <Input
                placeholder={t('community.form.enterZipCode')}
                {...register('zip_code')}
                className=' w-full'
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
                <span>{t('community.form.nearbyLandmarks')}</span>
                <span>&nbsp;</span>
                <span className="text-xs text-gray-500">
                  ({t('community.form.maxCharacters', { count: 150 })})
                </span>
              </Label>
              <Input
                placeholder={t('community.form.enterNearbyLandmarks')}
                {...register('nearbyLandmarks')}
                maxLength={150}
                className=' w-full'
              />
            </div>

            <div className='space-y-2'>
              <Label>{t('community.form.latitude')}</Label>
              <Input
                type='number'
                placeholder={t('community.form.latitudeExample')}
                {...register('latitude')}
                value={watch('latitude') ?? ''}
                onChange={(e) => {
                  preventLeadingSpace(e)
                  const val = e.target.value.trim()
                  setValue('latitude', val === '' ? null : val)
                }}
                className=' w-full'
              />
            </div>

            <div className='space-y-2'>
              <Label>{t('community.form.longitude')}</Label>
              <Input
                type='number'
                placeholder={t('community.form.longitudeExample')}
                {...register('longitude')}
                value={watch('longitude') ?? ''}
                onChange={(e) => {
                  preventLeadingSpace(e)
                  const val = e.target.value.trim()
                  setValue('longitude', val === '' ? null : val)
                }}
                className=' w-full'
              />
            </div>
          </div>

          <div className='space-y-6'>
            <h3 className='text-md mt-7 mb-3 font-semibold text-[#111322]'>
              {t('community.form.communityNeighborhoods')}
            </h3>
            <Separator />
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label>{t('community.form.amenities')}</Label>
                <Input
                  type='text'
                  placeholder={t('community.form.enterAmenities')}
                  {...register('amenities')}
                  className=' w-full'
                />
              </div>
              <div className='space-y-2'>
                <Label>{t('community.form.educationZone')}</Label>
                <Input
                  type='text'
                  placeholder={t('community.form.enterEducationZone')}
                  {...register('educationZone')}
                  className=' w-full'
                />
              </div>
              <div className='space-y-2'>
                <Label>{t('community.form.hospital')}</Label>
                <Input
                  type='text'
                  placeholder={t('community.form.enterHospital')}
                  {...register('hospital')}
                  className=' w-full'
                />
              </div>
              <div className='space-y-2'>
                <Label>{t('community.form.supermarket')}</Label>
                <Input
                  type='text'
                  placeholder={t('community.form.enterSupermarket')}
                  {...register('supermarket')}
                  className=' w-full'
                />
              </div>
              <div className='space-y-2'>
                <Label>{t('community.form.parks')}</Label>
                <Input

                  placeholder={t('community.form.enterParks')}
                  {...register('parks')}
                  className=' w-full'
                />
              </div>
            </div>
          </div>

          <h3 className='text-md mt-5 mb-3 font-semibold text-[#111322]'>
            {t('community.form.salesMarketing')}
          </h3>
          <Separator />

          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
            <div className='space-y-2'>

              <Controller
                control={form.control}
                name='homeDesign'
                render={({ field }) => (
                  <MultiSelect
                    label={t('community.form.homeDesigns')}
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
                    label={t('community.form.nearbyCommunities')}
                    options={communitiesRelated}
                    // normalize to strings so includes() works as expected:
                    value={(field.value || []).map(String)}
                    onChange={(v) => field.onChange(v)}
                  />
                )}
              />
            </div>

            <div className='space-y-2 hidden'>
              <Label>{t('community.form.communityUrl')}</Label>
              <Input
                placeholder={t('community.form.enterSlug')}
                {...register('slugCode')}
                className=' w-full'
                readOnly
              />
            </div>

            <div className='space-y-2'>
              <Label>{t('community.form.communityWebsiteUrl')}</Label>
              <Input
                placeholder={t('community.form.enterCommunityWebsiteUrl')}
                {...register('communityWebsite')}
                className={` w-full ${getErrorClass(errors, "communityWebsite")}`}

              />
              {errors.communityWebsite && (
                <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                  {errors.communityWebsite.message}
                </p>
              )}
            </div>

            <div className='space-y-2'>
              <Label>{t('community.form.uploadVideo')}</Label>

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
                      <Input className='cursor-pointer' type="file" accept="video/*" onChange={handleChange} ref={videoInputRef} />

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
                            <DialogTitle>{t('community.form.deleteVideo')}</DialogTitle>
                          </DialogHeader>

                          <p className="text-sm text-muted-foreground">
                            {t('community.form.confirmDeleteVideo')}
                          </p>

                          <DialogFooter className="mt-4">
                            <Button variant="outline" onClick={() => setOpen(false)}>
                              {t('common.cancel')}
                            </Button>
                            <Button variant="destructive" onClick={handleDeleteConfirm} disabled={loading}>
                              {loading ? t('common.deleting') : t('common.delete')}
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
            <span>{t('community.form.description')}</span>
            <span>&nbsp;</span>
            <span className="text-xs text-gray-500">
              ({t('community.form.maxCharactersRange', { min: 1500, max: 2000 })})
            </span>
          </Label>
          <Textarea
            placeholder={t('community.form.description')}
            {...register('description')}
            maxLength={1000}
            className=' w-full'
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
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
          >
            {(isSubmitting)
              ? (communityId ? t('common.updating') : t('common.submitting'))
              : (communityId ? t('common.update') : t('common.submit'))}
          </Button>

        </div>
      </form>
    </div>
  )
}

export default Form
