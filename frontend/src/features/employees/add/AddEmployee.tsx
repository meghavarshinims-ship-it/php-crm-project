import React, { useEffect, useRef, useState } from 'react'
import { AxiosError } from 'axios'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertCircle, EyeIcon, EyeOffIcon, PlusCircle, Trash2, Upload } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { parsePhoneNumber, getCountries as getLibCountries, getCountryCallingCode } from 'libphonenumber-js'
import { toast } from 'sonner'
import { createEmployee, getAllRoleId, getAllTime, getUserLocation, updateEmployee, updateEmployeeProfile, useEmployee } from '@/api/Employee'
import { getCitiesByState, getCountries, getStatesByCountry, getAllocatedPhones } from '@/api/contact'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { useEmployeeFormValidator } from './validators'
import { useTranslation } from "react-i18next"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Separator } from "@radix-ui/react-separator"
import { Switch } from '@/components/ui/switch'
import {
  CalendarIcon,
  ContactNewIcon,
  DashboardIcon,
  HomeSvgIcon,
  MediaStorageIcon,
  EmployeeSideBarIcon,
  OpportunityNewIcon,
  TicketIcon,
  SurveyLinkIcon,
  EmailMarketingsidebaricon,
  ProductHubIcon,
  SitesNewsidebarIcon,
  SequencesidebarIcon,
  Emailsidebaricon,
  LeadConversionsidebarIcon,
  SalesmonthreportsidebarIcon,
  LostDealsReportsidebarIcon,
  DollorIcon,
  BusinessProfileIcon,
  PhonesidebarIcon,
  SoftwareIcon,
  UserRoleIcon,
  WhatsAppBusinessIcon,
} from '@/components/icons/custom-icons'
import { addNewRoles, addRole, addRolesPermission } from '@/api/userRole'
import { countryPhoneRules } from './phoneRules'
import { PhoneCountrySyncProvider, usePhoneCountrySyncField } from '@/components/phone/PhoneCountrySync'

function AddEmployeeSkeleton() {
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
interface PermissionActionMap {
  add: boolean
  edit: boolean
  view: boolean
  delete: boolean
  access: boolean
}

interface PermissionGroup {
  groupName: string
  modules: PermissionModule[]
}

interface PermissionModule {
  key: string
  label: string
  icon: React.ElementType
  actions: Record<string, number>
}

// ✅ Defined OUTSIDE AddEmployee so React never remounts it on re-render
interface SyncedPhoneInputProps {
  fieldKey: "mobile_no" | "work_phone_no"
  required: boolean
  formData: any
  setFormData: React.Dispatch<React.SetStateAction<any>>
  defaultCountry: string
  phoneIsoMobile: string
  phoneIsoWork: string
  phoneCountryCodeMobile: string
  phoneCountryCodeWork: string
  setPhoneCountryCodeMobile: (v: string) => void
  setPhoneCountryCodeWork: (v: string) => void
  setPhoneIsoMobile: (v: string) => void
  setPhoneIsoWork: (v: string) => void
  lastCountry: string | null
  setLastCountry: (v: string) => void
  clearError: (field: string) => void
  errors: Record<string, string>
  handleChange: (field: string, value: any) => void
}

function SyncedPhoneInput({
  fieldKey,
  required,
  formData,
  setFormData,
  defaultCountry,
  phoneIsoMobile,
  phoneIsoWork,
  phoneCountryCodeMobile,
  phoneCountryCodeWork,
  setPhoneCountryCodeMobile,
  setPhoneCountryCodeWork,
  setPhoneIsoMobile,
  setPhoneIsoWork,
  lastCountry,
  setLastCountry,
  clearError,
  errors,
  handleChange,
}: SyncedPhoneInputProps) {
  const localDialRef = useRef<string>("")
  const localIsoRef = useRef<string>("")

  const syncField = usePhoneCountrySyncField({
    value: formData[fieldKey] || "",
    getLocalDialCode: () => localDialRef.current || (fieldKey === 'mobile_no' ? phoneCountryCodeMobile : phoneCountryCodeWork),
    getLocalIsoCode: () => localIsoRef.current || (fieldKey === 'mobile_no' ? phoneIsoMobile : phoneIsoWork),
    setLocalCountry: ({ dialCode, isoCode }) => {
      if (typeof dialCode === "string") localDialRef.current = dialCode
      if (typeof isoCode === "string") localIsoRef.current = isoCode

      if (fieldKey === "mobile_no") {
        if (dialCode) setPhoneCountryCodeMobile(dialCode)
        if (isoCode) setPhoneIsoMobile(isoCode)
      }
      if (fieldKey === "work_phone_no") {
        if (dialCode) setPhoneCountryCodeWork(dialCode)
        if (isoCode) setPhoneIsoWork(isoCode)
      }
    },
    setValue: (nextValue) => setFormData((prev: any) => ({ ...prev, [fieldKey]: nextValue })),
    defaultCountry,
  })

  return (
    <PhoneInput
      country={(localIsoRef.current || syncField.getSyncedCountryProp() || (fieldKey === "mobile_no" ? phoneIsoMobile : phoneIsoWork) || defaultCountry).toLowerCase()}
      value={formData[fieldKey] || ''}
      onChange={(phone: string, data: any) => {
        const newCountry = data?.countryCode
        const dialCode = data?.dialCode ? String(data.dialCode) : ""
        const isoCode = newCountry ? String(newCountry).toLowerCase() : ""
        if (dialCode) localDialRef.current = dialCode
        if (isoCode) localIsoRef.current = isoCode

        const isCountryChanged = newCountry && lastCountry && newCountry !== lastCountry

        if (isCountryChanged) {
          clearError(fieldKey)
        }

        if (newCountry) {
          setLastCountry(newCountry)
        }

        if (data && typeof data === "object") {
          if (fieldKey === "mobile_no") {
            if (data.dialCode) setPhoneCountryCodeMobile(data.dialCode)
            if (data.countryCode) setPhoneIsoMobile(data.countryCode)
          }

          if (fieldKey === "work_phone_no") {
            if (data.dialCode) setPhoneCountryCodeWork(data.dialCode)
            if (data.countryCode) setPhoneIsoWork(data.countryCode)
          }
        }

        let newPhone = phone
        if (data?.countryCode) {
          const rules = countryPhoneRules[data.countryCode.toUpperCase()]
          if (rules) {
            const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules
            const dialCodeLen = data.dialCode ? data.dialCode.length : 0
            if (phone.length > dialCodeLen + maxDigits) {
              newPhone = phone.substring(0, dialCodeLen + maxDigits)
            }
          }
        }

        if (newPhone !== phone) {
          setFormData((prev: any) => ({ ...prev, [fieldKey]: phone }));
          setTimeout(() => setFormData((prev: any) => ({ ...prev, [fieldKey]: newPhone })), 0);
        } else {
          setFormData((prev: any) => ({ ...prev, [fieldKey]: newPhone }));
        }
        //setFormData((prev: any) => ({ ...prev, [fieldKey]: newPhone }))

        if (dialCode || isoCode) {
          syncField.onCountryChange({ dialCode, isoCode })
        }
      }}
      onBlur={() => {
        handleChange(fieldKey, formData[fieldKey] || '')
      }}
      inputProps={{
        name: fieldKey,
        required,
        autoFocus: false,
      }}
      containerClass='w-full'
      inputClass={`flex items-center border border-gray-300 rounded-md overflow-hidden bg-white ${errors[fieldKey] ? 'ring-1 ring-destructive border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
      buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
      dropdownClass='overflow-auto top-8'
      enableSearch={true}
    />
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
    allocated_phone: ''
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

  //User Role 
  const [permissionList, setPermissionList] = useState<PermissionGroup[]>([])
  const [permissions, setPermissions] = useState<Record<string, PermissionActionMap>>({})
  const [openDialog, setOpenDialog] = useState(false)
  const [selectedRole, setSelectedRole] = useState("")
  const [update_id, setUpdate_id] = useState<number | null>(null)
  const isAllChecked = (key: string) =>
    permissions[key] && Object.values(permissions[key]).every(Boolean)

  const handleTogglePermission = (key: string, action: keyof PermissionActionMap) => {
    setPermissions((prev) => {
      const newPerms = {
        ...prev,
        [key]: {
          ...prev[key],
          [action]: !prev[key]?.[action],
        },
      }

      if (action === "access") {
        const newValue = newPerms[key][action]
        newPerms[key] = {
          add: newValue,
          edit: newValue,
          view: newValue,
          delete: newValue,
          access: newValue,
        }
      } else {
        const allChecked = ["add", "edit", "view", "delete"].every(
          (a) => newPerms[key][a as keyof PermissionActionMap]
        )
        newPerms[key].access = allChecked
      }

      return newPerms
    })
  }

  // ✅ FIXED: Fetch grouped permissions with cleanup
  useEffect(() => {
    let isMounted = true

    const loadPermissions = async () => {
      try {
        const data = await addRolesPermission(i18n.language)

        if (!isMounted) return

        const iconMapping: Record<string, React.ElementType> = {
          dashboard: DashboardIcon,
          calendar: CalendarIcon,
          media_storage: MediaStorageIcon,
          contacts: ContactNewIcon,
          employees: EmployeeSideBarIcon,
          sites: SitesNewsidebarIcon,
          opportunities: OpportunityNewIcon,
          "model-homes": HomeSvgIcon,
          "settings.billing": DollorIcon,
          "settings.business_profile": BusinessProfileIcon,
          "settings.calendar_master": CalendarIcon,
          "settings.phone": PhonesidebarIcon,
          "settings.software_integration": SoftwareIcon,
          "settings.user_role": UserRoleIcon,
          "settings.whatsapp_setup": WhatsAppBusinessIcon,
          "help.bug_reporting": TicketIcon,
          survey: SurveyLinkIcon,
          email: EmailMarketingsidebaricon,
          products: ProductHubIcon,
          "automation.sequence": SequencesidebarIcon,
          "automation.email_templates": Emailsidebaricon,
          "reports.lead_conversion": LeadConversionsidebarIcon,
          "reports.lost_deals": SalesmonthreportsidebarIcon,
          "reports.opportunity_conversion": LostDealsReportsidebarIcon,
          "reports.sales_month": SalesmonthreportsidebarIcon
        }

        const groups: Record<string, PermissionModule[]> = {}

        Object.entries(data).forEach(([groupName, modules]: any) => {
          groups[groupName] = modules.map((mod: any) => {
            const actions = mod.permissions.reduce((acc: any, perm: any) => {
              acc[perm.action] = perm.id
              return acc
            }, {})

            return {
              key: mod.module,
              label: mod.display_name,
              icon: iconMapping[mod.module] || DashboardIcon,
              actions,
            }
          })
        })

        const groupedList = Object.entries(groups).map(([groupName, modules]) => ({
          groupName,
          modules,
        }))

        setPermissionList(groupedList)

        const initialPermissions = Object.fromEntries(
          groupedList.flatMap((g) =>
            g.modules.map((p) => [
              p.key,
              { add: false, edit: false, view: false, delete: false, access: false },
            ])
          )
        )
        setPermissions(initialPermissions)
      } catch (err) {
        console.error(t('user_role.error_loading_permission'), err)
      }
    }

    loadPermissions()

    return () => {
      isMounted = false
    }
  }, [i18n.language])

  const fetchRoles = async () => {
    try {
      const rolesRes = await getAllRoleId(i18n.language)
      setSelectedRoleId(rolesRes)
    } catch {
      toast.error(t('common.failed_to_load_roles'), { duration: 3000 })
    }
  }

  const handleSaveRole = async () => {
    if (!selectedRole) return toast.error(t('user_role.role_name_validation'), { duration: 3000 })

    const permissionsArray = Object.entries(permissions)
      .flatMap(([key, actions]) =>
        Object.entries(actions)
          .filter(([_, value]) => value)
          .map(([action]) => permissionList
            .flatMap((g) => g.modules)
            .find((p) => p.key === key)?.actions[action] || null)
      )
      .filter((id) => id !== null)

    if (permissionsArray.length === 0)
      return toast.error(t('user_role.permission_validation'), { duration: 3000 })

    const obj = { name: selectedRole, permissions: permissionsArray }
    const editObj = { role_name: selectedRole, permissions: permissionsArray }

    try {
      if (update_id) await addNewRoles(update_id, editObj)
      else await addRole(obj)

      toast.success(update_id ? t('user_role.role_updated') : t('user_role.role_added'), { duration: 3000 })

      await fetchRoles() // 🔥 THIS re-maps your Select
      setOpenDialog(false)
      setSelectedRole('')
      setUpdate_id(null)
    } catch {
      toast.error(update_id ? t('user_role.update_failed') : t('user_role.add_failed'), { duration: 3000 })
    }
  }

  // Validator hook (returns errors, validateForm, handleChange)
  const { errors, validateForm, handleChange, clearError } =
    useEmployeeFormValidator(formData, setFormData, employeeId, phoneCountryCodeMobile, phoneCountryCodeWork, phoneIsoMobile, phoneIsoWork)

  // Use a ref so the effect below never needs validateForm in its deps array,
  // preventing an infinite loop when validateForm changes identity every render.
  const validateFormRef = useRef(validateForm)
  useEffect(() => {
    validateFormRef.current = validateForm
  })

  // Re-validate form when language changes to update error messages
  useEffect(() => {
    if (errors && Object.keys(errors).length > 0) {
      validateFormRef.current()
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
  const isEditPrefillRef = useRef(false)

  useEffect(() => {
    if (!employee) return

    isEditPrefillRef.current = true

    setFormData({
      username: employee.username || '',
      first_name: employee.first_name || '',
      last_name: employee.last_name || '',
      work_email: employee.work_email || '',
      personal_email: employee.personal_email || '',
      mobile_no: employee.mobile_no || '',
      work_phone_no: employee.work_phone_no || '',
      employee_id: employee.employee_id || '',
      country: employee.country_id ? String(employee.country_id) : '',
      state: employee.state_id ? String(employee.state_id) : '',
      city: employee.city_id ? String(employee.city_id) : '',
      address: employee.address || '',
      timezone_id: employee.timezone_id ? employee.timezone_id.toString() : '',
      role_id: employee.role_id ? String(employee.role_id) : '',
      dob: employee.date_of_birth?.split('T')[0] || '',
      job_title: employee.job_title || '',
      employee_role: employee.employee_role || '',
      salary_type: employee.salary_type || '',
      current_pay: employee.current_pay || '',
      salary_effective_date: employee.salary_effective_date?.split('T')[0] || '',
      emergency_first_name: employee.emergency_first_name || '',
      emergency_last_name: employee.emergency_last_name || '',
      emergency_email: employee.emergency_email || '',
      emergency_mobile_no: employee.emergency_mobile_no || '',
      emergency_relationship: employee.emergency_relationship || '',
      profile_picture: employee.profile_picture || '',
      language_id: employee.language_id || '',
      signature_description: employee.signature_description || '',
      is_sales_agent: employee.is_sales_agent === 1 ? '1' : '0',
      allocated_phone: employee.phone_no || '',
    })

    setSelectedCountryId(employee.country_id ? String(employee.country_id) : '')
    setSelectedStateId(employee.state_id ? String(employee.state_id) : '')


    // Extract country and dial code from phone numbers for validation
    const handlePhonePrefill = (phoneNo: string, setIso: (v: string) => void, setCode: (v: string) => void) => {
      if (!phoneNo) return;
      try {
        const phoneWithPlus = phoneNo.startsWith('+') ? phoneNo : `+${phoneNo}`;
        const parsed = parsePhoneNumber(phoneWithPlus);
        if (parsed?.country) {
          setIso(parsed.country.toLowerCase());
          let code: string = parsed.countryCallingCode;
          // If NANP (code 1) and not US/CA, use the area code as part of the dial code for consistency with react-phone-input-2
          if (code === '1' && !['US', 'CA'].includes(parsed.country.toUpperCase()) && parsed.nationalNumber.length >= 3) {
            code = '1' + parsed.nationalNumber.substring(0, 3);
          }
          setCode(code as any);
          return;
        }
      } catch (e) {
        // fallback to manual check if just a dial code
        const countriesList = getLibCountries();
        const cleanVal = phoneNo.replace(/\D/g, "");
        for (const country of countriesList) {
          const callingCode = getCountryCallingCode(country);
          if (cleanVal === callingCode) {
            setIso(country.toLowerCase());
            setCode(callingCode);
            return;
          }
        }
      }
    };

    handlePhonePrefill(employee.mobile_no, setPhoneIsoMobile, setPhoneCountryCodeMobile);
    handlePhonePrefill(employee.work_phone_no, setPhoneIsoWork, setPhoneCountryCodeWork);
  }, [employee])

  // When selectedCountryId changes (user or auto set), fetch states
  useEffect(() => {
    if (!selectedCountryId) {
      setStates([])
      setCities([])
      return
    }

    ; (async () => {
      try {
        const st = await getStatesByCountry(
          Number(selectedCountryId),
          i18n.language
        )

        setStates(st.map((s: any) => ({
          label: s.name,
          value: String(s.id),
        })))

        // ❗ clear only if NOT edit preload
        if (!isEditPrefillRef.current) {
          setFormData((prev: any) => ({
            ...prev,
            country: selectedCountryId,
            state: '',
            city: '',
          }))
        }
      } catch {
        toast.error(t('common.failed_to_load_states'), { duration: 3000 })
      }
    })()
  }, [selectedCountryId, i18n.language])

  // When selectedStateId changes, fetch cities
  useEffect(() => {
    if (!selectedStateId) {
      setCities([])
      return
    }

    ; (async () => {
      try {
        const ct = await getCitiesByState(
          Number(selectedStateId),
          i18n.language
        )

        setCities(ct.map((c: any) => ({
          label: c.name,
          value: String(c.id),
        })))

        // ❗ clear only if NOT edit preload
        if (!isEditPrefillRef.current) {
          setFormData((prev: any) => ({
            ...prev,
            state: selectedStateId,
            city: '',
          }))
        }
      } catch {
        toast.error(t('common.failed_to_load_cities'), { duration: 3000 })
      }
    })()
  }, [selectedStateId, i18n.language])

  useEffect(() => {
    if (cities.length && isEditPrefillRef.current) {
      // Edit preload finished
      isEditPrefillRef.current = false
    }
  }, [cities])

  const handleCountrySelect = (val: string) => {
    isEditPrefillRef.current = false
    setSelectedCountryId(val)
    setSelectedStateId('')
    setFormData((prev: any) => ({ ...prev, country: val, state: '', city: '' }))
  }

  const handleStateSelect = (val: string) => {
    isEditPrefillRef.current = false
    setSelectedStateId(val)
    setFormData((prev: any) => ({ ...prev, state: val, city: '' }))
  }

  const handleCitySelect = (val: string) => {
    setFormData((prev: any) => ({ ...prev, city: val }))
  }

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

  const handleRemoveProfilePicture = () => {
    setRemoveProfile(true)
    setProfileFile(null)
    setFormData((prev: any) => ({ ...prev, profile_picture: '' }))
    if (fileInputRef.current) fileInputRef.current.value = ''
    toast.success(t('user_profile.profile_removed') || 'Profile picture removed successfully', { duration: 3000 })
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

  const staticLoadedRef = useRef(false)

  useEffect(() => {
    if (staticLoadedRef.current) return
    staticLoadedRef.current = true

    const loadStaticData = async () => {
      try {
        setLoadingStatic(true)

        const [countriesRes, timezonesRes, phonesRes] =
          await Promise.all([
            getCountries(i18n.language),
            getAllTime(),
            //getAllRoleId(i18n.language),
            getAllocatedPhones(), // ✅ SINGLE CALL
          ])

        setCountries(countriesRes.map((c: any) => ({
          label: c.name ?? c.country_name,
          value: String(c.id),
        })))

        setSelectedTimeZone(timezonesRes)
        //setSelectedRoleId(rolesRes)

        setAllocatePhone(
          phonesRes.map((p: any) => ({
            label: p.friendly_name,
            value: String(p.friendly_name),
          }))
        )

        // Set default timezone if adding new employee
        if (!employeeId) {
          const storedTimezoneName = localStorage.getItem('current_time_zone_name');

          if (storedTimezoneName) {
            const matchingTimezone = timezonesRes.find((tz: any) => tz.name === storedTimezoneName);
            if (matchingTimezone) {
              setFormData((prev: any) => ({ ...prev, timezone_id: String(matchingTimezone.id) }));
            }
          }
        }


        await fetchRoles() // ✅ roles load here
      } catch {
        toast.error('Failed to load static data', { duration: 3000 })
      } finally {
        setLoadingStatic(false)
      }
    }

    loadStaticData()
  }, [i18n.language])

  const isEditMode = Boolean(employeeId)

  // Detect user's country using getUserLocation
  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const res = await getUserLocation();
        // Always set default country for phone numbers (works for both Add & Edit modes when phone is empty)
        if (res?.country?.iso_code) {
          setDefaultCountry(String(res.country.iso_code).toLowerCase());
        }

        // Only pre-fill address/location fields in ADD mode
        if (res && !isEditMode) {
          setUserCountry(res?.country?.name || '')
          if (res?.country?.id) setSelectedCountryId(String(res.country.id))
          if (res?.country?.phone_code) {
            setPhoneCountryCodeMobile(String(res.country.phone_code))
            setPhoneCountryCodeWork(String(res.country.phone_code))
            setPhoneCountryCodeEmergency(String(res.country.phone_code))
          }
        }
      } catch (error) {
        console.warn('Failed to detect user location', error);
      }
    };
    detectUserCountry();
  }, [isEditMode])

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
          allocated_phone: formData.allocated_phone || undefined,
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
          if (profileFile) { profilePayload.append('remove_profile_picture', '0') } else { profilePayload.append('remove_profile_picture', '1') }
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
        <>
          {/* PhoneCountrySyncProvider baseline anchors the Primary Number country directly to all empty fields. */}
          <PhoneCountrySyncProvider initialIsoCode={phoneIsoMobile || defaultCountry} initialDialCode={phoneCountryCodeMobile}>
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
                  {t('employee.personal_details')}
                </h2>
                <div className='grid gap-0 md:gap-6 lg:gap-x-6 lg:gap-y-3 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'>
                  <div className='  flex flex-col items-center gap-4 md:flex-row md:items-start '>
                    <div className='flex justify-center sm:block'>
                      <Avatar className="w-20 h-20 sm:w-[80px] sm:h-[80px]">
                        {formData.profile_picture ? (
                          <AvatarImage
                            src={formData.profile_picture}
                            alt="Profile"
                            className="object-cover"
                          />
                        ) : (
                          <AvatarImage
                            src={'/images/formAvatar.png'}
                            alt="Profile"
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback>
                          {formData.first_name?.[0]?.toUpperCase() || ''}
                          {formData.last_name?.[0]?.toUpperCase() || ''}
                        </AvatarFallback>
                      </Avatar>
                    </div>

                    <div className="flex flex-col space-y-1 ms-0 sm:ms-5">
                      <div className='text-center md:text-left overflow-hidden'>
                        <p className='text-sm font-medium truncate max-w-66'>
                          {formData.first_name || formData.last_name
                            ? `${formData.first_name || ''} ${formData.last_name || ''}`.trim()
                            : t('employee.first_name')}
                        </p>
                        <p className='text-muted-foreground text-xs'>
                          {formData.work_email ||
                            formData.personal_email ||
                            t('employee.email_address')}
                        </p>

                      </div>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <Button type="button" onClick={() => fileInputRef.current?.click()} className="bg-[#455DE4] text-white hover:bg-[#455DE4]">
                          <Upload className="h-4 w-4" />
                          {t("user_profile.upload") || 'Upload'}
                        </Button>
                        <input
                          ref={fileInputRef}
                          type='file'
                          accept='image/jpeg,image/png'
                          onChange={handleFileUpload}
                          className='hidden'
                        />

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              type="button"
                              disabled={!formData.profile_picture || removeProfile}
                              className="bg-light hover:bg-[#CBD5E1] text-dark border border-[1px] border-gray-300 shadow-none"
                            >
                              <Trash2 className="h-4 w-4" />
                              {t("user_profile.remove") || 'Remove'}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove Profile Picture?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action will permanently remove the profile picture.
                                Are you sure you want to continue?
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={handleRemoveProfilePicture}
                                className="bg-red-600 hover:bg-red-700 text-white"
                              >
                                Yes, Remove
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mt-1 w-full">{t('common.supported_file_types_png_jpg')}</p>
                      </div>
                    </div>
                  </div>

                  {personalDetailsFields.map(({ label, field, required }) => (
                    <div key={field} className={`space-y-2`}>
                      <Label>
                        {label}
                        {required && <span className='text-destructive'>*</span>}
                      </Label>
                      {field === 'mobile_no' || field === 'work_phone_no' ? (
                        <SyncedPhoneInput
                          fieldKey={field as any}
                          required={required}
                          formData={formData}
                          setFormData={setFormData}
                          defaultCountry={defaultCountry}
                          phoneIsoMobile={phoneIsoMobile}
                          phoneIsoWork={phoneIsoWork}
                          phoneCountryCodeMobile={phoneCountryCodeMobile}
                          phoneCountryCodeWork={phoneCountryCodeWork}
                          setPhoneCountryCodeMobile={setPhoneCountryCodeMobile}
                          setPhoneCountryCodeWork={setPhoneCountryCodeWork}
                          setPhoneIsoMobile={setPhoneIsoMobile}
                          setPhoneIsoWork={setPhoneIsoWork}
                          lastCountry={lastCountry}
                          setLastCountry={setLastCountry}
                          clearError={clearError}
                          errors={errors}
                          handleChange={handleChange}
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
                            className='text-destructive mt-1 flex items-start gap-1 text-xs'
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
                      <SelectTrigger className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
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
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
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
                      <SelectTrigger className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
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
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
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
                      <SelectTrigger className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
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
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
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
                          className='text-destructive mt-1 flex items-start gap-1 text-xs'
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
                      <SelectTrigger className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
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
                          className='text-destructive mt-1 flex items-start gap-1 text-xs'
                        >
                          <AlertCircle className='h-4 w-4' />
                          {errors.timezone}
                        </p>
                      )}
                    </div>
                  </div>
                  {companyData?.crm_type === "homeBuilder" &&
                    <div className='space-y-2 flex items-center gap-2'>
                      <Checkbox
                        id="salesAgentCheckbox"
                        className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none"
                        checked={formData.is_sales_agent === "1"}
                        onCheckedChange={(checked) =>
                          handleChange('is_sales_agent', checked ? "1" : "0")
                        }
                      />
                      <Label htmlFor="salesAgentCheckbox" className='cursor-pointer -mt-1.5'>{t('employee.sales_agent')}</Label>

                    </div>
                  }
                </div>

              </section>

              <section className='px-2 mb-1'>
                <h2 className='mb-4 border-b-1 border-[#D5D7DA] pb-2 text-lg font-semibold'>
                  {t('employee.work_details')}
                </h2>
                <div className='grid gap-0 md:gap-6 lg:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'>
                  <div className='space-y-2'>
                    <Label className='pb-0.5'>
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
                          className='text-destructive mt-1 flex items-start gap-1 text-xs'
                        >
                          <AlertCircle className='h-4 w-4' />
                          {errors.job_title}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className='space-y-2'>
                    <div className='flex justify-between mb-1'>
                      <Label>{t('employee.role')}<span className='text-destructive'>*</span></Label>
                      <PlusCircle
                        className='text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]'
                        onClick={() => setOpenDialog(true)}
                      />
                    </div>

                    <Select
                      value={formData.role_id}
                      onValueChange={(val) => handleChange('role_id', val)}
                    // required
                    >
                      <SelectTrigger className={`w-full [&>svg]:!text-black [&>svg]:opacity-100 ${errors.role_id ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''
                        }`}>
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
                          className='text-destructive mt-1 flex items-start gap-1 text-xs'
                        >
                          <AlertCircle className='h-4 w-4' />
                          {errors.role_id}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className='space-y-2'>
                    <Label className='pb-0.5'>
                      {t('employee.allocated_phone')}<span className='text-destructive'></span>
                    </Label>
                    <Select
                      value={formData.allocated_phone}
                      open={phoneSelectOpen}
                      onOpenChange={(open) => {
                        setPhoneSelectOpen(open)
                        if (!open) {
                          setPhoneSearchTerm('') // Clear search when dropdown closes
                        }
                      }}
                      onValueChange={(val) => {
                        handleChange('allocated_phone', val)
                        setSelectedPhoneId(val)
                        setPhoneSearchTerm('')
                        setPhoneSelectOpen(false)
                      }}
                    >
                      <SelectTrigger className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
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
                      {errors.allocated_phone && (
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                          <AlertCircle className='h-4 w-4' />
                          {errors.allocated_phone}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className='px-2 mb-1'>
                <h2 className='mb-4 border-b-1 border-[#D5D7DA] pb-2 text-lg font-semibold'>
                  {t('employee.user_credentials')}
                </h2>
                <div className='grid gap-6 lg:gap-6 grid-cols-1 sm:grid-cols-3 2xl:grid-cols-4'>
                  <div className='space-y-2'>
                    <Label>
                      {t('employee.username')}<span className='text-destructive'>*</span>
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
                          className='text-destructive mt-1 flex items-start gap-1 text-xs'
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
                        {type !== 'edit' && <span className='text-destructive'>*</span>}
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
                          className='text-destructive mt-1 flex items-start gap-1 text-xs'
                        >
                          <AlertCircle className='h-4 w-4' />
                          {errors.password}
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
          </PhoneCountrySyncProvider>

          <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogContent className='w-[95vw] max-w-xl sm:max-w-6xl overflow-hidden'>
              <div className='max-h-[80vh] max-w-xl sm:max-w-6xl grid grid-rows-[auto,1fr,auto]'>
                <DialogHeader className='mb-3'>
                  <DialogTitle>
                    {t('user_role.add_user_role')}
                  </DialogTitle>
                </DialogHeader>

                <Separator className="bg-gray-300 h-[1px] mb-3" />
                <div className='space-y-4 overflow-y-auto'>
                  <div className='pl-1'>
                    <Label>{t('user_role.role_name')}</Label>
                    <Input
                      type='text'
                      placeholder={t('user_role.enter_role_name')}
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className='mt-1 w-full sm:w-[70%] md:w-[50%] lg:w-[40%]'
                    />
                  </div>

                  {/* Permissions Table */}
                  <div className='mt-6 space-y-3'>
                    <div className='grid grid-cols-[220px_repeat(5,100px)] sm:grid-cols-[auto_repeat(5,100px)] border-b pb-2 text-sm font-medium text-gray-600'>
                      <span>{t('user_role.module_permission')}</span>
                      <span className='text-center'>{t('user_role.add')}</span>
                      <span className='text-center'>{t('user_role.edit')}</span>
                      <span className='text-center'>{t('user_role.view')}</span>
                      <span className='text-center'>{t('user_role.delete')}</span>
                      <span className='text-center'>{t('user_role.all')}</span>
                    </div>

                    {permissionList.map(({ groupName, modules }) => (
                      <div key={groupName} className="space-y-2">
                        {modules.length > 1 && (
                          <div className="bg-gray-100 font-medium px-4 py-2 rounded flex items-center justify-between">
                            <span>{groupName}</span>
                          </div>
                        )}

                        {modules.map((module) => {
                          const perms = permissions[module.key] || {}

                          return (
                            <div
                              key={module.key}
                              className={`grid grid-cols-[220px_repeat(5,100px)] sm:grid-cols-[auto_repeat(5,100px)] items-center border-b py-3 text-sm ${modules.length > 1 ? "pl-2 md:pl-5" : ""
                                }`}
                            >
                              <div className="flex items-center gap-3">
                                <module.icon className="w-5 h-5 text-gray-500" />
                                <span className="font-medium">{module.label}</span>
                              </div>

                              {(["add", "edit", "view", "delete", "access"] as (
                                keyof PermissionActionMap
                              )[]).map((action) => (
                                <div key={action} className="flex justify-center">
                                  <Switch
                                    checked={
                                      action === "access"
                                        ? isAllChecked(module.key)
                                        : perms[action] || false
                                    }
                                    onCheckedChange={() => handleTogglePermission(module.key, action)}
                                    disabled={
                                      action !== "access" && !module.actions?.[action]
                                    }
                                    className="
                                        data-[state=checked]:bg-primary
                                        data-[state=unchecked]:bg-gray-300
                                      "
                                  />
                                </div>
                              ))}
                            </div>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                <DialogFooter className="flex justify-end space-x-2 mt-3">
                  <Button
                    className='mr-0'
                    variant="outline"
                    onClick={() => {
                      setOpenDialog(false)
                      setUpdate_id(null)
                      setSelectedRole("")
                    }}
                  >
                    {t('user_role.cancel')}
                  </Button>
                  <Button onClick={handleSaveRole}>{t('user_role.add')}</Button>
                </DialogFooter>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}
    </>
  )
}