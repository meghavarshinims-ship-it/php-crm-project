import { SetStateAction, useEffect, useRef, useState } from 'react'
import { AxiosError } from 'axios'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertCircle, EyeIcon, EyeOffIcon, Pencil, X } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { toast } from 'sonner'
import { createEmployee, getAllRoleId, getAllTime, getEmployeeById, getUserLocation, updateEmployee, updateEmployeeProfile } from '@/api/Employee'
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

export default function EmployeeForm({ type = 'add' }: { type: string }) {
  let params: any
  let employeeId: any
  if (type === 'edit') {
    params = useParams({
      from: '/$identifier/_authenticated/employees/edit/$employeeId',
    })
    employeeId = params.employeeId ? Number(params.employeeId) : null
  }

  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false }) // to build the path if needed

  const [formData, setFormData] = useState({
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

  const [loading, setLoading] = useState(false)
  const [loadingStatic, setLoadingStatic] = useState(true)
  const [loadingPhone, setloadingPhone] = useState(true)
  const companyData = JSON.parse(localStorage.getItem('company_data') || '{}')

  // New: detect user country and phone dial code (same approach as sign-up)
  const [defaultCountry, setDefaultCountry] = useState<string>('in')
  const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>('91')
  const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>('91')
  const [phoneCountryCodeEmergency, setPhoneCountryCodeEmergency] = useState<string>('91')

  // Options for selects
  const [countries, setCountries] = useState<
    { label: string; value: string }[]
  >([])

  // Options for Allocated Phone
  const [allocatedphone, setAllocatePhone] = useState<
    { label: string; value: string }[]
  >([])
  const [states, setStates] = useState<{ label: string; value: string }[]>([])
  const [cities, setCities] = useState<{ label: string; value: string }[]>([])

  // Selected ids for dynamic fetching
  const [selectedCountryId, setSelectedCountryId] = useState<string>('')
  const [, setSelectedPhoneId] = useState<string>('')
  const [selectedStateId, setSelectedStateId] = useState<string>('')
  const [profileFile, setProfileFile] = useState<File | null>(null) // actual file for API
  // const [preview, setPreview] = useState<string | null>(null)
  const [currentEmployeeId, setCurrentEmployeeId] = useState<number | null>(
    employeeId
  )

  const [removeProfile, setRemoveProfile] = useState(false)
  const [timezoneSearchTerm, setTimeZoneSearchTerm] = useState('')
  const [timezoneSelectOpen, setTimezoneSelectOpen] = useState(false)
  const [countrySearchTerm, setCountrySearchTerm] = useState('')
  const [phoneSearchTerm, setPhoneSearchTerm] = useState('')
  const [stateSearchTerm, setStateSearchTerm] = useState('')
  const [citySearchTerm, setCitySearchTerm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [countrySelectOpen, setCountrySelectOpen] = useState(false)
  const [phoneSelectOpen, setPhoneSelectOpen] = useState(false)
  const [stateSelectOpen, setStateSelectOpen] = useState(false)
  const [citySelectOpen, setCitySelectOpen] = useState(false)
  const [selectedTimeZone, setSelectedTimeZone] = useState<Array<any>>(
    [] as any
  )
  const [selectedRoleId, setSelectedRoleId] = useState<Array<any>>([] as any)
  const [userCountry, setUserCountry] = useState('');
  const [userPhoneNo, setUserPhone] = useState('');
  const [userTimezone, setUserTimezone] = useState('');
  const [passwordTouched, setPasswordTouched] = useState(false)

  const [countryChangedByUser, setCountryChangedByUser] = useState(false);
  const [stateChangedByUser, setStateChangedByUser] = useState(false);

  const [loadingStates, setLoadingStates] = useState<boolean>(false)
  const [loadingCities, setLoadingCities] = useState<boolean>(false)

  // Country select onChange
  const handleCountryChange = (value: string) => {
    setFormData((prev) => ({ ...prev, country: value }));
    setSelectedCountryId(value);
    setCountryChangedByUser(true);

    // Reset state and city when user manually changes country
    setFormData((prev) => ({ ...prev, state: '', city: '' }));
    setSelectedStateId('');
    setStates([]);
    setCities([]);
  };

  // State select onChange
  const handleStateChange = (value: string) => {
    setFormData((prev) => ({ ...prev, state: value }));
    setSelectedStateId(value);
    setStateChangedByUser(true);

    // Reset city when user manually changes state
    setFormData((prev) => ({ ...prev, city: '' }));
    setCities([]);
  };

  useEffect(() => {
    if (!currentEmployeeId) return

    const loadEmployeeAndCascadeData = async () => {
      setLoading(true)
      try {
        const emp = await getEmployeeById(currentEmployeeId)
        setUserPhone(emp.phone_no)
        const ensureDialPrefixed = (raw: any, dialFallback: string) => {
          if (!raw) return ''
          const digits = String(raw).replace(/\D/g, '')
          if (!digits) return ''
          const dial = String(dialFallback || '').replace(/\D/g, '')
          if (!dial) return digits
          if (digits.startsWith(dial)) return digits
          return dial + digits
        }

        const detectAndSetDial = (
          normalizedDigits: string,
          setDial: (d: string) => void,
          fallback: string
        ) => {
          if (!normalizedDigits) return
          const digits = normalizedDigits.replace(/\D/g, '')
          if (!digits) return
          if (digits.length <= 10) {
            setDial(fallback || '91')
            return
          }
          const dialLen = digits.length - 10
          const dial = digits.slice(0, dialLen)
          setDial(dial || fallback || '91')
        }

        const mobileWithDial = ensureDialPrefixed(
          emp.mobile_no || '',
          phoneCountryCodeMobile
        )
        const workWithDial = ensureDialPrefixed(
          emp.work_phone_no || '',
          phoneCountryCodeWork
        )
        const emergencyWithDial = ensureDialPrefixed(
          emp.emergency_mobile_no || '',
          phoneCountryCodeEmergency
        )

        const empData = {
          username: emp.username || '',
          password: '',
          first_name: emp.first_name || '',
          last_name: emp.last_name || '',
          work_email: emp.work_email || '',
          personal_email: emp.personal_email || null,
          mobile_no:
            mobileWithDial ||
            (emp.mobile_no ? String(emp.mobile_no).replace(/\D/g, '') : '') ||
            '',
          work_phone_no:
            workWithDial ||
            (emp.work_phone_no ? String(emp.work_phone_no).replace(/\D/g, '') : '') ||
            '',
          employee_id: emp.employee_id || '',
          country: emp.country_id ? String(emp.country_id) : '',
          state: emp.state_id ? String(emp.state_id) : '',
          city: emp.city_id ? String(emp.city_id) : '',
          address: emp.address || '',
          timezone_id: emp.timezone_id || '',
          role_id: emp.role_id ? String(emp.role_id) : '',
          dob: emp.date_of_birth ? emp.date_of_birth.split('T')[0] : '',
          job_title: emp.job_title || '',
          employee_role: emp.employee_role || '',
          salary_type: emp.salary_type || '',
          current_pay: emp.current_pay || '',
          salary_effective_date: emp.salary_effective_date
            ? emp.salary_effective_date.split('T')[0]
            : '',
          emergency_first_name: emp.emergency_first_name || '',
          emergency_last_name: emp.emergency_last_name || '',
          emergency_email: emp.emergency_email || '',
          emergency_mobile_no:
            emergencyWithDial ||
            (emp.emergency_mobile_no ? String(emp.emergency_mobile_no).replace(/\D/g, '') : '') ||
            '',
          emergency_relationship: emp.emergency_relationship || '',
          profile_picture: emp.profile_picture || '',
          calendar_id: emp.calendar_id || '',
          language_id: emp.language_id || '',
          signature_description: emp.signature_description || '',
          is_signature_enabled: emp.is_signature_enabled ? 1 : 0,
          is_signature_quoted: emp.is_signature_quoted ? 1 : 0,
          is_sales_agent: emp.is_sales_agent === 1 ? '1' : '0',
        }

        // Update dial state from normalized digits so phone selector stays consistent
        if (mobileWithDial)
          detectAndSetDial(mobileWithDial, setPhoneCountryCodeMobile, phoneCountryCodeMobile)
        if (workWithDial)
          detectAndSetDial(workWithDial, setPhoneCountryCodeWork, phoneCountryCodeWork)
        if (emergencyWithDial)
          detectAndSetDial(
            emergencyWithDial,
            setPhoneCountryCodeEmergency,
            phoneCountryCodeEmergency
          )

        // Load cascade data sequentially and set form data at the end
        if (empData.country) {
          try {
            setLoadingStates(true)
            const statesRes = await getStatesByCountry(Number(empData.country))
            const statesData = statesRes.map((s: { id: number; name: string }) => ({
              label: s.name,
              value: String(s.id),
            }))
            setStates(statesData)
          } catch (error) {
            console.error('Error loading states:', error)
            toast.error('Failed to load states.', { duration: 3000 })
          } finally {
            setLoadingStates(false)
          }

          if (empData.state) {
            try {
              setLoadingCities(true)
              const citiesRes = await getCitiesByState(Number(empData.state))
              const citiesData = citiesRes.map((c: { id: number; name: string }) => ({
                label: c.name,
                value: String(c.id),
              }))
              setCities(citiesData)
            } catch (error) {
              console.error('Error loading cities:', error)
              toast.error('Failed to load cities.', { duration: 3000 })
            } finally {
              setLoadingCities(false)
            }
          }
        }

        // Set form data AFTER all options are loaded
        setFormData(empData as any)

        // Set selected IDs
        setSelectedCountryId(empData.country)
        setSelectedStateId(empData.state)

      } catch (error) {
        console.error('Error loading employee:', error)
        toast.error('Failed to load employee data.', { duration: 3000 })
      } finally {
        setLoading(false)
      }
    }

    loadEmployeeAndCascadeData()
  }, [currentEmployeeId])

  useEffect(() => {
    // Force re-render of Select components when states are loaded and we have a state value
    if (
      currentEmployeeId &&
      states.length > 0 &&
      formData.state &&
      !selectedStateId
    ) {
      setSelectedStateId(formData.state)
    }
  }, [states, formData.state, currentEmployeeId, selectedStateId])

  useEffect(() => {
    if (currentEmployeeId && cities.length > 0 && formData.city) {
      cities.some((city) => city.value === formData.city)

    }
  }, [cities, formData.city, currentEmployeeId])

  // Detect user's country & dial code on mount (same logic as signup)
  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const resp = await fetch('https://ipapi.co/json/')
        const data = await resp.json()
        if (data?.country_code) {
          const detected = String(data.country_code).toLowerCase()
          setDefaultCountry(detected || 'in')
          if (data?.country_calling_code) {
            const dial = String(data.country_calling_code).replace('+', '')
            setPhoneCountryCodeMobile(dial || '91')
            setPhoneCountryCodeWork(dial || '91')
            setPhoneCountryCodeEmergency(dial || '91')
          }
        }
      } catch (e) {
        console.warn('Could not auto-detect country, falling back to server location')
      }
    }
    detectUserCountry()
  }, [])

  useEffect(() => {
    getAllTime().then((timeZones: SetStateAction<any[]>) => {
      setSelectedTimeZone(timeZones)
    })
    getAllRoleId().then((roleIds: SetStateAction<any[]>) => {
      setSelectedRoleId(roleIds)
    })
  }, [])

  useEffect(() => {
    setCurrentEmployeeId(employeeId)
  }, [employeeId])

  useEffect(() => {
    getUserLocation().then((res) => {
      setSelectedCountryId(res?.country?.id ? String(res?.country?.id) : '')
      setUserCountry(res?.country?.name)
      setUserTimezone(res?.timezone?.name)
      if (res?.country?.phone_code) {
        setPhoneCountryCodeMobile(String(res.country.phone_code))
        setPhoneCountryCodeWork(String(res.country.phone_code))
        setPhoneCountryCodeEmergency(String(res.country.phone_code))
      }
    })
  }, [])

  // Load static options (countries)
  useEffect(() => {
    const fetchStaticOptions = async () => {
      try {
        const countriesRes = await getCountries()
        setCountries(
          countriesRes.map((c: { id: number; name: string }) => ({
            label: c.name,
            value: String(c.id),
          }))
        )
      } catch (err) {
        toast.error(t('common.failed_to_load_countries'), { duration: 3000 })
      } finally {
        setLoadingStatic(false)
      }
    }
    fetchStaticOptions()
  }, [])

  useEffect(() => {
    const fetchPhoneOptions = async () => {
      try {
        const phoneRes = await getAllocatedPhones()
        setAllocatePhone(
          phoneRes.map((c: { friendly_name: string }) => ({
            label: c.friendly_name,
            value: String(c.friendly_name),
          }))
        )
      } catch (err) {
        toast.error(t('common.failed_to_load_phone_nos'), { duration: 3000 })
      } finally {
        setloadingPhone(false)
      }
    }
    fetchPhoneOptions()
  }, [])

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
      toast.error(t('common.failed_to_load_phone_nos'), { duration: 3000 })
    } finally {
      setloadingPhone(false)
    }
  }

  // Filtered arrays for options
  const filteredStates = states.filter((s) =>
    s.label.toLowerCase().includes(stateSearchTerm.toLowerCase())
  )
  const filteredCities = cities.filter((c) =>
    c.label.toLowerCase().includes(citySearchTerm.toLowerCase())
  )
  const filteredCountries = countries.filter((c) =>
    c.label.toLowerCase().includes(countrySearchTerm.toLowerCase())
  )
  const filteredPhones = allocatedphone.filter((c) =>
    c.label.toLowerCase().includes(phoneSearchTerm.toLowerCase())
  )
  const filteredUserTimezone = selectedTimeZone.filter((c) =>
    c.name.toLowerCase().includes(timezoneSearchTerm.toLowerCase())
  )

  useEffect(() => {
    if (!selectedCountryId) {
      setStates([])
      setCities([])
      return
    }

    // Skip if this is the initial load in edit mode and we already have states
    if (
      currentEmployeeId &&
      states.length > 0 &&
      formData.country === selectedCountryId
    ) {
      return
    }

    const fetchStates = async () => {
      setLoadingStates(true)
      try {
        const res = await getStatesByCountry(Number(selectedCountryId))
        const statesData = res.map((s: { id: number; name: string }) => ({
          label: s.name,
          value: String(s.id),
        }))
        setStates(statesData)

        // Only clear form data if not in edit mode or if country actually changed
        if (!currentEmployeeId || formData.country !== selectedCountryId) {
          setCities([])
          setFormData((prev) => ({ ...prev, state: '', city: '' }))
        }
      } catch (error) {
        console.error('Error in country change:', error)
        toast.error(t('common.failed_to_load_states'), { duration: 3000 })
      } finally {
        setLoadingStates(false)
      }
    }

    fetchStates()
  }, [selectedCountryId])

  // Handle state changes - FIXED to work in both add and edit mode
  useEffect(() => {
    if (!selectedStateId) {
      setCities([])
      return
    }

    // Skip if this is the initial load in edit mode and we already have cities
    if (
      currentEmployeeId &&
      cities.length > 0 &&
      formData.state === selectedStateId
    ) {
      return
    }

    const fetchCities = async () => {
      setLoadingCities(true)
      try {
        const res = await getCitiesByState(Number(selectedStateId))
        const citiesData = res.map((c: { id: number; name: string }) => ({
          label: c.name,
          value: String(c.id),
        }))
        setCities(citiesData)

        // Only clear form data if not in edit mode or if state actually changed
        if (!currentEmployeeId || formData.state !== selectedStateId) {
          setFormData((prev) => ({ ...prev, city: '' }))
        }
      } catch (error) {
        console.error('Error in state change:', error)
        toast.error(t('common.failed_to_load_cities'), { duration: 3000 })
      } finally {
        setLoadingCities(false)
      }
    }

    fetchCities()
  }, [selectedStateId])

  useEffect(() => {
    if (cities.length) {
      const cityExists = cities.some((c) => c.value === formData.city)
      if (!cityExists) {
        setFormData((prev) => ({ ...prev, city: '' }))
      }
    }
  }, [cities, formData.city])

  // When country changes
  useEffect(() => {
    if (!formData.country) {
      setStates([]);
      setCities([]);
      return;
    }

    const fetchStates = async () => {
      try {
        const statesRes: { id: number; name: string }[] = await getStatesByCountry(Number(formData.country));
        const statesData = statesRes.map((s) => ({ label: s.name, value: String(s.id) }));
        setStates(statesData);

        // Only reset state + city if user changed country manually
        if (countryChangedByUser) {
          setFormData((prev) => ({ ...prev, state: '', city: '' }));
          setSelectedStateId('');
        }
      } catch (error) {
        console.error('Error fetching states:', error);
        toast.error('Failed to load states.', { duration: 3000 });
      }
    };

    fetchStates();
  }, [formData.country, countryChangedByUser]);

  // When state changes
  useEffect(() => {
    if (!formData.state) {
      setCities([]);
      return;
    }

    const fetchCities = async () => {
      try {
        const citiesRes: { id: number; name: string }[] = await getCitiesByState(Number(formData.state));
        const citiesData = citiesRes.map((c) => ({ label: c.name, value: String(c.id) }));
        setCities(citiesData);

        // Only reset city if user changed state manually
        if (stateChangedByUser) {
          setFormData((prev) => ({ ...prev, city: '' }));
        }
      } catch (error) {
        console.error('Error fetching cities:', error);
        toast.error('Failed to load cities.', { duration: 3000 });
      }
    };

    fetchCities();
  }, [formData.state, stateChangedByUser]);

  const { errors, validateForm, handleChange } =
    useEmployeeFormValidator(formData, setFormData, employeeId, phoneCountryCodeMobile, phoneCountryCodeWork);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error(t('common:invalid_image'), { duration: 3000 })
      return
    }
    setRemoveProfile(false)
    setProfileFile(file)

    const previewUrl = URL.createObjectURL(file)
    // setPreview(previewUrl);

    setFormData((prev) => ({
      ...prev,
      profile_picture: previewUrl,
    }))
  }

  const resetForm = () => {
    navigate({ to: `/${identifier}/employees` })
  }

  useEffect(() => {
    if (type === "add" && selectedCountryId && !formData.country) {
      setFormData((prev) => ({
        ...prev,
        country: selectedCountryId, // auto-apply detected default
      }));
    }
  }, [type, selectedCountryId, formData.country]);


  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!validateForm()) {
      return
    }
    setLoading(true)

    try {
      if (employeeId) {
        const allFields: Record<string, any> = {
          username: formData.username,
          first_name: formData.first_name,
          last_name: formData.last_name,
          work_email: formData.work_email,
          personal_email: (formData.personal_email != '') ? formData.personal_email : null,
          mobile_no: formData.mobile_no,
          work_phone_no: formData.work_phone_no,
          country_id: formData.country ? Number(formData.country) : undefined,
          state_id: formData.state ? Number(formData.state) : undefined,
          city_id: formData.city ? Number(formData.city) : undefined,
          role_id: formData.role_id ? Number(formData.role_id) : undefined,
          timezone_id: formData.timezone_id
            ? Number(formData.timezone_id)
            : undefined,
          language_id: formData.language_id
            ? Number(formData.language_id)
            : undefined,
          address: formData.address,
          date_of_birth: formData.dob || undefined,
          job_title: formData.job_title,
          employee_role: formData.employee_role || undefined,
          salary_type: formData.salary_type || undefined,
          current_pay: formData.current_pay
            ? Number(formData.current_pay)
            : undefined,
          salary_effective_date: formData.salary_effective_date || undefined,
          emergency_first_name: formData.emergency_first_name || undefined,
          emergency_last_name: formData.emergency_last_name || undefined,
          emergency_email: formData.emergency_email || undefined,
          emergency_mobile_no: formData.emergency_mobile_no || undefined,
          emergency_relationship: formData.emergency_relationship || undefined,
          is_sales_agent: formData.is_sales_agent === '1' ? 1 : 0,
          phone_no: formData.phone_no || undefined,
        }

        // Add password only if provided
        if (formData.password && formData.password.trim()) {
          allFields.password = formData.password
        }

        // Remove undefined/null/empty values
        Object.keys(allFields).forEach((key) => {
          const val = allFields[key]
          // if (
          //   val === undefined ||
          //   val === null ||
          //   (typeof val === 'string' && val.trim() === '')
          // ) {
          if (val === undefined) {
            delete allFields[key]
          }
        })

        await updateEmployee(employeeId, allFields)

        // Handle profile picture separately if needed
        if (profileFile || removeProfile) {
          const profilePayload = new FormData()
          profilePayload.append('employee_id', String(employeeId))
          profilePayload.append('first_name', formData.first_name || '')
          profilePayload.append('last_name', formData.last_name || '')
          if (profileFile) {
            profilePayload.append('profile_picture', profileFile)
          }
          profilePayload.append('remove_profile_picture', '1')
          await updateEmployeeProfile(profilePayload)
        }

        toast.success(t('employee.suceessfully_updated'), { duration: 3000 })
        navigate({ to: `/${identifier}/employees` })
      } else {
        // ADD MODE
        const formDataPayload = new FormData()

        Object.entries(formData).forEach(([key, value]) => {
          if (
            value !== '' &&
            value !== null &&
            value !== undefined &&
            key !== 'profile_picture'
          ) {
            formDataPayload.append(key, String(value))
          }
        })

        // Add location IDs
        if (formData.country) {
          formDataPayload.append('country_id', formData.country)
        }
        if (formData.state) {
          formDataPayload.append('state_id', formData.state)
        }
        if (formData.city) {
          formDataPayload.append('city_id', formData.city)
        }
        if (profileFile) {
          formDataPayload.append('profile_picture', profileFile)
        }

        console.log("Created Data:", formDataPayload)
        await createEmployee(formDataPayload)
        toast.success(t('employee.successfully_created'), { duration: 3000 })
        navigate({ to: `/${identifier}/employees` })
      }
    } catch (err: any) {
      const error = err as AxiosError<any>

      const responseMessage =
        error.response?.data?.message ||
        t('employee.something_went_wrong')
      const fieldErrors = error.response?.data?.errors

      if (fieldErrors && typeof fieldErrors === 'object') {
        const messages = Object.values(fieldErrors)
          .flat()
          .filter((msg): msg is string => typeof msg === 'string')
        if (messages.length > 0) {
          messages.forEach((msg) => toast.error(msg, { duration: 3000 }))
        } else {
          toast.error(responseMessage, { duration: 3000 })
        }
      } else {
        toast.error(responseMessage, { duration: 3000 })
      }
    } finally {
      setLoading(false)
    }
  }

  const submitButtonLabel = loading
    ? currentEmployeeId
      ? 'Updating...'
      : 'Submitting...'
    : currentEmployeeId
      ? t('common.update')
      : t('common.submit')

  const personalDetailsFields = [
    { label: t('employee.first_name'), field: 'first_name', required: true },
    { label: t('employee.last_name'), field: 'last_name', required: false },
    { label: t('employee.primary_email'), field: 'work_email', required: true },
    { label: t('employee.secondary_email'), field: 'personal_email', required: false },
    { label: t('employee.primary_number'), field: 'mobile_no', required: true },
    { label: t('employee.secondary_number'), field: 'work_phone_no', required: false },
  ]

  if (loadingStatic) return <AddEmployeeSkeleton />
  if (loadingPhone) return <AddEmployeeSkeleton />
  return (
    <form className='space-y-6 py-4' onSubmit={handleSubmit} noValidate autoComplete='off'>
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
                autoComplete='off'
              />

              <button
                type='button'
                onClick={() => setShowPassword((prev) => !prev)}
                className='absolute top-1/2 right-3 -translate-y-1/2 transform'
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeIcon className='h-4 w-4 text-[#64748B]' /> : <EyeOffIcon className='h-4 w-4 text-[#64748B]'/>}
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
                      setFormData((prev) => ({ ...prev, profile_picture: '' }))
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
              <p className="text-xs text-gray-500 mt-4 w-full">Supported file types: PNG, JPG</p>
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
                    handleChange(field, phone)
                    if (data && typeof data === 'object' && 'dialCode' in data) {
                      if (field === 'mobile_no') setPhoneCountryCodeMobile(data.dialCode)
                      else setPhoneCountryCodeWork(data.dialCode)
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
                if (!open) {
                  setCountrySearchTerm('') // Clear search when dropdown closes
                }
              }}
              // onValueChange={(val) => {
              //   handleChange('country', val)
              //   setSelectedCountryId(val)
              //   setCountrySearchTerm('')
              //   setCountrySelectOpen(false)
              // }}
              onValueChange={handleCountryChange}
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder={
                  userCountry ? (
                    <span className="text-black">{userCountry}</span>
                  ) : (
                    t('employee.select_country')
                  )
                }
                />
              </SelectTrigger>
              <SelectContent side='bottom'>
                <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                  <input
                    className='w-full rounded border p-1 text-sm'
                    placeholder={t('common.searching')}
                    value={countrySearchTerm}
                    onChange={(e) => {
                      e.stopPropagation()
                      setCountrySearchTerm(e.target.value)
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      e.stopPropagation()
                      if (e.key === 'Escape') {
                        setCountrySelectOpen(false)
                      }
                    }}
                    onFocus={(e) => e.stopPropagation()}
                    autoFocus={false}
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
                if (!open) {
                  setStateSearchTerm('') // Clear search when dropdown closes
                }
              }}
              // onValueChange={(val) => {
              //   handleChange('state', val)
              //   setSelectedStateId(val)
              //   setStateSearchTerm('')
              //   setStateSelectOpen(false)
              // }}
              onValueChange={handleStateChange}
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder={t('employee.select_state')} />
              </SelectTrigger>
              <SelectContent side='bottom'>
                <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                  <input
                    className='w-full rounded border p-1 text-sm'
                    placeholder={t('common.searching')}
                    value={stateSearchTerm}
                    onChange={(e) => {
                      e.stopPropagation()
                      setStateSearchTerm(e.target.value)
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      e.stopPropagation()
                      if (e.key === 'Escape') {
                        setStateSelectOpen(false)
                      }
                    }}
                    onFocus={(e) => e.stopPropagation()}
                    autoFocus={false}
                  />
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {loadingStates ? (
                    <div className="px-4 py-2 text-sm text-muted-foreground">{t('common.loading')}</div>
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
                if (!open) {
                  setCitySearchTerm('') // Clear search when dropdown closes
                }
              }}
              onValueChange={(val) => {
                handleChange('city', val)
                setCitySearchTerm('')
                setCitySelectOpen(false)
              }}
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder={t('employee.select_city')} />
              </SelectTrigger>
              <SelectContent side='bottom'>
                <div className='sticky top-0 z-10 bg-white px-4 py-2'>
                  <input
                    className='w-full rounded border p-1 text-sm'
                    placeholder={t('common.searching')}
                    value={citySearchTerm}
                    onChange={(e) => {
                      e.stopPropagation()
                      setCitySearchTerm(e.target.value)
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      e.stopPropagation()
                      if (e.key === 'Escape') {
                        setCitySelectOpen(false)
                      }
                    }}
                    onFocus={(e) => e.stopPropagation()}
                    autoFocus={false}
                  />
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {loadingCities ? (
                    <div className="px-4 py-2 text-sm text-muted-foreground">Loading...</div>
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
              className={`h-10 w-full resize-none px-3 py-2 text-sm leading-tight`}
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
                  setTimeZoneSearchTerm('') // Clear search when dropdown closes
                }
              }}
              onValueChange={(val) => {
                handleChange('timezone_id', val)
                setTimeZoneSearchTerm('')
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
                      setTimeZoneSearchTerm(e.target.value)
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

      <section className='px-2'>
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

      <div className='flex justify-end gap-4'>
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
  )
}