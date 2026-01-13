import React, { useState, useRef, ChangeEvent, useEffect } from 'react'
import { AxiosError } from 'axios'
import {
  useForm,
  FieldError,
  useFormContext,
  Controller,
  RegisterOptions,
} from 'react-hook-form'
import { useNavigate } from '@tanstack/react-router'
import { useParams } from '@tanstack/react-router'
import type { Option } from '@/types/api'
// import { CheckboxField } from '../form/CheckboxField'
import { Contact } from '@/types/contact'
import { AlertCircle, Loader2, Upload } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { 
  // getEmployees, 
  getSources, getSourcesById } from '@/api/Opportunity'
import { useTranslation } from "react-i18next"
// import { useContacts } from '@/hooks/useContact'
import {
  getCountries,
  getStatesByCountry,
  getCitiesByState,
  getPriceRanges,
  createContact,
  // getCommunities,
  // getRegions,
  // getTags,
  // getHomeDesigns,
  // getRealtors,
  getRelationships,
} from '@/api/contact'
import { usePermissionStore } from '@/stores/permissionStore'
import { toast } from '@/lib/toast-utils'
// import { useAuth } from '@/context/AuthContext'
import { Avatar, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { Separator } from '@/components/ui/separator'
import { InputField } from '../form/InputField'
// import { MultiSelectField } from '../form/Multiselect'
import { SearchableSelectField } from '../form/SearchableSelectField'
// import { TagMultiSelectField } from '@/components/TagMultiSelect'
import { getUserLocation } from '@/api/Employee'
import { DatePickerDOB } from '../components/datePickerContact'
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import { Label } from '@/components/ui/label'
import { SourceSearch } from '@/components/searchable-dropdowns/source-search'
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search'


interface PhoneInputFieldProps {
  name: string
  label: string
  placeholder?: string
  onCountryCodeChange?: (countryCode: string) => void
  required?: boolean
  rules?: RegisterOptions
}

export const PhoneInputField: React.FC<PhoneInputFieldProps> = ({
  name,
  label,
  placeholder,
  onCountryCodeChange,
  required = false,
  rules,
}) => {
  const { control } = useFormContext()
  const [defaultCountry, setDefaultCountry] = useState<string>('in')
  const { t } = useTranslation()

  // Detect user's country from IP first
  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const resp = await fetch('https://ipinfo.io/json?token=168765ae763d56')
        const data = await resp.json()
        if (data?.country) {
          const detected = String(data.country).toLowerCase()
          setDefaultCountry(detected || 'in')
          if (data?.country_calling_code) {
            const dial = String(data.country_calling_code).replace('+', '')
            onCountryCodeChange?.(dial)
          }
        }
      } catch {
        console.warn('IP-based detection failed, falling back to server location')
      }
    }
    detectUserCountry()
  }, [])

  // Fallback: getUserLocation from backend if available
  useEffect(() => {
    getUserLocation().then((res) => {
      if (res?.country?.phone_code) {
        onCountryCodeChange?.(String(res.country.phone_code))
      }
      if (res?.country?.iso2) {
        setDefaultCountry(res.country.iso2.toLowerCase())
      }
    })
  }, [])

  return (
    <div className='relative w-full gap-2'>
      <div className='flex items-center'>
        <label className='mb-2 text-sm font-semibold text-black'>{label}</label>
        {required && <span className='text-destructive'> *</span>}
      </div>
      <Controller
        control={control}
        name={name}
        rules={rules || {
          required: required ? t('common.phone_no_required') : false,
          validate: (value) => {
            if (!value) return true // skip if optional
            const phoneRegex = /^[0-9]{9,15}$/ // allows 9 to 15 digits
            return (
              phoneRegex.test(value.replace(/\D/g, '')) ||
              t('common.invalid_phone_number')
            )
          },
        }}
        render={({ field, fieldState }) => (
          <>
            <div>
              <PhoneInput
                country={defaultCountry}
                value={field.value || ''}
                onChange={(phone: string, data: any) => {
                  field.onChange(phone)
                  if (data?.dialCode) {
                    onCountryCodeChange?.(data.dialCode)
                  }
                }}
                inputClass='flex items-center border border-gray-300   rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90'
                buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
                dropdownClass='overflow-auto top-8'
                inputStyle={{ width: '100% !important' }}
                containerClass='w-full'
                containerStyle={{ width: '100%' }}
                inputProps={{
                  name,
                  placeholder,
                  autoFocus: false,
                }}
                enableSearch
              />
            </div>
            {fieldState.error && (
              <div className='text-destructive absolute bottom-[-20px] flex items-center gap-1 text-[12px]'>
                <AlertCircle className='h-4 w-4' />
                <span>{fieldState.error.message}</span>
              </div>
            )}
          </>
        )}
      />
    </div>
  )
}
// type Employee = {
//   id: number
//   username: string
//   employee_id: string
// }

function AddContact(): React.ReactElement {
  //   const { identifier } = useParams({ strict: false })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profileImage, setProfileImage] = useState<string>(
    '/images/formAvatar.png'
  )
  const [hasCustomImage, setHasCustomImage] = useState<boolean>(false)
  // const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  // const [passwordError, setPasswordError] = useState<string | null>(null)
  // const [openDropdown, setOpenDropdown] = useState<keyof Contact | null>(null)

  // const [countries, setCountries] = useState([]);
  // const [states, setStates] = useState([]);
  const [cities, setCities] = useState([])
  const [countries, setCountries] = useState<
    { label: string; value: string }[]
  >([])
  const [allStates, setAllStates] = useState<
    { label: string; value: string }[]
  >([])
  // const [allCities, setAllCities] = useState<(Option & { stateId?: number })[]>([]);

  const [selectedCountryId, setSelectedCountryId] = useState<number | null>(
    null
  )
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null)

  const [priceRanges, setPriceRanges] = useState<
    { label: string; value: string }[]
  >([])
  // const [communitiesOptions, setCommunitiesOptions] = useState<{ label: string; value: string }[]>([])
  // const [regionsOptions, setRegionsOptions] = useState<{ label: string; value: string }[]>([])
  // const [tagsOptions, setTagsOptions] = useState<
  //   { label: string; value: string }[]
  // >([])
  // const [homeDesignOptions, setHomeDesignOptions] = useState<{ label: string; value: string }[]>([])
  // const [realtorOptions, setRealtorOptions] = useState<{ label: string; value: string }[]>([])
  const [relationshipOptions, setRelationshipOptions] = useState<
    { value: string; label: string }[]
  >([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCitiesLoading, setIsCitiesLoading] = useState(false)
  const [isStateLoading, setIsStateLoading] = useState(false)
  // const [employees, setEmployees] = useState<Employee[]>([])
  const permission = usePermissionStore((state) => state.industryType)
  const [sources, setSources] = useState([])
  // const { t } = useTranslation()
  const [country, setCountry] = useState<string | null>(null)
  const { t, i18n } = useTranslation()

  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  // const [showPreferredFields, setShowPreferredFields] = useState<boolean>(false)
  // const priorityOptions = [
  //   { label: 'A - High', value: 'A-HIGH' },
  //   { label: 'B - Medium', value: 'B-MEDIUM' },
  //   { label: 'C - Low', value: 'C-LOW' },
  // ]

  const fetchSources = async () => {
    const data = await getSources(i18n.language)
    setSources(data)
  }

  // const fetchTags = async () => {
  //   const data = await getTags({}, i18n.language)
  //   setTagsOptions(data.map((tag: any) => ({ label: tag.name, value: tag.id })))
  // }

  useEffect(() => {
    fetchSources();
    // fetchTags();
  }, [i18n.language])


  // const statusOptions = [
  //   { label: "Protect", value: "PROTECT" },
  //   { label: "UnProtect", value: "UNPROTECT" },
  // ]

  // const { data: contacts, isLoading, error } = useContacts()
  // useEffect(() => {
  //     if (contacts) {
  //       console.log('Fetched contacts:', contacts)
  //     }
  //   }, [contacts])

  // if (isLoading) return <div>Loading...</div>
  // if (error) return <div>Error fetching contacts: {error.message}</div>

  const form = useForm<Contact>({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      nickName: '',
      gender: '',
      personalNumber: '',
      homePhone: '',
      phone_number_country_code: '',
      home_phone_number_country_code: '',
      password: '',
      address: '',
      // officeNo: '',
      country: '',
      state: '',
      city: '',
      zipCode: '',
      dob: "",
      preferredCommunities: [],
      preferredRegion: [],
      preferredHomeDesign: [],
      priceRange: '',
      tag: [],
      preferredCities: [],
      financialFit: false,
      secondaryFirstName: '',
      secondaryLastName: '',
      secondaryEmail: '',
      secondaryPhone: '',
      secondaryRelationship: '',
      realtorFirstName: '',
      realtorLastName: '',
      realtorEmail: '',
      realtorPhone: '',
      realtor: '',
      brokerage: '',
      comment: '',
      profilePicture: null,
      isPreferredRealtor: false,
      SellThrough: false,
      LeaseThrough: false,
      // status: '',
      priority: '',
      owner_id: '',
      followers: [],
      contactSource: '',
      source_id: '',
      source: '',
      source_url: '',
    },
    mode: 'onChange',
    reValidateMode: 'onChange',
  })
  // const { user } = useAuth()
  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      form.setError('profilePicture', {
        message: t("common.invalid_image"),
      })
      return
    }

    // if (file.size > 2 * 1024 * 1024) {
    //   form.setError('profilePicture', { message: 'File must be under 2MB' })
    //   return
    // }

    const img = new Image()
    img.onload = (): void => {
      // const { width, height } = img

      // if (width > 512 || height > 512) {
      //   form.setError('profilePicture', {
      //     message: 'Image dimensions must not exceed 512×512 pixels',
      //   })
      //   return
      // }

      form.clearErrors('profilePicture')
      form.setValue('profilePicture', file)
      setProfileImage(URL.createObjectURL(file))
      setHasCustomImage(true)
    }

    img.onerror = (): void => {
      form.setError('profilePicture', { message: 'Invalid image file' })
    }

    img.src = URL.createObjectURL(file)
  }

  const removeProfilePicture = (): void => {
    form.setValue('profilePicture', null)
    form.clearErrors('profilePicture')
    setProfileImage('/images/formAvatar.png')
    setHasCustomImage(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }
  // Dynamic: States by Country
  useEffect(() => {
    if (!selectedCountryId) {
      setAllStates([]) // Clear states if no country selected
      return
    }
    const fetchStates = async () => {
      try {
        setIsStateLoading(true)
        const res = await getStatesByCountry(selectedCountryId, i18n.language)
        setAllStates(
          res.map((s: Option) => ({ label: s.name, value: String(s.id) }))
        )
        // setCities([]); // Clear cities if country changes
      } catch (err) {
        console.error('Failed to load states:', err)
      } finally {
        setIsStateLoading(false)
      }
    }
    fetchStates()
  }, [selectedCountryId, i18n.language])

  // Dynamic: Cities by State
  useEffect(() => {
    if (!selectedStateId) return
    const fetchCities = async () => {
      try {
        setIsCitiesLoading(true)
        const res = await getCitiesByState(selectedStateId, i18n.language)
        setCities(
          res.map((c: Option) => ({ label: c.name, value: String(c.id) }))
        )
      } catch (err) {
        console.error('Failed to load cities:', err)
        setCities([])
      } finally {
        setIsCitiesLoading(false)
      }
    }
    fetchCities()
  }, [selectedStateId, i18n.language])

  useEffect(() => {
    form.register('profilePicture')
  }, [form])

  useEffect(() => {
    // async function fetchEmployees() {
    //   try {
    //     const data = await getEmployees(i18n.language)
    //     setEmployees(data)

    //     if (data && data.length > 0 && !form.getValues('owner_id')) {
    //       form.setValue(
    //         'owner_id',
    //         permission !== 'homeBuilder'
    //           ? String(user?.id)
    //           : data[0].id.toString(),
    //         {
    //           shouldValidate: true,
    //           shouldDirty: true,
    //         }
    //       )
    //     }
    //   } catch (error) {
    //     console.error('Failed to fetch employees', error)
    //   }
    // }
    const fetchStaticOptions = async () => {
      try {
        const [
          countriesRes,
          // statesRes,
          priceRangeRes,
          // communitiesRes,
          // regionsRes,
          // tagsRes,
          // homeDesignsRes,
          // realtorsRes,
          relationshipsRes,
        ] = await Promise.all([
          getCountries(i18n.language),
          // getStatesByCountry(1),
          getPriceRanges(),
          // getCommunities(),
          // getRegions(),
          // getTags({}, i18n.language),
          // getHomeDesigns(),
          // getRealtors(),
          getRelationships(i18n.language),
        ])
        setCountries(
          countriesRes.map((c: Option) => ({
            label: c.name,
            value: String(c.id),
          }))
        )
        // setAllStates(statesRes.map((s: Option) => ({ label: s.name, value: String(s.id), countryId: s.countryId })));
        setPriceRanges(
          priceRangeRes.map((p: Option) => ({
            label: p.range || '',
            value: String(p.id),
          }))
        )
        // setCommunitiesOptions(communitiesRes.map((c: Option) => ({ label: c.name, value: String(c.id) })));
        // setRegionsOptions(regionsRes.map((r: Option) => ({ label: r.name, value: String(r.id) })));
        // setTagsOptions(
        //   tagsRes.map((t: Option) => ({ label: t.name, value: String(t.id) }))
        // )
        // setHomeDesignOptions(homeDesignsRes.map((d: Option) => ({ label: d.name, value: String(d.id) })));
        // setRealtorOptions(realtorsRes.map((r: Option) => ({ label: r.name, value: String(r.id) })));
        // setRelationshipOptions(
        //   relationshipsRes.map((rel: string) => ({ label: rel, value: rel }))
        // )
        const options: any = Object.entries(relationshipsRes).map(
          ([key, value]) => ({
            label: value,
            value: key,
          })
        );

        setRelationshipOptions(options);


      } catch (err) {
        console.error('Failed to load form options:', err)
      }
    }
    fetchStaticOptions()
    // fetchEmployees()
  }, [i18n.language])

  // useEffect(() => {
  //   if (employees.length > 0 && !form.getValues('owner_id')) {
  //     form.setValue(
  //       'owner_id',
  //       permission !== 'homeBuilder'
  //         ? String(user?.id)
  //         : employees[0].id.toString(),
  //       {
  //         shouldValidate: true,
  //         shouldDirty: true,
  //       }
  //     )
  //   }
  // }, [employees, form])

  // const formatPhone = (phone: string): string => {
  //   return `(${phone.slice(0, 3)}) ${phone.slice(3, 6)}-${phone.slice(6)}`
  // }

  const onSubmit = async (data: Contact): Promise<void> => {
    setIsSubmitting(true)
    try {
      const formData = new FormData()
      if (data.firstName) formData.append('first_name', data.firstName)
      if (data.lastName) formData.append('last_name', data.lastName)
      if (data.gender) formData.append('gender', data.gender.toUpperCase())
      if (data.nickName) formData.append('nick_name', data.nickName)
      if (data.email) formData.append('email', data.email)
      // if (data.personalNumber) formData.append('phone_no', formatPhone(data.personalNumber));
      // if (data.homePhone) formData.append('home_phone_no', formatPhone(data.homePhone));
      if (data.personalNumber) formData.append('phone_no', data.personalNumber)
      if (data.phone_number_country_code)
        formData.append(
          'phone_number_country_code',
          data.phone_number_country_code
        )

      if (data.homePhone) formData.append('home_phone_no', data.homePhone)
      if (data.home_phone_number_country_code)
        formData.append(
          'home_phone_number_country_code',
          data.home_phone_number_country_code
        )
      // if (data.officeNo) formData.append('office_no', data.officeNo);
      if (data.address) formData.append('address', data.address)
      if (data.zipCode) formData.append('zip_code', data.zipCode)
      if (data.city) formData.append('city_id', data.city)
      if (data.state) formData.append('state_id', data.state)
      if (data.dob) formData.append('dob', data.dob)
      if (selectedCountryId)
        formData.append('country_id', selectedCountryId.toString())
      if (data.priceRange)
        formData.append('price_range_id', data.priceRange.toString())

      formData.append('financial_fit', data.financialFit ? '1' : '0')

      // if (data.status) formData.append('status', data.status);
      if (data.priority) formData.append('priority', data.priority)
      formData.append('is_email_verified', '1')
      formData.append('is_business_email_verified', '1')
      if (data.owner_id) formData.append('owner_id', data.owner_id)
      if (Array.isArray(data.followers)) {
        data.followers.forEach((followerId) =>
          formData.append('followers[]', followerId.toString())
        )
      }

      // if (data.password) formData.append('password', data.password);

      // formData.append('password', data.password)

      // Secondary Contact
      if (data.secondaryFirstName)
        formData.append('secondary_contacts[first_name]', data.secondaryFirstName)
      if (data.secondaryLastName)
        formData.append('secondary_contacts[last_name]', data.secondaryLastName)
      if (data.secondaryEmail)
        formData.append('secondary_contacts[email]', data.secondaryEmail)
      if (data.secondaryPhone)
        formData.append('secondary_contacts[mobile_no]', data.secondaryPhone)
      if (data.secondaryRelationship)
        formData.append(
          'secondary_contacts[relationship]',
          data.secondaryRelationship
        )

      if (data.contactSource) {
        formData.append('source', data.source)
        formData.append('source_id', data.contactSource)
      }

      // Realtor Info
      // formData.append('realtorInfo[first_name]', data.realtorFirstName)
      // formData.append('realtorInfo[last_name]', data.realtorLastName)
      // formData.append('realtorInfo[email]', data.realtorEmail)
      // formData.append('realtorInfo[phone_no]', data.realtorPhone)
      // formData.append('realtorInfo[is_preferred_realtor]', data.isPreferredRealtor ? '1' : '0')
      // formData.append('realtorInfo[comment]', data.comment)
      // formData.append('realtorInfo[brokerage]', data.brokerage)
      // formData.append('realtorInfo[realtor_id]', data.realtor)

      // Optional: Loop through arrays if backend expects them
      data.preferredCities.forEach((id) => {
        formData.append('cities[]', id)
      })

      // data.tag.forEach(id => {
      //   formData.append('tags[]', id)
      // })

      if (Array.isArray(data.tag) && data.tag.length) {
        data.tag.forEach((id) => formData.append('tags[]', id))
      }
      // data.preferredCommunities.forEach(id => {
      //   formData.append('communities[]', id)
      // })
      // data.preferredRegion.forEach(id => {
      //   formData.append('regions[]', id)
      // })
      // data.preferredHomeDesign.forEach(id => {
      //   formData.append('homeDesigns[]', id)
      // })

      formData.append('sell_through', data.SellThrough ? '1' : '0')
      formData.append('lease_through', data.LeaseThrough ? '1' : '0')

      const file = data.profilePicture
      if (file) {
        formData.append('profile_picture', data.profilePicture as File)
      }

      await createContact(formData)
      toast.success(t('common.contact_created_success'), { duration: 3000 })
      setIsSubmitting(false)
      form.reset()
      navigate({ to: `/${identifier}/contacts/` })
    } catch (error) {
      const err = error as AxiosError<any>
      console.error('Form submission failed:', err)

      const responseMessage =
        err.response?.data?.message ||
        t('common.something_went_wrong_submit')
      const fieldErrors = err.response?.data?.errors

      if (fieldErrors && typeof fieldErrors === 'object') {
        const messages = Object.values(fieldErrors)
          .flat()
          .filter((msg): msg is string => typeof msg === 'string')

        if (messages.length > 0) {
          messages.forEach((msg) => toast.error(`${msg}`, { duration: 3000 }))
        } else {
          toast.error(`${responseMessage}`, { duration: 3000 })
        }
      } else {
        toast.error(`${responseMessage}`, { duration: 3000 })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // const employeeOptions: { label: string; value: string }[] = employees.map(
  //   (emp) => ({
  //     label: `${emp.username}`,
  //     value: emp.id.toString(),
  //   })
  // )

  const CustomFormMessage = ({
    error,
    isFileUpload = false,
  }: {
    error?: FieldError
    isFileUpload?: boolean
  }): React.ReactElement | null => {
    if (!error) return null

    return (
      <div
        className={`text-destructive flex justify-center items-center gap-1 text-sm ${isFileUpload ? 'absolute top-19 bottom-[-40px] text-[12px] w-max' : 'absolute bottom-[-23px] w-max'}`}
      >
        <AlertCircle className='h-4 w-4' />
        <span>{error.message}</span>
      </div>
    )
  }

  // const handleTogglePasswordVisibility = (): void => {
  //   setIsPasswordVisible(prev => !prev)
  // }

  // const handlePasswordChange = (
  //   e: React.ChangeEvent<HTMLInputElement>,
  //   field: ControllerRenderProps<Contact, "password">
  // ): void => {
  //   const value = e.target.value.replace(/\s/g, '')
  //   field.onChange(value)

  //   form.clearErrors('password')

  //   if (value === '') {
  //     setPasswordError('Password is required')
  //   } else if (!/[A-Z]/.test(value)) {
  //     setPasswordError('Needs 1 uppercase letter')
  //   } else if (!/[!@#$%^&*]/.test(value)) {
  //     setPasswordError('Needs 1 special character.')
  //   } else if (!/\d/.test(value)) {
  //     setPasswordError('Needs 1 number.')
  //   } else if (value.length < 8) {
  //     setPasswordError('Min 8 characters.')
  //   } else {
  //     setPasswordError(null)
  //   }
  // }

  const handleInputTrim = (value: string): string => {
    const trimmedValue = value.replace(/^\s+/, '')

    if (trimmedValue.length > 0) {
      return value.replace(/^\s+/, '')
    }

    return trimmedValue
  }

  const { contactSource } = form.watch()


  console.log('@contactSource', contactSource)
  console.log(sources)

  useEffect(() => {
    getUserLocation().then((res) => {
      setCountry(res.country.name);
      setSelectedCountryId(res?.country?.id)
    })
  }, [])



  // Re-validate form when language changes to update error messages
  useEffect(() => {
    if (form.formState.errors && Object.keys(form.formState.errors).length > 0) {
      form.trigger() // Re-validate all fields to update error messages
    }
  }, [i18n.language, form])

  const emailValue = form.watch('email')
  const phoneValue = form.watch('personalNumber')

  useEffect(() => {
    if (form.formState.isSubmitted) {
      form.trigger(['email', 'personalNumber'])
    }
  }, [emailValue, phoneValue, form])

  return (
    <>
      {isSubmitting && (
        <div className='bg-opacity-60 fixed inset-0 z-50 flex flex-col items-center justify-center bg-white'>
          <div className='h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
          <p className='mt-2 text-sm text-gray-600'>
            {t("contact.add_contact_form.submitting")}
          </p>
        </div>
      )}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className='ctl-block-border space-y-6 rounded-md bg-white p-4'>
            <section>
              <h1 className='mb-2 text-lg font-semibold'>{t("contact.add_contact_form.primary_contact")}</h1>
              <Separator className='mb-4' />
              <div className='grid grid-cols-1 gap-4 lg:gap-6 md:grid-cols-3 lg:grid-cols-3 items-start'>
                <div className='flex flex-col items-center gap-4 text-center sm:flex-col sm:text-center md:col-span-1 md:flex-row md:text-left lg:col-span-1 lg:h-16 lg:text-left'>
                  <Avatar className='h-16 w-16'>
                    <AvatarImage src={profileImage} alt='Profile left' />
                  </Avatar>
                  <div className='relative'>
                    <p className='mb-2 text-xs font-semibold'>{t("contact.add_contact_form.profile_picture")}</p>
                    {/* <p className='text-muted-foreground text-xs xl:whitespace-nowrap'>
                      Image size should be 512×512px
                    </p> */}
                    {/* <p className='text-muted-foreground mb-1 text-xs xl:whitespace-nowrap'>
                      No bigger than 2MB
                    </p> */}
                    <div className='flex items-center justify-center gap-2 sm:justify-center md:justify-start lg:justify-start'>
                      {!hasCustomImage && (
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload className='mr-1 h-4 w-4' />
                          {t("contact.add_contact_form.upload")}
                        </Button>
                      )}
                      {hasCustomImage && (
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          onClick={removeProfilePicture}
                        >
                          {t("contact.add_contact_form.remove")}
                        </Button>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type='file'
                      accept='image/jpeg,image/png'
                      onChange={handleFileUpload}
                      className='hidden'
                    />
                    {form.formState.errors.profilePicture && (
                      <CustomFormMessage
                        error={form.formState.errors.profilePicture}
                        isFileUpload={true}
                      />
                    )}
                  </div>
                </div>
                <InputField
                  name='firstName'
                  label={t("contact.add_contact_form.first_name")}
                  placeholder={t("contact.add_contact_form.placeholder_first_name")}
                  form={form}
                  rules={{
                    required: {
                      value: true,
                      message: t("contact.add_contact_form.validation_first_name"),
                    },

                    minLength: {
                      value: 3,
                      message: t("contact.add_contact_form.validation_min_3"),
                      // or just: "Minimum 3 characters required"
                    },

                    maxLength: {
                      value: 50,
                      message: t("contact.add_contact_form.validation_max_50"),
                      // or: "Maximum 50 characters allowed"
                    },

                    validate: {
                      pattern: (value: unknown) => {
                        if (
                          typeof value === 'string' &&
                          value &&
                          !/^[A-Za-z\s]+$/.test(value)
                        ) {
                          return t("contact.add_contact_form.validation_first_name_pattern")
                        }
                        return true
                      },
                      maxChars: (value: unknown) => {
                        if (typeof value === "string" && value.length >= 50) {
                          return t("contact.add_contact_form.validation_reached_50")
                        }
                        return true
                      }

                    },
                  }}
                  handleInputTrim={handleInputTrim}
                />



                <InputField
                  name='lastName'
                  label={t("contact.add_contact_form.last_name")}
                  placeholder={t("contact.add_contact_form.placeholder_last_name")}
                  form={form}
                  rules={{
                    // required: { value: true, message: "Last name is required" },
                    validate: {
                      pattern: (value: unknown) => {
                        if (
                          typeof value === 'string' &&
                          value &&
                          !/^[A-Za-z\s]+$/.test(value)
                        ) {
                          return t("contact.add_contact_form.validation_last_name_pattern")
                        }
                        return true
                      },

                    },
                  }}
                  handleInputTrim={handleInputTrim}
                />

                <SearchableSelectField
                  name='gender'
                  label={t("contact.add_contact_form.gender")}
                  placeholder={t("contact.add_contact_form.placeholder_gender")}
                  options={[
                    { value: 'male', label: t("contact.male") },
                    { value: 'female', label: t("contact.female") },
                    { value: 'other', label: t("contact.other") },
                  ]}
                  form={form}
                />

                <DatePickerDOB
                  label={t("contact.add_contact_form.dob")}
                  placeholder={t("contact.add_contact_form.placeholder_dob")}
                  value={form.watch('dob') || ''}  // use form.watch to get current dob value in 'YYYY-MM-DD' format
                  onChange={(val) => form.setValue('dob', val)}  // Updates form with 'YYYY-MM-DD'
                //  error={errors.dob}  // Optional error message
                />

                {/* <InputField
                  name="nickName"
                  label="Nick Name"
                  placeholder="Enter Nick Name"
                  form={form}
                  handleInputTrim={handleInputTrim}
                /> */}

                <InputField
                  name="email"
                  label={`${t("contact.add_contact_form.email")}`}
                  placeholder={t("contact.add_contact_form.placeholder_email")}
                  form={form}
                  rules={{
                    validate: {
                      required: (value: any) => {
                        const phone = form.getValues('personalNumber')
                        if (!value && !phone) {
                          return t("contact.add_contact_form.validation_email_or_phone")
                        }
                        return true
                      },
                      pattern: (value: unknown) => {
                        if (
                          typeof value === "string" &&
                          value &&
                          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
                        ) {
                          return t("contact.add_contact_form.validation_email_pattern");
                        }
                        return true;
                      },
                    },
                  }}
                  handleInputTrim={handleInputTrim}
                />

                {/* 
                <InputField
                  name="personalNumber"
                  label="Personal Number *"
                  placeholder="Enter Personal Number"
                  // type="number"
                  form={form}
                  rules={{
                    required: { value: true, message: t("contact.add_contact_form.validation_personal_number") },
                    validate: {
                      pattern: (value: unknown) => {
                        if (typeof value === 'string' && value && !/^\d{10}$/.test(value)) {
                          return t("contact.add_contact_form.validation_personal_number_pattern")
                        }
                        return true
                      }
                    }
                  }}
                  handleInputTrim={handleInputTrim}
                /> */}
                <PhoneInputField
                  name='personalNumber'
                  label={`${t("contact.add_contact_form.primary_number")}`}
                  placeholder={t("contact.add_contact_form.placeholder_primary_number")}
                  onCountryCodeChange={(code) =>
                    form.setValue('phone_number_country_code', code)
                  }
                  rules={{
                    validate: (value: any) => {
                      const email = form.getValues('email')
                      if (!value && !email) {
                        return t("contact.add_contact_form.validation_email_or_phone")
                      }
                      if (value) {
                        const phoneRegex = /^[0-9]{9,15}$/ // allows 9 to 15 digits
                        return (
                          phoneRegex.test(value.replace(/\D/g, '')) ||
                          t('common.invalid_phone_number')
                        )
                      }
                      return true
                    },
                  }}
                />
                {permission && permission === 'homeBuilder' && (
                  <PhoneInputField
                    name='homePhone'
                    label={t("contact.add_contact_form.secondary_number")}
                    placeholder={t("contact.add_contact_form.placeholder_secondary_number")}
                    onCountryCodeChange={(code) =>
                      form.setValue('home_phone_number_country_code', code)
                    }
                  />
                )}
                
                <Controller
                  control={form.control}
                  name="tag"
                  render={({ field }) => (
                    <TagMultiSelect
                      label={
                        <Label>
                          {t("opportunity.add_opportunity.tags")}
                        </Label>}
                      value={field.value ?? []}
                      onValueChange={(val) => {
                        const uniqueValues = Array.from(new Set(val));
                        field.onChange(uniqueValues);
                      }}
                      className="bg-white"
                      placeholder={t("opportunity.add_opportunity.select_tags")}
                    />
                  )}
                />
                <Controller
                  control={form.control}
                  name="contactSource"
                  render={({ field }) => (
                    <SourceSearch
                      value={field.value || ""}
                      label={<Label className='font-semibold'>{t("common.source")}</Label>}
                      onValueChange={async (value) => {
                        // update the main field
                        field.onChange(value);

                        // also update hidden field in form
                        form.setValue("contactSource", value);

                        // Fetch source details to get the name
                        try {
                          const source = await getSourcesById(Number(value));
                          form.setValue("source", source?.name || "");
                        } catch (error) {
                          console.error("Failed to fetch source:", error);
                        }
                      }}
                    />
                  )}
                />
                <InputField
                  name='source_url'
                  label={t("common.source_url")}
                  placeholder={t("common.source_url")}
                  type="url"
                  form={form}
                // rules={{
                //   validate: {
                //     isValidUrl: (value: string) => {
                //       if (!value) return true; // allow empty if not required
                //       try {
                //         new URL(value);
                //         return true;
                //       } catch {
                //         return 'Please enter a valid URL.';
                //       }
                //     }
                //   }
                // }}
                />


                {/* {permission && permission === 'homeBuilder' && (
                  <> */}

                <Controller
                  control={form.control}
                  name="owner_id"
                  rules={{ required: t("contact.add_contact_form.owner_required") }}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <TeamMemberSearch
                        label={
                          <Label className='font-semibold'>
                            {t("contact.add_contact_form.owner")}<span className='text-red-500 translate-x-[-6px]'>*</span>
                          </Label>
                        }

                        value={field.value}
                        onValueChange={(val) => field.onChange(val)}
                        placeholder={t("contact.add_contact_form.placeholder_owner")}
                      />

                      {fieldState.error && (
                        <p className="text-destructive flex items-center gap-1 text-sm">
                          <AlertCircle className="h-4 w-4" />
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  control={form.control}
                  name="followers"
                  render={({ field }) => (
                    <TeamMemberMultiSelect
                      label={<Label className='font-semibold'>{t("contact.add_contact_form.followers")}</Label>}
                      value={field.value ?? []}
                      onValueChange={(val) => {
                        const ownerId = form.getValues("owner_id");
                        const filtered = val.filter((v: string) => v !== ownerId); // remove if owner added
                        const uniqueValues = Array.from(new Set(filtered));       // remove duplicates
                        field.onChange(uniqueValues);
                      }}
                      className="bg-white"
                      placeholder={t("contact.add_contact_form.placeholder_followers")}
                    />
                  )}
                />
                {/* </>)} */}

                {/* <InputField
                  name="password"
                  label="Password *"
                  placeholder="Enter Password"
                  type="password"
                  form={form}
                  rules={{
                    required: { value: true, message: "Password is required" },
                    validate: {
                      pattern: (value: unknown) => {
                        if (typeof value === 'string' && value && !/^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/.test(value)) {
                          return 'Password must meet requirements'
                        }
                        return true
                      }
                    }
                  }}
                  passwordError={passwordError}
                  onPasswordChange={handlePasswordChange}
                  onTogglePassword={handleTogglePasswordVisibility}
                  isPasswordVisible={isPasswordVisible}
                /> */}

                {/* <InputField
                  name="homePhone"
                  label="Home Phone "
                  placeholder="Enter Home Phone"
                  // type="number"
                  form={form}
                  rules={{
                    // required: { value: true, message: "Home phone is required" },
                    validate: {
                      pattern: (value: unknown) => {
                        if (typeof value === 'string' && value && !/^\d{10}$/.test(value)) {
                          return 'Home phone must be 10 digits.'
                        }
                        return true
                      }
                    }
                  }}
                  handleInputTrim={handleInputTrim}
                /> */}

                {/* <InputField
                  name="officeNo"
                  label="Office No *"
                  placeholder="Enter Office No"
                  form={form}
                  rules={{
                    required: { value: true, message: "Office number is required" },
                  }}
                  handleInputTrim={handleInputTrim}
                /> */}

                {/* <PhoneInputField
                  name="officeNo"
                  label="Office No *"
                  placeholder="Enter Office No"
                // onCountryCodeChange={(code) => form.setValue("home_phone_number_country_code", code)}
                /> */}




                <SearchableSelectField
                  name='country'
                  label={t("contact.add_contact_form.country")}
                  // placeholder={country ? country : 'Select Country'}
                  placeholder={
                    country ? (
                      <span className="text-black">{country}</span>
                    ) : (
                      t("contact.add_contact_form.placeholder_country")
                    )
                  }
                  options={countries}
                  form={form}
                  onValueChange={(val) => {
                    setSelectedCountryId(Number(val))
                    form.setValue('country', val)
                    form.setValue('state', '')
                    form.setValue('city', '')
                  }}
                />

                <SearchableSelectField
                  name='state'
                  label={t("contact.add_contact_form.state")}
                  // placeholder={selectedCountryId ? "Select State" : "Choose a country first"}
                  placeholder={t("contact.add_contact_form.placeholder_state")}
                  options={allStates}
                  form={form}
                  onValueChange={(val) => {
                    setSelectedStateId(Number(val))
                    form.setValue('state', val)
                    form.setValue('city', '')
                  }}
                  loading={isStateLoading}
                // disabled={!selectedCountryId || states.length === 0}
                />

                <SearchableSelectField
                  name='city'
                  label={t("contact.add_contact_form.city")}
                  // placeholder={selectedStateId ? "Select City" : "Choose a state first"}
                  placeholder={t("contact.add_contact_form.placeholder_city")}
                  options={cities}
                  form={form}
                  loading={isCitiesLoading}
                // disabled={!selectedStateId || cities.length === 0}
                />
                <InputField
                  name="zipCode"
                  label={t("contact.add_contact_form.zip_code")}
                  placeholder={t("contact.add_contact_form.placeholder_zip_code")}
                  form={form}
                  className=""
                  rules={{
                    // required: {
                    //   value: true,
                    //   message: t("contact.add_contact_form.zip_required"),
                    // },
                    // validate: {
                    //   onlyNumbers: (value: unknown) => {
                    //     if (typeof value === "string" && !/^\d*$/.test(value)) {
                    //       return t('common.only_allow_number');
                    //     }
                    //     return true;
                    //   },
                    //   minLength: (value: unknown) => {
                    //     if (typeof value === "string" && value.length < 5) {
                    //       return t("common.validation_5_digts");
                    //     }
                    //     return true;
                    //   },
                    //   maxLength: (value: unknown) => {
                    //     if (typeof value === "string" && value.length > 40) {
                    //       return t('common.validation_40_digts');
                    //     }
                    //     return true;
                    //   },
                    // },

                  }}
                  handleInputTrim={(val: string) => {
                    return val.replace(/\D/g, ""); // remove all non-numeric characters
                  }}
                />


                <InputField
                  name='address'
                  label={t("contact.add_contact_form.address")}
                  placeholder={t("contact.add_contact_form.placeholder_address")}
                  form={form}
                  handleInputTrim={handleInputTrim}
                  as='textarea'
                  rules={
                    {
                      // required: { value: true, message: "Address is required" }
                    }
                  }
                />


                {permission === "homeBuilder" && (
                  <SearchableSelectField
                    name="priceRange"
                    label={t("contact.add_contact_form.price_range")}
                    placeholder={t("contact.add_contact_form.placeholder_price_range")}
                    options={priceRanges}
                    form={form}
                    className="h-[15px] gap-0"  // height fixed to 15px
                  />
                )}


                {/* <MultiSelectField
                  name="preferredCommunities"
                  label="Preferred Communities"
                  placeholder="Select Communities"
                  options={communitiesOptions}
                  form={form}
                  openDropdown={openDropdown}
                  setOpenDropdown={setOpenDropdown}
                /> */}
                {/* Shaheer: Commented */}

                {/* ----- */}
                {/* <MultiSelectField
                  name='tag'
                  label='Tag'
                  placeholder='Select Tag'
                  options={tagsOptions}
                  form={form}
                  openDropdown={openDropdown}
                  setOpenDropdown={setOpenDropdown}
                  addNewTag={true}
                /> */}




                {/* ------- */}
                {/* Shaheer: Commented */}
                {/* <MultiSelectField
                  name="tag"
                  label="Tag"
                  placeholder="Select Tag"
                  options={tagsOptions}
                  form={form}
                  openDropdown={openDropdown}
                  setOpenDropdown={setOpenDropdown}
                  createTagApi={async (name: string) => {
                    // call backend API
                    const res = await createTag(name) // <- replace with your API call
                    return res // must return {id, name}
                  }}
                  onTagCreated={(newTag) => {
                    setTagsOptions((prev) => [...prev, newTag])
                  }}
                /> */}

                {/* <MultiSelectField
                  name="preferredCities"
                  label="Preferred Cities"
                  placeholder="Select Cities"
                  options={cities}
                  form={form}
                  openDropdown={openDropdown}
                  setOpenDropdown={setOpenDropdown}
                /> */}

                {/* <MultiSelectField
                  name="preferredRegion"
                  label="Preferred Region *"
                  placeholder="Select Region"
                  options={regionsOptions}
                  form={form}
                  openDropdown={openDropdown}
                  setOpenDropdown={setOpenDropdown}
                /> */}

                {/* <MultiSelectField
                  name="preferredHomeDesign"
                  label="Preferred Home Design"
                  placeholder="Select Home Designs"
                  options={homeDesignOptions}
                  form={form}
                  openDropdown={openDropdown}
                  setOpenDropdown={setOpenDropdown}
                /> */}

                {/* <SelectField
                name="financialFit"
                label="Financial fit"
                placeholder="Select Status"
                options={[
                  { value: 'Excellent', label: 'Excellent' },
                  { value: 'Good', label: 'Good' },
                  { value: 'Fair', label: 'Fair' }
                ]}
                form={form}
              /> */}

                {/* <SelectField
                  name='priority'
                  label='Priority'
                  placeholder='Select Priority'
                  options={priorityOptions}
                  form={form}
                /> */}

                {/* <SelectField
                  name="status"
                  label="Status*"
                  placeholder="Select status"
                  options={statusOptions}
                  form={form}
                  rules={{
                    required: { value: true, message: "Status is required" }
                  }}
                /> */}

                {/* <CheckboxField
                  name="financialFit"
                  label="Financial Fit"
                  form={form}
                /> */}
              </div>
            </section>

            {permission === 'homeBuilder' && (
              <section>
                <h2 className='mb-2 text-lg font-semibold'>
                  {t("contact.add_contact_form.secondary_contact")}
                </h2>
                <Separator className='mb-4' />
                <div className='grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-2'>
                  <InputField
                    name='secondaryFirstName'
                    label={t("contact.add_contact_form.secondary_first_name")}
                    placeholder={t("contact.add_contact_form.placeholder_secondary_first_name")}
                    form={form}
                    rules={{
                      // required: { value: true, message: "Secondary first name is required" },
                      validate: {
                        pattern: (value: unknown) => {
                          if (
                            typeof value === "string" &&
                            value &&
                            !/^[A-Za-z\s]+$/.test(value)
                          ) {
                            return t("contact.add_contact_form.validation_first_name_pattern")
                          }
                          return true
                        },

                        maxChars: (value: unknown) => {
                          if (typeof value === "string" && value.length >= 50) {
                            return t("contact.add_contact_form.validation_reached_50")
                          }
                          return true
                        }
                      }

                    }}
                    handleInputTrim={handleInputTrim}
                  />

                  <InputField
                    name='secondaryLastName'
                    label={t("contact.add_contact_form.secondary_last_name")}
                    placeholder={t("contact.add_contact_form.placeholder_secondary_last_name")}
                    form={form}
                    rules={{
                      // required: { value: true, message: "Secondary last name is required" },
                      validate: {
                        pattern: (value: unknown) => {
                          if (
                            typeof value === 'string' &&
                            value &&
                            !/^[A-Za-z\s]+$/.test(value)
                          ) {
                            return t("contact.add_contact_form.validation_secondary_email_pattern")
                          }
                          return true
                        },
                      },
                    }}
                    handleInputTrim={handleInputTrim}
                  />

                  <SearchableSelectField
                    name='secondaryRelationship'
                    label={t("contact.add_contact_form.relationship")}
                    placeholder={t("contact.add_contact_form.placeholder_relationship")}
                    options={relationshipOptions}
                    form={form}
                  />

                  <InputField
                    name='secondaryEmail'
                    label={t("contact.add_contact_form.secondary_email")}
                    placeholder={t("contact.add_contact_form.placeholder_secondary_email")}
                    form={form}
                    rules={{
                      // required: { value: true, message: "Secondary email is required" },
                      validate: {
                        pattern: (value: unknown) => {
                          if (
                            typeof value === 'string' &&
                            value &&
                            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
                          ) {
                            return t("contact.add_contact_form.validation_secondary_email_pattern")
                          }
                          return true
                        },
                      },
                    }}
                    handleInputTrim={handleInputTrim}
                  />

                  <PhoneInputField
                    name='secondaryPhone'
                    label={t("contact.add_contact_form.contact_number")}
                    placeholder={t("contact.add_contact_form.placeholder_contact_number")}
                  // onCountryCodeChange={(code) => form.setValue("home_phone_number_country_code", code)}
                  />
                  {/* <InputField
                  name="secondaryPhone"
                  label="Personal Number"
                  placeholder="Enter Personal Number"
                  // type="number"
                  form={form}
                  rules={{
                    // required: { value: true, message: "Secondary phone is required" },
                    validate: {
                      pattern: (value: unknown) => {
                        if (typeof value === 'string' && value && !/^\d{10}$/.test(value)) {
                          return 'Phone number must be exactly 10 digits'
                        }
                        return true
                      }
                    }
                  }}
                  handleInputTrim={handleInputTrim}
                /> */}
                </div>
              </section>
            )}

            {/* <section>
              <h2 className="text-lg font-semibold mb-2">Realtor Info</h2>
              <Separator className="mb-4" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 mb-8 items-center">
                <CheckboxField
                  name="isPreferredRealtor"
                  label="Is Preferred Realtor"
                  form={form}
                  onChangeExtra={handlePreferredRealtorChange}
                />

                <SelectField
                  name="realtor"
                  label="Realtor"
                  placeholder="Select Realtor"
                  options={realtorOptions}
                  form={form}
                />

                <InputField
                  name="realtorFirstName"
                  label="First Name *"
                  placeholder="Enter First Name"
                  form={form}
                  rules={{
                    validate: {
                      required: (value: unknown) => {
                        if (showPreferredFields && (typeof value !== 'string' || !value.trim())) {
                          return 'Realtor first name is required'
                        }
                        return true
                      },
                      pattern: (value: unknown) => {
                        if (typeof value === 'string' && value && !/^[A-Za-z\s]+$/.test(value)) {
                          return 'First name can only contain letters and spaces'
                        }
                        return true
                      }
                    }
                  }}
                  handleInputTrim={handleInputTrim}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 mb-8 items-start">
                <InputField
                  name="realtorLastName"
                  label="Last Name *"
                  placeholder="Enter Last Name"
                  form={form}
                  rules={{
                    validate: {
                      required: (value: unknown) => {
                        if (showPreferredFields && (typeof value !== 'string' || !value.trim())) {
                          return 'Realtor last name is required'
                        }
                        return true
                      },
                      pattern: (value: unknown) => {
                        if (typeof value === 'string' && value && !/^[A-Za-z\s]+$/.test(value)) {
                          return 'Last name can only contain letters and spaces'
                        }
                        return true
                      }
                    }
                  }}
                  handleInputTrim={handleInputTrim}
                />

                <InputField
                  name="brokerage"
                  label="Brokerage"
                  placeholder="Enter Brokerage"
                  form={form}
                  handleInputTrim={handleInputTrim}
                />

                <InputField
                  name="realtorEmail"
                  label="Email *"
                  placeholder="Enter Email"
                  form={form}
                  rules={{
                    validate: {
                      required: (value: unknown) => {
                        if (showPreferredFields && (typeof value !== 'string' || !value.trim())) {
                          return 'Realtor email is required'
                        }
                        return true
                      },
                      pattern: (value: unknown) => {
                        if (typeof value === 'string' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                          return 'Please enter a valid email address'
                        }
                        return true
                      }
                    }
                  }}
                  handleInputTrim={handleInputTrim}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 mb-6 items-start">
                <InputField
                  name="realtorPhone"
                  label="Phone No *"
                  placeholder="Enter Phone No"
                  // type="number"
                  form={form}
                  rules={{
                    validate: {
                      required: (value: unknown) => {
                        if (showPreferredFields && (typeof value !== 'string' || !value.trim())) {
                          return 'Realtor phone number is required'
                        }
                        return true
                      },
                      pattern: (value: unknown) => {
                        if (typeof value === 'string' && value && !/^\d{10}$/.test(value)) {
                          return 'Phone number must be exactly 10 digits'
                        }
                        return true
                      }
                    }
                  }}
                  handleInputTrim={handleInputTrim}
                />

                <InputField
                  name="comment"
                  label="Comment"
                  placeholder="Enter Comment"
                  form={form}
                  as="textarea"
                  handleInputTrim={handleInputTrim}
                  className="lg:col-span-2"
                />
              </div>
            </section> */}

            {/* <section>
              <h2 className="text-lg font-semibold mb-2">Smart Move Advantage</h2>
              <Separator className="mb-4" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <CheckboxField
                  name="SellThrough"
                  label="Sell through"
                  form={form}
                />

                <CheckboxField
                  name="LeaseThrough"
                  label="Lease through"
                  form={form}
                />
              </div>
            </section> */}

            <div className='flex justify-end gap-2 pt-6'>
              <Button
                type='button'
                variant='outline'
                className=' '
                onClick={() => navigate({ to: `/${identifier}/contacts/` })}
              >
                {t("contact.add_contact_form.cancel_button")}
              </Button>
              {/* <Button type="submit">Submit</Button> */}
              <Button
                type='submit'
                disabled={isSubmitting}
                className='  bg-[var(--crm-btn-color)]'
              >
                {isSubmitting ? (
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                ) : (
                  t("contact.add_contact_form.submit_button")
                )}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </>
  )
}

export default AddContact
