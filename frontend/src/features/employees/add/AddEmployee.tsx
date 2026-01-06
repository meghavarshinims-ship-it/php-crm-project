import React, { useEffect, useRef, useState } from 'react'
import { AxiosError } from 'axios'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertCircle, EyeIcon, EyeOffIcon, Pencil, X } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { toast } from 'sonner'
import { createEmployee, getAllRoleId, getAllTime, getUserLocation, updateEmployee, updateEmployeeProfile, useEmployee } from '@/api/Employee'
import { getCitiesByState, getCountries, getStatesByCountry, getAllocatedPhones } from '@/api/contact'
import { Avatar, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { useEmployeeFormValidator } from './validators'
import { useTranslation } from "react-i18next"

function AddEmployeeSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="grid grid-cols-12 gap-6 p-6">
        {[...Array(9)].map((_, i) => (
          <div key={i} className="col-span-12 sm:col-span-4 flex flex-col gap-2">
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

export default function AddEmployee({ type = 'add' }: { type?: string }) {
  // Route params
  const navigate = useNavigate()
  const paramsAny: any = useParams({ strict: false })
  const identifier = paramsAny.identifier || useParams({ strict: false }).identifier
  const routeId = paramsAny.employeeId || paramsAny.id
  const employeeId = type === 'edit' && routeId && routeId !== 'add' ? Number(routeId) : null

  // Refs for search inputs (optional)
  const countrySearchRef = useRef<HTMLInputElement | null>(null)
  const stateSearchRef = useRef<HTMLInputElement | null>(null)
  const citySearchRef = useRef<HTMLInputElement | null>(null)
  const { t, i18n } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement | null>(null)



  // Form data
  const [formData, setFormData] = useState<any>({
    username: '',
    password: '',
    first_name: '',
    last_name: '',
    work_email: '',
    personal_email: '',
    mobile_no: '',
    work_phone_no: '',
    employee_id: '',
    country: '',
    state: '',
    city: '',
    address: '',
    timezone_id: '',
    role_id: '',
    dob: '',
    job_title: '',
    employee_role: '',
    salary_type: '',
    current_pay: '',
    salary_effective_date: '',
    emergency_first_name: '',
    emergency_last_name: '',
    emergency_email: '',
    emergency_mobile_no: '',
    emergency_relationship: '',
    profile_picture: '',
    calendar_id: '',
    language_id: '',
    signature_description: '',
    is_signature_enabled: '',
    is_signature_quoted: '',
    is_sales_agent: "0",
    phone_no: ''
  })

  // Local UI state
  const [loading, setLoading] = useState(false)
  const [loadingStatic, setLoadingStatic] = useState(true)
  const [countries, setCountries] = useState<{ label: string; value: string }[]>([])
  const [states, setStates] = useState<{ label: string; value: string }[]>([])
  const [cities, setCities] = useState<{ label: string; value: string }[]>([])
  const [allocatedphone, setAllocatePhone] = useState<{ label: string; value: string }[]>([])
  const [selectedCountryId, setSelectedCountryId] = useState<string>('')
  const [selectedStateId, setSelectedStateId] = useState<string>('')
  const [, setSelectedCitiesId] = useState<string>('')
  const [profileFile, setProfileFile] = useState<File | null>(null)
  const [removeProfile, setRemoveProfile] = useState(false)

  // Select open flags to clear search when closed
  const [countrySelectOpen, setCountrySelectOpen] = useState(false)
  const [stateSelectOpen, setStateSelectOpen] = useState(false)
  const [citySelectOpen, setCitySelectOpen] = useState(false)

  // Search terms
  const [countrySearchTerm, setCountrySearchTerm] = useState('')
  const [stateSearchTerm, setStateSearchTerm] = useState('')
  const [citySearchTerm, setCitySearchTerm] = useState('')
  const [phoneSearchTerm, setPhoneSearchTerm] = useState('')
  const [timezoneSearchTerm, setTimezoneSearchTerm] = useState('')

  // Other static options/state
  const [selectedTimeZone, setSelectedTimeZone] = useState<any[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState<any[]>([])
  const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>('91')
  const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>('91')
  const [, setPhoneCountryCodeEmergency] = useState<string>('91')
  const [userCountry, setUserCountry] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [passwordTouched, setPasswordTouched] = useState(false)

  const [timezoneSelectOpen, setTimezoneSelectOpen] = useState(false)
  const [userTimezone] = useState('');
  const companyData = JSON.parse(localStorage.getItem('company_data') || '{}')
  const [phoneSelectOpen, setPhoneSelectOpen] = useState(false)
  const [userPhoneNo] = useState('');
  const [, setloadingPhone] = useState(true)
  const [, setSelectedPhoneId] = useState<string>('')

  const [phoneIsoMobile, setPhoneIsoMobile] = useState("in");
  const [phoneIsoWork, setPhoneIsoWork] = useState("in");
  const [lastCountry, setLastCountry] = useState<string | null>(null);
  const [defaultCountry, setDefaultCountry] = useState<string>('in')


  // Validator hook (returns errors, validateForm, handleChange)
  const { errors, validateForm, handleChange, clearError } =
    useEmployeeFormValidator(formData, setFormData, employeeId, phoneCountryCodeMobile, phoneCountryCodeWork, phoneIsoMobile, phoneIsoWork)

  // Re-validate form when language changes to update error messages
  useEffect(() => {
    if (errors && Object.keys(errors).length > 0) {
      // Re-validate to update error messages with new language
      validateForm()
    }
  }, [i18n.language])

  // Filtered lists for rendering
  const filteredCountries = countries.filter((c) =>
    c.label.toLowerCase().includes(countrySearchTerm.toLowerCase())
  )
  const filteredStates = states.filter((s) =>
    s.label.toLowerCase().includes(stateSearchTerm.toLowerCase())
  )
  const filteredCities = cities.filter((c) =>
    c.label.toLowerCase().includes(citySearchTerm.toLowerCase())
  )
  const filteredPhones = allocatedphone.filter((c) =>
    c.label.toLowerCase().includes(phoneSearchTerm.toLowerCase())
  )
  const filteredUserTimezone = selectedTimeZone.filter((c) =>
    (c.name || '').toLowerCase().includes(timezoneSearchTerm.toLowerCase())
  )

  const { data: employee, isLoading, } = useEmployee(employeeId!);

  useEffect(() => {
    if (!employee) return;

    const empObj = {
      username: employee.username || "",
      first_name: employee.first_name || "",
      last_name: employee.last_name || "",
      work_email: employee.work_email || "",
      personal_email: employee.personal_email || "",
      mobile_no: employee.mobile_no || "",
      work_phone_no: employee.work_phone_no || "",
      employee_id: employee.employee_id || "",
      country: employee.country_id ? String(employee.country_id) : "",
      state: employee.state_id ? String(employee.state_id) : "",
      city: employee.city_id ? String(employee.city_id) : "",
      address: employee.address || "",
      timezone_id: employee.timezone_id || "",
      role_id: employee.role_id ? String(employee.role_id) : "",
      dob: employee.date_of_birth ? employee.date_of_birth.split("T")[0] : "",
      job_title: employee.job_title || "",
      employee_role: employee.employee_role || "",
      salary_type: employee.salary_type || "",
      current_pay: employee.current_pay || "",
      salary_effective_date: employee.salary_effective_date
        ? employee.salary_effective_date.split("T")[0]
        : "",
      emergency_first_name: employee.emergency_first_name || "",
      emergency_last_name: employee.emergency_last_name || "",
      emergency_email: employee.emergency_email || "",
      emergency_mobile_no: employee.emergency_mobile_no || "",
      emergency_relationship: employee.emergency_relationship || "",
      profile_picture: employee.profile_picture || "",
      language_id: employee.language_id || "",
      signature_description: employee.signature_description || "",
      is_sales_agent: employee.is_sales_agent === 1 ? "1" : "0",
      phone_no: employee.phone_no || "",
    };

    setFormData(empObj);
    setSelectedStateId(empObj.state || "");
    setSelectedCitiesId(empObj.city || "");

    // Load cascading selects
    const loadCascade = async () => {
      try {
        if (empObj.country) {
          const st = await getStatesByCountry(Number(empObj.country), i18n.language);
          setStates(st.map((s: any) => ({ label: s.name, value: String(s.id) })));
        }
        if (empObj.state) {
          const ct = await getCitiesByState(Number(empObj.state), i18n.language);
          setCities(ct.map((c: any) => ({ label: c.name, value: String(c.id) })));
        }
      } catch (err) {
        toast.error(t('common.failed_to_load_countries'), { duration: 3000 });
      }
    };
    loadCascade();
  }, [employee]);

  // When selectedCountryId changes (user or auto set), fetch states
  useEffect(() => {
    if (!selectedCountryId) {
      setStates([])
      setCities([])
      return
    };

    (async () => {
      try {
        const st = await getStatesByCountry(Number(selectedCountryId), i18n.language)
        setStates(st.map((s: any) => ({ label: s.name, value: String(s.id) })))
        // If formData.country differs (manual selection vs auto) keep formData in sync:
        if (formData.country !== selectedCountryId) {
          setFormData((prev: any) => ({ ...prev, country: selectedCountryId, state: '', city: '' }))
        }
      } catch (err) {
        toast.error(t('common.failed_to_load_states'), { duration: 3000 })
      }
    })()
  }, [selectedCountryId])

  // When selectedStateId changes, fetch cities
  useEffect(() => {
    if (!selectedStateId) {
      setCities([])
      return
    };

    (async () => {
      try {
        const ct = await getCitiesByState(Number(selectedStateId))
        setCities(ct.map((c: any) => ({ label: c.name, value: String(c.id) })))
        if (formData.state !== selectedStateId) {
          setFormData((prev: any) => ({ ...prev, state: selectedStateId, city: '' }))
        }
      } catch {
        toast.error(t('common.failed_to_load_cities'), { duration: 3000 })
      }
    })()
  }, [selectedStateId])

  useEffect(() => {
    if (cities.length && formData.city) {
      const exists = cities.some((c) => c.value === formData.city)
      if (!exists) setFormData((prev: any) => ({ ...prev, city: '' }))
    }
  }, [cities, formData.city])

  // ---------- Handlers ----------
  const handleCountrySelect = (val: string) => {
    // update formData + selectedCountryId
    setFormData((prev: any) => ({ ...prev, country: val, state: '', city: '' }))
    setSelectedCountryId(val)
    setSelectedStateId('')
    // clear searches
    setCountrySearchTerm('')
  }

  const handleStateSelect = (val: string) => {
    setFormData((prev: any) => ({ ...prev, state: val, city: '' }))
    setSelectedStateId(val)
    setCitySearchTerm('')
  }

  const handleCitySelect = (val: string) => {
    setFormData((prev: any) => ({ ...prev, city: val }))
    setCitySearchTerm('')
  }

  // const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const file = e.target.files?.[0]
  //   if (!file) return
  //   if (!['image/jpeg', 'image/png'].includes(file.type)) {
  //     toast.error(t('common:invalid_image'), { duration: 3000 })
  //     return
  //   }
  //   setRemoveProfile(false)
  //   setProfileFile(file)
  //   const previewUrl = URL.createObjectURL(file)
  //   setFormData((prev: any) => ({ ...prev, profile_picture: previewUrl }))
  // }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // ✅ Allowed types
    const allowedTypes = ['image/jpeg', 'image/png']
    if (!allowedTypes.includes(file.type)) {
      toast.error(t('common.invalid_image') || 'Only JPG or PNG files are allowed.', {
        duration: 3000,
      })
      e.target.value = ''
      return
    }

    // ✅ Max size 2MB
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t('common.invalid_image_size') || 'Image size must be under 2MB.', {
        duration: 3000,
      })
      e.target.value = ''
      return
    }

    // ✅ Valid image
    setRemoveProfile(false)
    setProfileFile(file)

    const previewUrl = URL.createObjectURL(file)
    setFormData((prev: any) => ({
      ...prev,
      profile_picture: previewUrl,
    }))
  }

  const fetchPhoneOptionsbySearch = async (val: string) => {
    try {
      const phoneRes = await getAllocatedPhones(val)
      setAllocatePhone(
        phoneRes.map((c: { friendly_name: string }) => ({
          label: c.friendly_name,
          value: String(c.friendly_name),
        }))
      )
    } catch (err) {
      toast.error('Failed to load phone nos.', { duration: 3000 })
    } finally {
      setloadingPhone(false)
    }
  }

  // ---------- Data fetchers ----------
  useEffect(() => {
    // Countries
    const fetchCountries = async () => {
      try {
        const res = await getCountries(i18n.language)
        setCountries(res.map((c: any) => ({ label: c.name ?? c.label ?? c.country_name, value: String(c.id ?? c.value) })))
      } catch (e) {
        toast.error('Failed to load countries.', { duration: 3000 })
      } finally {
        setLoadingStatic(false)
      }
    }
    fetchCountries()

    // timezones + roles
    getAllTime().then((tz: any) => setSelectedTimeZone(tz)).catch(() => {/* ignore */ })
    getAllRoleId(i18n.language).then((r: any) => setSelectedRoleId(r)).catch(() => {/* ignore */ });

    // allocated phones
    (async () => {
      try {
        const phones = await getAllocatedPhones()
        setAllocatePhone(phones.map((p: any) => ({ label: p.friendly_name, value: String(p.friendly_name) })))
      } catch {
        toast.error('Failed to load phone numbers.', { duration: 3000 })
      }
    })()
  }, [i18n.language])

  // Detect user's country from IP first
  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const resp = await fetch('https://ipinfo.io/json')
        const data = await resp.json()
        if (data?.country) {
          const detected = String(data.country).toLowerCase()
          setDefaultCountry(detected || 'in')
        }
      } catch {
        console.warn('IP-based detection failed, falling back to server location')
      }
    }
    detectUserCountry()
  }, [])

  // Fallback: getUserLocation from backend if available
  useEffect(() => {
    getUserLocation().then((res: any) => {
      if (!res) return
      setUserCountry(res?.country?.name || '')
      if (res?.country?.id) setSelectedCountryId(String(res.country.id))
      if (res?.country?.phone_code) {
        setPhoneCountryCodeMobile(String(res.country.phone_code))
        setPhoneCountryCodeWork(String(res.country.phone_code))
        setPhoneCountryCodeEmergency(String(res.country.phone_code))
      }
    }).catch(() => { })
  }, [])

  const resetForm = () => {
    navigate({ to: `/${identifier}/employees` })
  }

  // Submit
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!validateForm()) return
    setLoading(true)

    try {
      if (employeeId) {
        // Update flow
        const allFields: Record<string, any> = {
          username: formData.username,
          first_name: formData.first_name,
          last_name: formData.last_name,
          work_email: formData.work_email,
          personal_email: formData.personal_email || null,
          mobile_no: formData.mobile_no,
          work_phone_no: formData.work_phone_no,
          country_id: formData.country ? Number(formData.country) : null,
          state_id: formData.state ? Number(formData.state) : null,
          city_id: formData.city ? Number(formData.city) : null,
          role_id: formData.role_id ? Number(formData.role_id) : undefined,
          timezone_id: formData.timezone_id ? Number(formData.timezone_id) : undefined,
          language_id: formData.language_id ? Number(formData.language_id) : undefined,
          address: formData.address,
          date_of_birth: formData.dob || undefined,
          job_title: formData.job_title,
          employee_role: formData.employee_role || undefined,
          salary_type: formData.salary_type || undefined,
          current_pay: formData.current_pay ? Number(formData.current_pay) : undefined,
          salary_effective_date: formData.salary_effective_date || undefined,
          emergency_first_name: formData.emergency_first_name || undefined,
          emergency_last_name: formData.emergency_last_name || undefined,
          emergency_email: formData.emergency_email || undefined,
          emergency_mobile_no: formData.emergency_mobile_no || undefined,
          emergency_relationship: formData.emergency_relationship || undefined,
          is_sales_agent: formData.is_sales_agent === '1' ? 1 : 0,
          phone_no: formData.phone_no || undefined,
        }

        if (formData.password && formData.password.trim()) {
          allFields.password = formData.password
        }

        // remove undefined
        Object.keys(allFields).forEach((k) => {
          if (allFields[k] === undefined) delete allFields[k]
        })

        await updateEmployee(employeeId, allFields)

        // profile update
        if (profileFile || removeProfile) {
          const profilePayload = new FormData()
          profilePayload.append('employee_id', String(employeeId))
          profilePayload.append('first_name', formData.first_name || '')
          profilePayload.append('last_name', formData.last_name || '')
          if (profileFile) profilePayload.append('profile_picture', profileFile)
          if (removeProfile) profilePayload.append('remove_profile_picture', '1')
          await updateEmployeeProfile(profilePayload)
        }

        toast.success(t('employee.suceessfully_updated'), { duration: 3000 })
        navigate({ to: `/${identifier}/employees` })
      } else {
        // Create flow
        const payload = new FormData()
        Object.entries(formData).forEach(([key, value]) => {
          if (value !== '' && value !== null && value !== undefined && key !== 'profile_picture') {
            payload.append(key, String(value))
          }
        })
        if (formData.country) payload.append('country_id', formData.country)
        if (formData.state) payload.append('state_id', formData.state)
        if (formData.city) payload.append('city_id', formData.city)
        if (profileFile) payload.append('profile_picture', profileFile)

        await createEmployee(payload)
        toast.success(t('employee.successfully_created'), { duration: 3000 })
        navigate({ to: `/${identifier}/employees` })
      }
    } catch (err: any) {
      const error = err as AxiosError<any>
      const responseMessage =
        error?.response?.data?.message || t('employee.something_went_wrong')
      const fieldErrors = error?.response?.data?.errors
      if (fieldErrors && typeof fieldErrors === 'object') {
        const messages = Object.values(fieldErrors).flat().filter((m): m is string => typeof m === 'string')
        if (messages.length) messages.forEach((m) => toast.error(m, { duration: 3000 }))
        else toast.error(responseMessage, { duration: 3000 })
      } else {
        toast.error(responseMessage, { duration: 3000 })
      }
    } finally {
      setLoading(false)
    }
  }

  const submitButtonLabel = loading ? (employeeId ? t('common.updating') : t('common.submitting')) : (employeeId ? t('common.update') : t('common.submit'))

  const personalDetailsFields = [
    { label: t('employee.first_name'), field: 'first_name', required: true },
    { label: t('employee.last_name'), field: 'last_name', required: false },
    { label: t('employee.primary_email'), field: 'work_email', required: true },
    { label: t('employee.secondary_email'), field: 'personal_email', required: false },
    { label: t('employee.primary_number'), field: 'mobile_no', required: true },
    { label: t('employee.secondary_number'), field: 'work_phone_no', required: false },
  ]

  if (loadingStatic) return <AddEmployeeSkeleton />
  return (
    <>
      {(!employeeId && isLoading) ? (
        <AddEmployeeSkeleton />
      ) : (
        <form className='space-y-6 py-4' onSubmit={handleSubmit} noValidate autoComplete='off'>
          {/* ---- Autofill Trap Fields (Chrome will autofill these instead) ---- */}
          <input
            type="text"
            name="fake-username"
            autoComplete="username"
            className="hidden"
          />
          <input
            type="password"
            name="fake-password"
            autoComplete="new-password"
            className="hidden"
          />
          <section className='px-2 mb-1'>
            <h2 className='mb-4 border-b-1 border-[#D5D7DA] pb-2 text-lg font-semibold'>
              {t('employee.login_details')}
            </h2>
            <div className='grid gap-6 md:grid-cols-2'>
              <div className='space-y-2'>
                <Label>
                  {t('employee.username')}<span className='text-destructive -ml-1.5'>*</span>
                </Label>
                <Input
                  placeholder={t('employee.enter_username')}
                  value={formData.username}
                  onChange={(e) => handleChange('username', e.target.value)}
                  aria-invalid={!!errors.username}
                  aria-describedby='username-error'
                  name='login_username'
                  autoComplete="off"
                />
                <div className="h-[24px]">
                  {errors.username && (
                    <p
                      id='username-error'
                      className='text-destructive mt-1 flex items-center gap-1 text-xs'
                    >
                      <AlertCircle className='h-4 w-4' />
                      {errors.username}
                    </p>
                  )}
                </div>
              </div>

              <div className='space-y-2'>
                <div className='flex items-center gap-1'>
                  <Label>
                    {t('employee.password')}
                    {type !== 'edit' && <span className='text-destructive -ml-1.5'>*</span>}
                  </Label>
                </div>

                <div className='relative'>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('employee.enter_password')}
                    value={formData.password}
                    onChange={(e) => {
                      const val = e.target.value

                      // Prevent space typing
                      if (val.includes(' ')) return

                      handleChange('password', val)
                      setPasswordTouched(true)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === ' ') e.preventDefault() // block spacebar
                    }}
                    aria-invalid={!!errors.password}
                    aria-describedby='password-error'
                    required={type !== 'edit'}
                    name="login_password"
                    autoComplete='off'
                  />

                  <button
                    type='button'
                    onClick={() => setShowPassword((prev) => !prev)}
                    className='absolute top-1/2 right-3 -translate-y-1/2 transform'
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeIcon className='h-4 w-4 text-[#64748B]' /> : <EyeOffIcon className='h-4 w-4 text-[#64748B]' />}
                  </button>
                </div>

                {/*  Only show error when touched or in add mode */}
                <div className="h-[24px]">
                  {((type !== 'edit') || passwordTouched) && errors.password && (
                    <p
                      id='password-error'
                      className='text-destructive mt-1 flex items-center gap-1 text-xs'
                    >
                      <AlertCircle className='h-4 w-4' />
                      {errors.password}
                    </p>
                  )}
                </div>
              </div>

            </div>
          </section>

          <section className='px-2 mb-1'>
            <h2 className='mb-4 border-b-1 border-[#D5D7DA] pb-2 text-lg font-semibold'>
              {t('employee.personal_details')}
            </h2>
            <div className='grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3'>
              <div className='col-span-1 col-start-1 flex flex-col items-center gap-4 md:flex-row md:items-start'>
                <div className='relative h-16 w-16'>
                  <Avatar className='h-16 w-16 rounded-full border bg-[#FFCC8A]'>
                    <AvatarImage
                      src={formData.profile_picture || '/images/formAvatar.png'}
                      alt='Profile'
                    />
                  </Avatar>
                  <button
                    type='button'
                    onClick={() => fileInputRef.current?.click()}
                    className='absolute right-0 bottom-0 rounded-full bg-white p-1 shadow'
                  >
                    <Pencil className='h-4 w-4 text-gray-600' />
                    {formData.profile_picture && !removeProfile && (
                      <button
                        type='button'
                        onClick={() => {
                          setRemoveProfile(true)
                          setProfileFile(null)
                          setFormData((prev: any) => ({ ...prev, profile_picture: '' }))
                          if (fileInputRef.current) fileInputRef.current.value = ''
                        }}
                        className='absolute top-0 right-0 rounded-full bg-white p-1 shadow'
                      >
                        <X className='h-4 w-4 text-red-600' />
                      </button>
                    )}
                  </button>
                </div>

                <div className='text-center md:text-left overflow-hidden'>
                  <p className='text-sm font-medium truncate'>
                    {formData.first_name || formData.last_name
                      ? `${formData.first_name || ''} ${formData.last_name || ''}`.trim()
                      : t('employee.first_name')}
                  </p>
                  <p className='text-muted-foreground text-xs'>
                    {formData.work_email ||
                      formData.personal_email ||
                      t('employee.email_address')}
                  </p>
                  <p className="text-xs text-gray-500 mt-4 w-full">{t('common.supported_file_types_png_jpg')}</p>
                </div>
                <input
                  ref={fileInputRef}
                  type='file'
                  accept='image/jpeg,image/png'
                  onChange={handleFileUpload}
                  className='hidden'
                />
              </div>

              {personalDetailsFields.map(({ label, field, required }) => (
                <div key={field} className={`space-y-2`}>
                  <Label>
                    {label}
                    {required && <span className='text-destructive -ml-1.5'>*</span>}
                  </Label>
                  {field === 'mobile_no' || field === 'work_phone_no' ? (
                    <PhoneInput
                      country={!employeeId && formData[field as keyof typeof formData] ? undefined : defaultCountry}
                      value={formData[field] || ''}
                      onChange={(phone: string, data: any) => {
                        const newCountry = data?.countryCode;

                        const isCountryChanged =
                          newCountry && lastCountry && newCountry !== lastCountry;

                        // -----------------------------------
                        // 1️⃣ If country changed → clear error
                        // -----------------------------------
                        if (isCountryChanged) {
                          clearError(field);   // remove red error
                        }

                        // Update last country
                        if (newCountry) {
                          setLastCountry(newCountry);
                        }

                        // -----------------------------------
                        // 2️⃣ Update dialCode / ISO first
                        // -----------------------------------
                        if (data && typeof data === "object") {
                          if ("dialCode" in data) {
                            if (field === "mobile_no") setPhoneCountryCodeMobile(data.dialCode);
                            else setPhoneCountryCodeWork(data.dialCode);
                          }

                          if ("countryCode" in data) {
                            if (field === "mobile_no") setPhoneIsoMobile(data.countryCode);
                            else setPhoneIsoWork(data.countryCode);
                          }
                        }

                        // -----------------------------------
                        // 3️⃣ Only validate when phone number actually changes
                        // -----------------------------------
                        if (!isCountryChanged) {
                          handleChange(field, phone); // Validate ONLY on typing
                        } else {
                          // If only country changed, update value without validating
                          setFormData((prev: any) => ({ ...prev, [field]: phone }));
                        }
                      }}
                      inputProps={{
                        name: field,
                        required,
                        autoFocus: false,
                      }}
                      containerClass='w-full'
                      inputClass={`flex items-center border border-gray-300  rounded-md overflow-hidden bg-white ${errors[field] ? 'ring-1 ring-destructive' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
                      buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
                      dropdownClass='overflow-auto top-8'
                      enableSearch={true}
                    />
                  ) : (
                    <Input
                      placeholder={`${t('common.enter')} ${label}`}
                      value={formData[field as keyof typeof formData] || ''}
                      onChange={(e) => handleChange(field, e.target.value)}
                      disabled={field === 'employee_id' && type === 'edit'}
                      aria-invalid={!!errors[field]}
                      aria-describedby={`${field}-error`}
                    //  maxLength={50}
                    // minLength={5}
                    />
                  )}
                  <div className="h-[24px]">
                    {errors[field] && (
                      <p
                        id={`${field}-error`}
                        className='text-destructive mt-1 flex items-center gap-1 text-xs'
                      >
                        <AlertCircle className='h-4 w-4' />
                        {errors[field]}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              <div className='space-y-2'>
                <Label>
                  {t('employee.country')}<span className='text-destructive'></span>
                </Label>
                <Select
                  value={formData.country}
                  open={countrySelectOpen}
                  onOpenChange={(open) => {
                    setCountrySelectOpen(open)
                    if (!open) setCountrySearchTerm('')
                    if (open) setTimeout(() => countrySearchRef.current?.focus(), 30)
                  }}
                  onValueChange={(val) => handleCountrySelect(val)}
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder={
                      userCountry ? (
                        <span className="text-black">{userCountry}</span>
                      ) : (
                        t('common.select_country')
                      )
                    }
                    />
                  </SelectTrigger>
                  <SelectContent side='bottom'>
                    <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                      <input
                        ref={countrySearchRef}
                        className='w-full rounded border p-1 text-sm'
                        placeholder={t('common.searching')}
                        value={countrySearchTerm}
                        onChange={(e) => { e.stopPropagation(); setCountrySearchTerm(e.target.value) }}
                        onMouseDown={(e) => e.stopPropagation()}
                        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') setCountrySelectOpen(false) }}
                      />
                    </div>
                    {/* 👇 Scrollable wrapper for country list */}
                    <div className="max-h-64 overflow-y-auto">
                      {filteredCountries.length > 0 ? (
                        filteredCountries.map((c) => (
                          <SelectItem key={c.value} value={c.value} className="text-xs sm:text-md lg:text-[14px] pr-2 sm:pr-3 cursor-pointer">
                            {c.label}
                          </SelectItem>
                        ))
                      ) : (
                        <div className="text-muted-foreground px-4 py-2 text-sm">
                          {t('common.no_data_found')}
                        </div>
                      )}
                    </div>
                  </SelectContent>
                </Select>
                <div className="h-[24px]">
                  {errors.country && (
                    <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.country}
                    </p>
                  )}
                </div>
              </div>

              <div className='space-y-2'>
                <Label>
                  {t('employee.state')}<span className='text-destructive'></span>
                </Label>
                <Select
                  value={formData.state}
                  open={stateSelectOpen}
                  onOpenChange={(open) => {
                    setStateSelectOpen(open)
                    if (!open) setStateSearchTerm('')
                    if (open) setTimeout(() => stateSearchRef.current?.focus(), 30)
                  }}
                  onValueChange={(val) => handleStateSelect(val)}
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder={t('employee.select_state')} />
                  </SelectTrigger>
                  <SelectContent side='bottom'>
                    <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                      <input
                        ref={stateSearchRef}
                        className='w-full rounded border p-1 text-sm'
                        placeholder={t('common.searching')}
                        value={stateSearchTerm}
                        onChange={(e) => { e.stopPropagation(); setStateSearchTerm(e.target.value) }}
                        onMouseDown={(e) => e.stopPropagation()}
                        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') setStateSelectOpen(false) }}
                      />
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {states.length === 0 ? (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>{t('common.no_data_found')}</div>
                      ) : filteredStates.length > 0 ? (
                        filteredStates.map((s) => (
                          <SelectItem key={s.value} value={s.value} className="text-xs sm:text-md lg:text-[14px] pr-2 sm:pr-3 cursor-pointer">
                            {s.label}
                          </SelectItem>
                        ))
                      ) : (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>
                          {t('common.no_data_found')}
                        </div>
                      )}
                    </div>
                  </SelectContent>
                </Select>
                <div className="h-[24px]">
                  {errors.state && (
                    <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.state}
                    </p>
                  )}
                </div>
              </div>

              <div className='space-y-2'>
                <Label>
                  {t('employee.city')}<span className='text-destructive'></span>
                </Label>
                <Select
                  value={formData.city}
                  open={citySelectOpen}
                  onOpenChange={(open) => {
                    setCitySelectOpen(open)
                    if (!open) setCitySearchTerm('')
                    if (open) setTimeout(() => citySearchRef.current?.focus(), 30)
                  }}
                  onValueChange={(val) => handleCitySelect(val)}
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder={t('employee.select_city')} />
                  </SelectTrigger>
                  <SelectContent side='bottom'>
                    <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                      <input
                        ref={citySearchRef}
                        className='w-full rounded border p-1 text-sm'
                        placeholder={t('common.searching')}
                        value={citySearchTerm}
                        onChange={(e) => { e.stopPropagation(); setCitySearchTerm(e.target.value) }}
                        onMouseDown={(e) => e.stopPropagation()}
                        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') setCitySelectOpen(false) }}
                      />
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {cities.length === 0 ? (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>No data found</div>
                      ) : filteredCities.length > 0 ? (
                        filteredCities.map((c) => (
                          <SelectItem key={c.value} value={c.value} className="text-xs sm:text-md lg:text-[14px] pr-2 sm:pr-3 cursor-pointer">
                            {c.label}
                          </SelectItem>
                        ))
                      ) : (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>
                          {t('common.no_data_found')}
                        </div>
                      )}
                    </div>
                  </SelectContent>
                </Select>
                <div className="h-[24px]">
                  {errors.city && (
                    <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.city}
                    </p>
                  )}
                </div>
              </div>

              <div className='space-y-2'>
                <Label>
                  {t('employee.address')}<span className='text-destructive'></span>
                </Label>
                <Textarea
                  placeholder={t('employee.enter_address')}
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  className={`h-20 w-full resize-none px-3 py-2 text-sm leading-tight`}
                  aria-invalid={!!errors.address}
                  aria-describedby='address-error'
                  maxLength={300}
                />
                <div className="h-[24px]">
                  {errors.address && (
                    <p
                      id='address-error'
                      className='text-destructive mt-1 flex items-center gap-1 text-xs'
                    >
                      <AlertCircle className='h-4 w-4' />
                      {errors.address}
                    </p>
                  )}
                </div>
              </div>
              <div className='space-y-2'>
                <Label>{t('employee.timezone')}</Label>
                <Select
                  value={formData.timezone_id}
                  open={timezoneSelectOpen}
                  onOpenChange={(open) => {
                    setTimezoneSelectOpen(open)
                    if (!open) {
                      setTimezoneSearchTerm('') // Clear search when dropdown closes
                    }
                  }}
                  onValueChange={(val) => {
                    handleChange('timezone_id', val)
                    setTimezoneSearchTerm('')
                    setTimezoneSelectOpen(false)
                  }}
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder={
                      userTimezone ? (
                        <span className="text-black">{userTimezone}</span>
                      ) : (
                        t('employee.select_timezone')
                      )
                    } />
                  </SelectTrigger>
                  <SelectContent side='bottom'>
                    <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                      <input
                        className='w-full rounded border p-1 text-sm'
                        placeholder={t('common.searching')}
                        value={timezoneSearchTerm}
                        onChange={(e) => {
                          e.stopPropagation()
                          setTimezoneSearchTerm(e.target.value)
                        }}
                        onMouseDown={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          e.stopPropagation()
                          if (e.key === 'Escape') {
                            setTimezoneSelectOpen(false)
                          }
                        }}
                        onFocus={(e) => e.stopPropagation()}
                        autoFocus={false}
                      />
                    </div>
                    {/* Scrollable List */}
                    <div className='max-h-64 overflow-y-auto'>
                      {filteredUserTimezone.length > 0 ? (
                        filteredUserTimezone.map((time) => (
                          <SelectItem key={time.id} value={time.id.toString()} className='text-xs sm:text-md lg:text-[14px] pr-2 sm:pr-3 cursor-pointer'>
                            {time.name}
                          </SelectItem>
                        ))
                      ) : (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>
                          {t('common.no_data_found')}
                        </div>
                      )}
                    </div>
                  </SelectContent>
                </Select>
                <div className="h-[24px]">
                  {errors.timezone && (
                    <p
                      id='timezone-error'
                      className='text-destructive mt-1 flex items-center gap-1 text-xs'
                    >
                      <AlertCircle className='h-4 w-4' />
                      {errors.timezone}
                    </p>
                  )}
                </div>
              </div>
              {companyData?.crm_type === "homeBuilder" &&
                <div className='space-y-2'>
                  <Label htmlFor="salesAgentCheckbox" className='cursor-pointer'>{t('employee.sales_agent')}</Label>
                  <Checkbox
                    id="salesAgentCheckbox"
                    className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none"
                    checked={formData.is_sales_agent === "1"}
                    onCheckedChange={(checked) =>
                      handleChange('is_sales_agent', checked ? "1" : "0")
                    }
                  />
                </div>
              }
            </div>
          </section>

          <section className='px-2 mb-1'>
            <h2 className='mb-4 border-b-1 border-[#D5D7DA] pb-2 text-lg font-semibold'>
              {t('employee.work_details')}
            </h2>
            <div className='grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label>
                  {t('employee.job_title')}<span className='text-destructive'></span>
                </Label>
                <Input
                  placeholder={t('employee.enter_job_title')}
                  value={formData.job_title}
                  onChange={(e) => handleChange('job_title', e.target.value)}
                  aria-invalid={!!errors.job_title}
                  aria-describedby='job_title-error'
                />
                <div className="h-[24px]">
                  {errors.job_title && (
                    <p
                      id='job_title-error'
                      className='text-destructive mt-1 flex items-center gap-1 text-xs'
                    >
                      <AlertCircle className='h-4 w-4' />
                      {errors.job_title}
                    </p>
                  )}
                </div>
              </div>
              <div className='space-y-2'>
                <Label>{t('employee.role')}<span className='text-destructive -ml-1.5'>*</span></Label>
                <Select
                  value={formData.role_id}
                  onValueChange={(val) => handleChange('role_id', val)}
                // required
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder={t('employee.select_role')} />
                  </SelectTrigger>
                  <SelectContent className='scrollbar-thin z-50 max-h-60 overflow-y-auto '>
                    {selectedRoleId.map((role) => (
                      <SelectItem key={role.id} value={role.id.toString()} className='cursor-pointer'>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="h-[24px]">
                  {errors.role_id && (
                    <p
                      id='job_title-error'
                      className='text-destructive mt-1 flex items-center gap-1 text-xs'
                    >
                      <AlertCircle className='h-4 w-4' />
                      {errors.role_id}
                    </p>
                  )}
                </div>
              </div>

              <div className='space-y-2'>
                <Label>
                  {t('employee.allocated_phone')}<span className='text-destructive'></span>
                </Label>
                <Select
                  value={formData.phone_no}
                  open={phoneSelectOpen}
                  onOpenChange={(open) => {
                    setPhoneSelectOpen(open)
                    if (!open) {
                      setPhoneSearchTerm('') // Clear search when dropdown closes
                    }
                  }}
                  onValueChange={(val) => {
                    handleChange('phone_no', val)
                    setSelectedPhoneId(val)
                    setPhoneSearchTerm('')
                    setPhoneSelectOpen(false)
                  }}
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder={
                      userPhoneNo ? (
                        <span className="text-black">{userPhoneNo}</span>
                      ) : (
                        t('employee.select_phone')
                      )
                    }
                    />
                  </SelectTrigger>
                  <SelectContent side='bottom' >
                    <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                      <input
                        className='w-full rounded border p-1 text-sm'
                        placeholder={t('common.search')}
                        value={phoneSearchTerm}
                        onChange={(e) => {
                          e.stopPropagation()
                          setPhoneSearchTerm(e.target.value)
                          fetchPhoneOptionsbySearch(e.target.value)
                        }}
                        onMouseDown={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          e.stopPropagation()
                          if (e.key === 'Escape') {
                            setPhoneSelectOpen(false)
                          }
                        }}
                        onFocus={(e) => e.stopPropagation()}
                        autoFocus={false}
                      />
                    </div>
                    {filteredPhones.length > 0 ? (
                      filteredPhones.map((c) => (
                        <SelectItem key={c.value} value={c.value} className='cursor-pointer'>
                          {c.label}
                        </SelectItem>
                      ))
                    ) : (
                      <div className='text-muted-foreground px-4 py-2 text-sm'>
                        {t('common.no_data_found')}
                      </div>
                    )}
                  </SelectContent>
                </Select>
                <div className="h-[24px]">
                  {errors.phoneNo && (
                    <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.phoneNo}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          <div className='flex justify-end gap-4 px-2'>
            <Button
              type='button'
              variant='outline'
              className='px-6'
              onClick={resetForm}
              disabled={loading}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type='submit'
              className='rounded-md bg-[var(--crm-btn-color)] px-4 py-2 text-white'
              disabled={loading}
            >
              {submitButtonLabel}
            </Button>
          </div>
        </form>
      )}
    </>
  )
}