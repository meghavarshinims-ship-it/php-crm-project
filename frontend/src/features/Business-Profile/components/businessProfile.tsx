import React, { useEffect, useRef, useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@radix-ui/react-dialog'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Trash2, Upload } from 'lucide-react'
import { ChevronDown, Loader2 } from 'lucide-react'
import ReactCrop, { Crop, PixelCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { parsePhoneNumber, getCountries as getLibCountries, getCountryCallingCode } from 'libphonenumber-js'
import fallbackLogo from '@/assets/user.png'
import fallbackCompanyLogo from '@/assets/logo-img.png'
import fallbackFavicon from '@/assets/logo-favicon.png'
import { useTranslation } from "react-i18next"
import {
  getAllBusinessIndustry,
  getAllBusinessRegIdTypes,
  // getAllBusinessRegions,
  getAllBusinessType,
  getAllCity,
  getAllCountries,
  getAllState,
  // getAllTime,
  getSuperAdmindetils,
  updateBusiness,
  updateBusinessLogo,
} from '@/api/businessProfile'
import { usePermissionStore } from '@/stores/permissionStore'
import { toast } from '@/lib/toast-utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardTitle } from '@/components/ui/card'
import { DialogFooter, DialogHeader } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
// import { AppSidebar } from '@/components/layout/app-sidebar'
import { TimezoneSearch } from '@/components/searchable-dropdowns/timezone-search'
// import { getUserLocation } from '@/api/Employee'
import { useAuth } from '@/context/AuthContext'
import { useBrandingStore } from '@/stores/brandingStore'
import { useBusinessPhoneValidator } from './validators'
import { countryPhoneRules } from '@/features/employees/add/phoneRules'
import { PhoneCountrySyncProvider, usePhoneCountrySyncField } from '@/components/phone/PhoneCountrySync'

// ─── Top-level components ────────────────────────────────────────────────────
// Defined OUTSIDE BusinessProfile so React never remounts them on re-render,
// which caused focus loss after a single keystroke.

interface CompanyPhoneInputProps {
  disabled: boolean
  selectedPhone: string
  setSelectedPhone: (v: string) => void
  phoneIso: string
  setPhoneIso: (v: string) => void
  phoneCountryCode: string
  setPhoneCountryCode: (v: string) => void
  lastCountry: React.MutableRefObject<string | null>
  phoneError: string
  setPhoneError: (v: string) => void
  validatorError: string | undefined
  clearError: (field: string) => void
  handleChange: (field: string, value: any, label?: string) => void
  companyPhonePlaceholder: string
  companyPhoneLabel: string
}

function CompanyPhoneInput({
  disabled,
  selectedPhone,
  setSelectedPhone,
  phoneIso,
  setPhoneIso,
  phoneCountryCode,
  setPhoneCountryCode,
  lastCountry,
  phoneError,
  setPhoneError,
  validatorError,
  clearError,
  handleChange,
  companyPhonePlaceholder,
  companyPhoneLabel,
}: CompanyPhoneInputProps) {
  const companyPhoneSync = usePhoneCountrySyncField({
    value: selectedPhone,
    getLocalDialCode: () => phoneCountryCode,
    getLocalIsoCode: () => phoneIso,
    setLocalCountry: ({ dialCode, isoCode }) => {
      if (dialCode) setPhoneCountryCode(dialCode)
      if (isoCode) setPhoneIso(isoCode)
    },
    setValue: (nextValue) => setSelectedPhone(nextValue),
    defaultCountry: phoneIso,
  })

  return (
    <PhoneInput
      country={companyPhoneSync.getSyncedCountryProp() ?? phoneIso}
      value={selectedPhone}
      onChange={(phone, data: any) => {
        const isoCode = data?.countryCode || ""
        const dialCode = data?.dialCode || ""
        if (lastCountry.current && lastCountry.current !== isoCode) {
          clearError('phone')
          setPhoneError('')
        }
        lastCountry.current = isoCode

        let newPhone = phone
        if (isoCode) {
          const rules = countryPhoneRules[isoCode.toUpperCase()]
          if (rules) {
            const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules
            const dialCodeLen = dialCode ? dialCode.length : 0
            if (phone.length > dialCodeLen + maxDigits) {
              newPhone = phone.substring(0, dialCodeLen + maxDigits)
            }
          }
        }

        if (newPhone !== phone) {
          setSelectedPhone(phone)
          setTimeout(() => setSelectedPhone(newPhone), 0)
        } else {
          setSelectedPhone(newPhone)
        }

        // setSelectedPhone(newPhone)
        //setPhoneError('')
        setPhoneIso(isoCode)
        setPhoneCountryCode(dialCode)
        companyPhoneSync.onCountryChange({ isoCode, dialCode })
      }}
      onBlur={() => {
        setPhoneError('')
        handleChange('phone', selectedPhone, companyPhoneLabel)
      }}
      inputClass={`flex items-center border-2 border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${phoneError || validatorError ? 'ring-1 ring-destructive border-red-500 focus-within:ring-4 focus-visible:ring-red-500/30' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
      buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
      dropdownClass='overflow-auto top-8'
      inputStyle={{ width: '100% !important' }}
      containerClass='w-full'
      containerStyle={{ width: '100%' }}
      inputProps={{
        name: 'company_phone',
        placeholder: companyPhonePlaceholder,
        autoFocus: false,
      }}
      enableSearch
      disabled={disabled}
    />
  )
}

interface WorkPhoneInputProps {
  disabled: boolean
  selectedWorkPhone: string
  setSelectedWorkPhone: (v: string) => void
  workPhoneIso: string
  setWorkPhoneIso: (v: string) => void
  workPhoneCountryCode: string
  setWorkPhoneCountryCode: (v: string) => void
  workLastCountry: React.MutableRefObject<string | null>
  error: string
  setError: (v: string) => void
  validatorError: string | undefined
  clearError: (field: string) => void
  handleChange: (field: string, value: any, label?: string) => void
  workPhonePlaceholder: string
  workPhoneLabel: string
}

function WorkPhoneInput({
  disabled,
  selectedWorkPhone,
  setSelectedWorkPhone,
  workPhoneIso,
  setWorkPhoneIso,
  workPhoneCountryCode,
  setWorkPhoneCountryCode,
  workLastCountry,
  error,
  setError,
  validatorError,
  clearError,
  handleChange,
  workPhonePlaceholder,
  workPhoneLabel,
}: WorkPhoneInputProps) {
  const workPhoneSync = usePhoneCountrySyncField({
    value: selectedWorkPhone,
    getLocalDialCode: () => workPhoneCountryCode,
    getLocalIsoCode: () => workPhoneIso,
    setLocalCountry: ({ dialCode, isoCode }) => {
      if (dialCode) setWorkPhoneCountryCode(dialCode)
      if (isoCode) setWorkPhoneIso(isoCode)
    },
    setValue: (nextValue) => setSelectedWorkPhone(nextValue),
    defaultCountry: workPhoneIso,
  })

  return (
    <PhoneInput
      country={workPhoneSync.getSyncedCountryProp() ?? workPhoneIso}
      value={selectedWorkPhone}
      onChange={(phone, data: any) => {
        const isoCode = data?.countryCode || ""
        const dialCode = data?.dialCode || ""
        if (workLastCountry.current && workLastCountry.current !== isoCode) {
          clearError('work_phone')
          setError('')
        }
        workLastCountry.current = isoCode

        let newPhone = phone
        if (isoCode) {
          const rules = countryPhoneRules[isoCode.toUpperCase()]
          if (rules) {
            const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules
            const dialCodeLen = dialCode ? dialCode.length : 0
            if (phone.length > dialCodeLen + maxDigits) {
              newPhone = phone.substring(0, dialCodeLen + maxDigits)
            }
          }
        }

        if (newPhone !== phone) {
          setSelectedWorkPhone(phone)
          setTimeout(() => setSelectedWorkPhone(newPhone), 0)
        } else {
          setSelectedWorkPhone(newPhone)
        }

        // setSelectedWorkPhone(newPhone)
        // setError('')
        setWorkPhoneIso(isoCode)
        setWorkPhoneCountryCode(dialCode)
        workPhoneSync.onCountryChange({ isoCode, dialCode })
      }}
      onBlur={() => {
        setError('')
        handleChange('work_phone', selectedWorkPhone, workPhoneLabel)
      }}
      inputClass={`flex items-center border-2 border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${(error || validatorError) ? 'ring-1 ring-destructive border-red-500 focus-within:ring-4 focus-visible:ring-red-500/30' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
      buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
      dropdownClass='overflow-auto top-8'
      inputStyle={{ width: '100% !important' }}
      containerClass='w-full'
      containerStyle={{ width: '100%' }}
      inputProps={{
        name: 'work_phone',
        placeholder: workPhonePlaceholder,
        autoFocus: false,
      }}
      enableSearch
      disabled={disabled}
    />
  )
}
// ─────────────────────────────────────────────────────────────────────────────

export const BusinessProfile = () => {
  const { updateCompany, updateUser } = useAuth()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const favIconInputRef = useRef<HTMLInputElement | null>(null)
  const imageReff = useRef<HTMLImageElement | null>(null)
  const favIconReff = useRef<HTMLImageElement | null>(null)
  const [business, setBusiness] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)
  const isProfileUpdated = useBrandingStore((state) => state.isProfileUpdated)

  // dropdown data
  // React Query for dropdowns
  const { data: countries = [] } = useQuery({
    queryKey: ['countries', i18n.language],
    queryFn: () => getAllCountries(i18n.language),
    staleTime: Infinity,
  })

  const { data: businessTypes = [] } = useQuery({
    queryKey: ['businessTypes', i18n.language],
    queryFn: () => getAllBusinessType(i18n.language),
    staleTime: Infinity,
  })

  const { data: businessIndustry = [] } = useQuery({
    queryKey: ['businessIndustry', i18n.language],
    queryFn: () => getAllBusinessIndustry(i18n.language),
    staleTime: Infinity,
  })

  const { data: businessReg = [] } = useQuery({
    queryKey: ['businessReg', i18n.language],
    queryFn: () => getAllBusinessRegIdTypes(i18n.language),
    staleTime: Infinity,
  })

  const [states, setStates] = useState<any[]>([])
  const [cities, setCities] = useState<any[]>([])
  // const [timeZones, setTimeZones] = useState<any[]>([])
  // const [regions, setRegions] = useState<any[]>([])
  // selected fields
  const [selectedCountry, setSelectedCountry] = useState<any>('')
  const [selectedState, setSelectedState] = useState<any>('')
  const [selectedCity, setSelectedCity] = useState<string>('')
  const [selectedTimeZone, setSelectedTimeZone] = useState<string>('')
  const [selectedBusinessType, setSelectedBusinessType] = useState<string>('')
  const [selectedBusinessIndustry, setSelectedBusinessIndustry] =
    useState<string>('')
  const [selectedBusinessReg, setSelectedBusinessReg] = useState<string>('')
  const [selectedFirstName, setSelectedFirstName] = useState<string>('')
  const [selectedLastName, setSelectedLastName] = useState<string>('')
  const [selectedResEmail, setSelectedResEmail] = useState<string>('')
  const [selectedJobPosition, setSelectedJobPosition] = useState<string>('')
  const [selectedWorkPhone, setSelectedWorkPhone] = useState<string>('')
  const [selectedPhone, setSelectedPhone] = useState<string>('')
  const [selectedRegions, setSelectedRegions] = useState<string[]>([])
  const [businessRegistrationNo, setBusinessRegistrationNo] =
    useState<string>('')
  // const [latestBusiness, setLatestBusiness] = useState<any | null>(null)
  const [websiteError, setWebsiteError] = useState<boolean>(false)
  // const [showFallback, setShowFallback] = useState(true)
  const [logoError, setLogoError] = useState(false);

  const [selectedCountryName, setSelectedCountryName] = useState('')
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false)
  const [filteredCountries, setFilteredCountries] = useState(countries)
  const [isFocusedCountry, setIsFocusedCountry] = useState(false)
  const countryDropdownRef = useRef<HTMLDivElement>(null)

  const [selectedStateName, setSelectedStateName] = useState('')
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false)
  const [filteredStates, setFilteredStates] = useState(states)
  const [isFocusedState, setIsFocusedState] = useState(false)
  const stateDropdownRef = useRef<HTMLDivElement>(null)

  const [selectedCityName, setSelectedCityName] = useState('')
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false)
  const [filteredCities, setFilteredCities] = useState(cities)
  const [isFocusedCity, setIsFocusedCity] = useState(false)
  const cityDropdownRef = useRef<HTMLDivElement>(null)

  // errors
  const [emailError, setEmailError] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [error, setError] = useState('')
  const [zipCodeError, setZipCodeError] = useState('')
  const [legalnameError, setLegalNameError] = useState('')
  const [firstNameError, setFirstNameError] = useState('')
  const [lastNameError, setLastNameError] = useState('')
  const [resEmailError, setResEmailError] = useState('')
  const [, setIsFetching] = useState<boolean>(false)

  const [isPageLoading, setIsPageLoading] = useState(true)

  // image cropping
  const [cropDialogOpen, setCropDialogOpen] = useState(false)
  const [originalImage, setOriginalImage] = useState<string | null>(null)
  const [selectedImage, setSelectedImage] = useState<{
    file: File | null
    preview: string | null
  }>({ file: null, preview: null })
  const [crop, setCrop] = useState<Crop>({
    unit: '%',
    width: 50,
    height: 50,
    x: 25,
    y: 25,
  })
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null)

  // favicon cropping
  const [faviconCropDialogOpen, setFaviconCropDialogOpen] = useState(false)
  const [faviconOriginalImage, setFaviconOriginalImage] = useState<string | null>(null)
  const [selectedFavicon, setSelectedFavicon] = useState<{
    file: File | null
    preview: string | null
  }>({ file: null, preview: null })
  const [faviconCrop, setFaviconCrop] = useState<Crop>({
    unit: '%',
    width: 50,
    height: 50,
    x: 25,
    y: 25,
  })
  const [faviconCompletedCrop, setFaviconCompletedCrop] = useState<PixelCrop | null>(null)
  const [faviconError, setFaviconError] = useState(false);

  const { data: businessData, isLoading: isBusinessLoading } = useQuery({
    queryKey: ['businessProfile'],
    queryFn: getSuperAdmindetils,
    staleTime: Infinity,
  })

  useEffect(() => {
    setIsPageLoading(isBusinessLoading)
  }, [isBusinessLoading])

  const [defaultCompanyPhoneCountry] = useState<string>(localStorage.getItem('country_code')?.toLowerCase() || 'in')
  const [defaultWorkPhoneCountry] = useState<string>(localStorage.getItem('country_code')?.toLowerCase() || 'in')

  const [phoneCountryCode, setPhoneCountryCode] = useState<string>('91')
  const [phoneIso, setPhoneIso] = useState<string>(defaultCompanyPhoneCountry)
  const lastCountry = useRef<string | null>(null)

  const [workPhoneCountryCode, setWorkPhoneCountryCode] = useState<string>('91')
  const [workPhoneIso, setWorkPhoneIso] = useState<string>(defaultWorkPhoneCountry)
  const workLastCountry = useRef<string | null>(null)

  const { errors: validatorErrors, handleChange, clearError, validateAll: validatePhoneForm } = useBusinessPhoneValidator(
    phoneCountryCode,
    workPhoneCountryCode,
    phoneIso,
    workPhoneIso
  )

  const handleCountrySearch = (value: string) => {
    setSelectedCountryName(value)
    setFilteredCountries(
      countries.filter((c: any) =>
        c.name.toLowerCase().includes(value.toLowerCase())
      )
    )
  }

  const handleSelectCountry = (c: any) => {
    if (selectedCountry !== c.id.toString()) {
      setSelectedCountry(c.id.toString())
      setSelectedCountryName(c.name)
      setSelectedState('')
      setSelectedStateName('')
      setSelectedCity('')
      setSelectedCityName('')
      setStates([])
      setCities([])
    }
    setIsCountryDropdownOpen(false)
  }

  const toggleCountryDropdown = () => {
    setIsCountryDropdownOpen((prev) => !prev)
  }

  const handleCountryFocus = () => {
    setIsFocusedCountry(true)
    setIsCountryDropdownOpen(true)
    setFilteredCountries(countries)
  }

  // Optional: Update name if selectedCountry changes externally
  // Synchronize country name from ID
  useEffect(() => {
    if (countries && countries.length > 0) {
      if (selectedCountry) {
        const c = countries.find((c: any) => c.id.toString() === selectedCountry.toString())
        setSelectedCountryName(c?.name || '')
      } else {
        setSelectedCountryName('')
      }
    }
  }, [selectedCountry, countries])

  // const handleStateSearch = (value: string) => {
  //   setSelectedStateName(value)
  //   setFilteredStates(
  //     states.filter((s) => s.name.toLowerCase().includes(value.toLowerCase()))
  //   )
  // }
  const handleStateSearch = (query: string) => {
    setSelectedStateName(query);

    if (query.trim() === '') {
      setFilteredStates(states);
    } else {
      const filtered = states.filter((s) =>
        s.name.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredStates(filtered);
    }
  };

  const handleSelectState = (s: any) => {
    if (selectedState !== s.id.toString()) {
      setSelectedState(s.id.toString())
      setSelectedStateName(s.name)
      setSelectedCity('')
      setSelectedCityName('')
      setCities([])
    }
    setIsStateDropdownOpen(false)
  }

  const toggleStateDropdown = () => {
    setIsStateDropdownOpen((prev) => !prev)
  }

  const handleStateFocus = () => {
    setIsFocusedState(true)
    setIsStateDropdownOpen(true)
    setFilteredStates(states)
  }

  // Update selectedStateName if selectedState changes externally
  useEffect(() => {
    if (states && states.length > 0) {
      if (selectedState) {
        const s = states.find((s) => s.id.toString() === selectedState.toString())
        setSelectedStateName(s?.name || '')
      } else {
        setSelectedStateName('')
      }
    }
  }, [selectedState, states])

  const handleCitySearch = (value: string) => {
    setSelectedCityName(value)
    setFilteredCities(
      cities.filter((c) => c.name.toLowerCase().includes(value.toLowerCase()))
    )
  }

  const handleSelectCity = (c: any) => {
    setSelectedCity(c.id.toString())
    setSelectedCityName(c.name)
    setIsCityDropdownOpen(false)
  }

  const toggleCityDropdown = () => {
    setIsCityDropdownOpen((prev) => !prev)
  }

  const handleCityFocus = () => {
    setIsFocusedCity(true)
    setIsCityDropdownOpen(true)
    setFilteredCities(cities)
  }

  // Update selectedCityName if selectedCity changes externally
  useEffect(() => {
    if (cities && cities.length > 0) {
      if (selectedCity) {
        const c = cities.find((c) => c.id.toString() === selectedCity.toString())
        setSelectedCityName(c?.name || '')
      } else {
        setSelectedCityName('')
      }
    }
  }, [selectedCity, cities])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        countryDropdownRef.current &&
        !countryDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCountryDropdownOpen(false)
        setIsFocusedCountry(false)
      }

      if (
        stateDropdownRef.current &&
        !stateDropdownRef.current.contains(event.target as Node)
      ) {
        setIsStateDropdownOpen(false)
        setIsFocusedState(false)
      }

      if (
        cityDropdownRef.current &&
        !cityDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCityDropdownOpen(false)
        setIsFocusedCity(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // const handleToggleRegion = (id: number) => {
  //   setSelectedRegions((prev) =>
  //     prev.includes(id.toString())
  //       ? prev.filter((r) => r !== id.toString())
  //       : [...prev, id.toString()]
  //   )
  // }

  const handleButtonClick = () => fileInputRef.current?.click()

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPG, PNG, and GIF files are allowed.', { duration: 3000 })
      event.target.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t("company.form.validation.logo_size"), { duration: 3000 })
      event.target.value = ''
      return
    }
    setSelectedImage({
      file,
      preview: URL.createObjectURL(file),
    })
    const reader = new FileReader()
    reader.onload = () => {
      setOriginalImage(reader.result as string)
      setCropDialogOpen(true)
    }
    reader.readAsDataURL(file)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleFaviconButtonClick = () => favIconInputRef.current?.click()

  const handleFaviconChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const allowedTypes = ['image/jpeg', 'image/png', 'image/x-icon', 'image/vnd.microsoft.icon']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPG, PNG, and ICO files are allowed.', { duration: 3000 })
      event.target.value = ''
      return
    }
    if (file.size > 1 * 1024 * 1024) {
      toast.error(t("bussiness_profile.favicon_upload_size") || 'File size must be under 1MB', { duration: 3000 })
      event.target.value = ''
      return
    }
    setSelectedFavicon({
      file,
      preview: URL.createObjectURL(file),
    })
    const reader = new FileReader()
    reader.onload = () => {
      setFaviconOriginalImage(reader.result as string)
      setFaviconCropDialogOpen(true)
    }
    reader.readAsDataURL(file)
    if (favIconInputRef.current) favIconInputRef.current.value = ''
  }
  const getCroppedImg = (
    image: HTMLImageElement,
    crop: PixelCrop
  ): Promise<Blob> => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('No 2d context')

    const scaleX = image.naturalWidth / image.width
    const scaleY = image.naturalHeight / image.height

    canvas.width = crop.width
    canvas.height = crop.height

    // IMPORTANT: Clear the canvas to keep transparency
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0,
      0,
      crop.width,
      crop.height
    )

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) throw new Error('Canvas is empty')
          resolve(blob)
        },
        'image/png',   // PNG supports transparency (FIX)
        1
      )
    })
  }

  const handleCropComplete = async () => {
    if (!imageReff.current) return

    // Use completedCrop if available, otherwise use default crop in pixels
    const cropToUse: PixelCrop = completedCrop || {
      unit: 'px',
      x: 0,
      y: 0,
      width: imageReff.current.width,
      height: imageReff.current.height,
    }

    try {
      const croppedBlob = await getCroppedImg(imageReff.current, cropToUse)
      const croppedFile = new File([croppedBlob], 'company-logo.jpg', {
        type: 'image/png',
      })
      const previewUrl = URL.createObjectURL(croppedBlob)

      setSelectedImage({ file: croppedFile, preview: previewUrl })
      // setShowFallback(false)
      setCropDialogOpen(false)
      setOriginalImage(null)
      setCrop({ unit: '%', width: 50, height: 50, x: 25, y: 25 })
      setCompletedCrop(null)

      toast.success(t("bussiness_profile.sucess_crop_logo"), { duration: 3000 })
    } catch (_err) {
      toast.error(t("bussiness_profile.sucess_crop_logo"), { duration: 3000 })
    }
  }

  const handleFaviconCropComplete = async () => {
    if (!favIconReff.current) return

    const cropToUse: PixelCrop = faviconCompletedCrop || {
      unit: 'px',
      x: 0,
      y: 0,
      width: favIconReff.current.width,
      height: favIconReff.current.height,
    }

    try {
      const croppedBlob = await getCroppedImg(favIconReff.current, cropToUse)
      const croppedFile = new File([croppedBlob], 'company-favicon.png', {
        type: 'image/png',
      })
      const previewUrl = URL.createObjectURL(croppedBlob)

      setSelectedFavicon({ file: croppedFile, preview: previewUrl })
      setFaviconCropDialogOpen(false)
      setFaviconOriginalImage(null)
      setFaviconCrop({ unit: '%', width: 50, height: 50, x: 25, y: 25 })
      setFaviconCompletedCrop(null)

      toast.success(t("bussiness_profile.favicon_crop_success") || 'Favicon cropped successfully', { duration: 3000 })
    } catch (_err) {
      toast.error(t("bussiness_profile.favicon_crop_fail") || 'Failed to crop favicon', { duration: 3000 })
    }
  }

  const handleCropCancel = () => {
    setCropDialogOpen(false)
    setOriginalImage(null)
    setSelectedImage({ file: null, preview: null })
    setCrop({ unit: '%', width: 50, height: 50, x: 25, y: 25 })
    setCompletedCrop(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleFaviconCropCancel = () => {
    setFaviconCropDialogOpen(false)
    setFaviconOriginalImage(null)
    setSelectedFavicon({ file: null, preview: null })
    setFaviconCrop({ unit: '%', width: 50, height: 50, x: 25, y: 25 })
    setFaviconCompletedCrop(null)
    if (favIconInputRef.current) favIconInputRef.current.value = ''
  }

  const handleRemove = () => {
    setSelectedImage({ file: null, preview: null })
    setBusiness((prev: any) => ({
      ...prev,
      company: { ...prev.company, logo: null },
    }))
  }

  const handleFaviconRemove = () => {
    setSelectedFavicon({ file: null, preview: null })
    setBusiness((prev: any) => ({
      ...prev,
      company: { ...prev.company, favicon: null },
    }))
  }

  useEffect(() => {
    if (businessData) {
      try {
        setBusiness(businessData)
        if (businessData?.company?.logo) setSelectedImage({ file: null, preview: businessData.company.logo })
        if (businessData?.company?.favicon) setSelectedFavicon({ file: null, preview: businessData.company.favicon })
        if (businessData?.company?.country_id)
          setSelectedCountry(businessData.company.country_id.toString())
        else if (businessData?.company?.country?.id)
          setSelectedCountry(businessData.company.country.id.toString())

        if (businessData?.company?.state_id)
          setSelectedState(businessData.company.state_id.toString())
        else if (businessData?.company?.state?.id)
          setSelectedState(businessData.company.state.id.toString())

        if (businessData?.company?.city_id)
          setSelectedCity(businessData.company.city_id.toString())
        else if (businessData?.company?.city?.id)
          setSelectedCity(businessData.company.city.id.toString())

        if (businessData?.company?.timezone_id)
          setSelectedTimeZone(businessData.company.timezone_id.toString())
        else if (businessData?.company?.timezone?.id)
          setSelectedTimeZone(businessData.company.timezone.id.toString())

        if (businessData?.company?.business_type_id)
          setSelectedBusinessType(businessData.company.business_type_id.toString())
        else if (businessData?.company?.businessType?.id)
          setSelectedBusinessType(businessData.company.businessType.id.toString())

        if (businessData?.company?.business_industry_id)
          setSelectedBusinessIndustry(businessData.company.business_industry_id.toString())
        else if (businessData?.company?.businessIndustry?.id)
          setSelectedBusinessIndustry(businessData.company.businessIndustry.id.toString())

        if (businessData?.company?.business_registration_type_id)
          setSelectedBusinessReg(
            businessData.company.business_registration_type_id.toString()
          )
        else if (businessData?.company?.businessRegistrationType?.id)
          setSelectedBusinessReg(
            businessData.company.businessRegistrationType.id.toString()
          )
        if (businessData?.company?.businessRegions?.length)
          setSelectedRegions(
            businessData.company.businessRegions.map((r: any) => String(r.id))
          )
        if (businessData?.employee?.first_name)
          setSelectedFirstName(businessData.employee.first_name)
        if (businessData?.employee?.last_name)
          setSelectedLastName(businessData.employee.last_name)
        if (businessData?.employee?.work_email)
          setSelectedResEmail(businessData.employee.work_email)
        if (businessData?.employee?.job_title)
          setSelectedJobPosition(businessData.employee.job_title)
        if (businessData?.employee?.mobile_no)
          setSelectedWorkPhone(businessData.employee.mobile_no)
        if (businessData?.company?.phone) setSelectedPhone(businessData.company?.phone)
        if (businessData?.company?.business_registration_no)
          setBusinessRegistrationNo(businessData.company.business_registration_no)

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

        handlePhonePrefill(businessData?.company?.phone, setPhoneIso, setPhoneCountryCode);
        handlePhonePrefill(businessData?.employee?.mobile_no, setWorkPhoneIso, setWorkPhoneCountryCode);

        // Fetch location for defaults
        // const fetchLocationDefaults = async () => {
        //   try {
        //      const locationRes = await getUserLocation()
        //      const detectedCode = locationRes?.country?.iso_code ? String(locationRes.country.iso_code).toLowerCase() : 'in'
        //      
        //      if (!businessData?.company?.phone) {
        //         setDefaultCompanyPhoneCountry(detectedCode)
        //      }
        //      if (!businessData?.employee?.mobile_no) {
        //         setDefaultWorkPhoneCountry(detectedCode)
        //      }
        //   } catch (error) {
        //     console.warn('Failed to detect location', error)
        //   }
        // }
        // fetchLocationDefaults()
      } catch (_error) {
        // Silent
      }
    }
  }, [businessData])

  // Recall State API on country or language change
  useEffect(() => {
    if (selectedCountry) {
      getAllState(selectedCountry, i18n.language).then(setStates)
    } else {
      setStates([])
    }
  }, [selectedCountry, i18n.language])

  // Recall City API on state or language change
  useEffect(() => {
    if (selectedState) {
      getAllCity(selectedState, i18n.language).then(setCities)
    } else {
      setCities([])
    }
  }, [selectedState, i18n.language])

  const validateProfileFields = () => {
    let isValid = true
    let firstErrorMessage = '' // store only the first error to show once

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    // const phoneRegex = /^\+?[0-9\-()]{7,16}$/
    //const phoneCoRegex = /^\+?[0-9\-()]{7,15}$/

    // ---- Legal name ----
    if (!business?.company?.name?.trim()) {
      setLegalNameError(t("bussiness_profile.require_company_name"))
      if (!firstErrorMessage)
        firstErrorMessage = t("bussiness_profile.require_company_name")
      isValid = false
    } else {
      setLegalNameError('')
    }

    // ---- Email ----
    const email = business?.company?.email ?? ''
    if (!email.trim()) {
      setEmailError(t("bussiness_profile.require_email"))

      if (!firstErrorMessage) firstErrorMessage = t("bussiness_profile.require_email")
      isValid = false
    } else if (!emailRegex.test(email)) {
      setEmailError(t("bussiness_profile.valid_email"))
      if (!firstErrorMessage) firstErrorMessage = t("bussiness_profile.valid_email")

      isValid = false
    } else {
      setEmailError('')
    }

    // ---- Representative First Name ----
    if (!selectedFirstName || !selectedFirstName.trim()) {
      setFirstNameError(t("contact.first_name_required"))
      if (!firstErrorMessage) firstErrorMessage = t("contact.first_name_required")
      isValid = false
    } else if (!/^[A-Za-z\s]+$/.test(selectedFirstName)) {
      setFirstNameError("Only characters allowed")
      if (!firstErrorMessage) firstErrorMessage = "Only characters allowed"
      isValid = false
    } else if (selectedFirstName.length > 255) {
      setFirstNameError("Maximum 255 characters allowed")
      if (!firstErrorMessage) firstErrorMessage = "Maximum 255 characters allowed"
      isValid = false
    } else {
      setFirstNameError('')
    }

    // ---- Representative Last Name ----
    if (!selectedLastName || !selectedLastName.trim()) {
      setLastNameError(t("contact.add_contact_form.validation_last_name"))
      if (!firstErrorMessage) firstErrorMessage = t("contact.add_contact_form.validation_last_name")
      isValid = false
    } else if (!/^[A-Za-z\s]+$/.test(selectedLastName)) {
      setLastNameError("Only characters allowed")
      if (!firstErrorMessage) firstErrorMessage = "Only characters allowed"
      isValid = false
    } else if (selectedLastName.length > 255) {
      setLastNameError("Maximum 255 characters allowed")
      if (!firstErrorMessage) firstErrorMessage = "Maximum 255 characters allowed"
      isValid = false
    } else {
      setLastNameError('')
    }

    // ---- Representative Email ----
    const resEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
    if (!selectedResEmail || !selectedResEmail.trim()) {
      setResEmailError(t("bussiness_profile.require_email"))
      if (!firstErrorMessage) firstErrorMessage = t("bussiness_profile.require_email")
      isValid = false
    } else if (!resEmailRegex.test(selectedResEmail)) {
      setResEmailError(t("bussiness_profile.valid_email"))
      if (!firstErrorMessage) firstErrorMessage = t("bussiness_profile.valid_email")
      isValid = false
    } else {
      setResEmailError('')
    }

    const isPhoneValid = validatePhoneForm(selectedPhone, selectedWorkPhone);
    if (!isPhoneValid) {
      isValid = false;
    }

    // Company Phone Required Check (handled by validator, but sync local state)
    if (!selectedPhone.trim() || validatorErrors.phone) {
      setPhoneError(validatorErrors.phone || t("bussiness_profile.company_phone_required"))
      isValid = false
    } else {
      setPhoneError('')
    }

    // Work Phone (Representative Phone) Required Check
    if (!selectedWorkPhone.trim() || validatorErrors.work_phone) {
      setError(validatorErrors.work_phone || t("bussiness_profile.require_phone"))
      isValid = false
    } else {
      setError('')
    }

    // const phone = selectedPhone.replace(/\s+/g, '')

    // // Count ALL digits in the entire phone
    // const totalDigits = phone.replace(/[^\d]/g, '').length

    // let isValidPhone = false

    // if (phone.startsWith('+')) {
    //   isValidPhone = totalDigits >= 11 && totalDigits <= 16
    // } else {
    //   // No country code: need 10-15 digits total
    //   isValidPhone = totalDigits >= 10 && totalDigits <= 15
    // }

    // if (!phone.trim() || !isValidPhone) {
    //   setPhoneError(t("bussiness_profile.require_phone"))
    //   if (!firstErrorMessage) firstErrorMessage = t("bussiness_profile.company_phone_required")
    //   isValid = false
    // } else {
    //   setPhoneError('')
    // }
    // // ---- Work phone ----
    // const workPhone = selectedWorkPhone?.replace(/\s+/g, '') ?? ''
    // if (!workPhone.trim()) {
    //   setError(t("bussiness_profile.require_phone"))
    //   if (!firstErrorMessage) firstErrorMessage = t("bussiness_profile.require_phone")
    //   isValid = false
    // } else if (!phoneCoRegex.test(workPhone)) {
    //   setError(t("bussiness_profile.valid_phone"))
    //   if (!firstErrorMessage)
    //     firstErrorMessage = t("bussiness_profile.valid_phone")
    //   isValid = false
    // } else {
    //   setError('')
    // }

    // ✅ show only the first toast message
    if (!isValid && firstErrorMessage) {
      //toast.error(firstErrorMessage, { duration: 3000 })
    }

    return isValid
  }

  const handleUpdateProfile = async () => {
    if (!business) return
    setLoading(true)

    const isValid = validateProfileFields()

    if (!isValid) {
      setLoading(false)
      return
    }
    try {
      const payload: Record<string, any> = {}

      const appendIfExists = (key: string, value: any) => {
        if (value !== null && value !== undefined && value !== '') {
          payload[key] = value
        }
      }

      appendIfExists('id', business.company.id)
      appendIfExists(
        'friendly_business_name',
        business.company.friendly_business_name
      )
      appendIfExists('name', business.company.name)
      appendIfExists('email', business.company.email)
      appendIfExists('phone', selectedPhone)
      appendIfExists('business_website', business.company.business_website)
      appendIfExists('business_niche', business.company.business_niche)
      appendIfExists('address', business.company.address)
      appendIfExists('city', business.company.city)
      appendIfExists('state_id', selectedState)
      appendIfExists('country_id', selectedCountry)
      appendIfExists('city_id', selectedCity)
      appendIfExists('zip_code', business.company.zip_code)
      appendIfExists('timezone_id', selectedTimeZone)
      appendIfExists('first_name', selectedFirstName)
      appendIfExists('last_name', selectedLastName)
      appendIfExists('work_email', selectedResEmail)
      appendIfExists('job_title', selectedJobPosition)
      appendIfExists('mobile_no', selectedWorkPhone)
      appendIfExists('business_type_id', selectedBusinessType)
      appendIfExists('business_industry_id', selectedBusinessIndustry)
      appendIfExists('business_registration_type_id', selectedBusinessReg)
      appendIfExists('business_registration_no', businessRegistrationNo)

      payload['business_regions'] =
        selectedRegions.length > 0 ? selectedRegions : []
      const updated = await updateBusiness(payload)
      setBusiness(updated)

      // ✅ Sync individual states immediately from response
      if (updated?.company) {
        if (updated.company.country_id) setSelectedCountry(updated.company.country_id.toString())
        else if (updated.company.country?.id) setSelectedCountry(updated.company.country.id.toString())

        if (updated.company.state_id) setSelectedState(updated.company.state_id.toString())
        else if (updated.company.state?.id) setSelectedState(updated.company.state.id.toString())

        if (updated.company.city_id) setSelectedCity(updated.company.city_id.toString())
        else if (updated.company.city?.id) setSelectedCity(updated.company.city.id.toString())

        if (updated.company.timezone_id) setSelectedTimeZone(updated.company.timezone_id.toString())
        else if (updated.company.timezone?.id) setSelectedTimeZone(updated.company.timezone.id.toString())

        if (updated.company.business_type_id) setSelectedBusinessType(updated.company.business_type_id.toString())
        if (updated.company.business_industry_id) setSelectedBusinessIndustry(updated.company.business_industry_id.toString())
        if (updated.company.business_registration_type_id) setSelectedBusinessReg(updated.company.business_registration_type_id.toString())
        if (updated.company.business_registration_no) setBusinessRegistrationNo(updated.company.business_registration_no)

        if (updated.company.phone) setSelectedPhone(updated.company.phone)
      }

      if (updated?.employee) {
        if (updated.employee.first_name) setSelectedFirstName(updated.employee.first_name)
        if (updated.employee.last_name) setSelectedLastName(updated.employee.last_name)
        if (updated.employee.work_email) setSelectedResEmail(updated.employee.work_email)
        if (updated.employee.job_title) setSelectedJobPosition(updated.employee.job_title)
        if (updated.employee.mobile_no) setSelectedWorkPhone(updated.employee.mobile_no)
      }

      // Update Auth Context
      if (updated?.company) {
        const companyUpdate = { ...updated.company }
        // Ensure timezone string is used for storage
        if (updated.company.timezone?.name) {
          companyUpdate.timezone = updated.company.timezone.name
        }
        updateCompany(companyUpdate)
      }

      if (updated?.employee) {
        updateUser({
          name: `${updated.employee.first_name} ${updated.employee.last_name}`,
          email: updated.employee.work_email || updated.employee.email,
        })
      }
      const logoFormData = new FormData()
      logoFormData.append('id', String(business.company.id ?? ''))
      if (selectedImage?.file) {
        logoFormData.append('logo', selectedImage.file)
        logoFormData.append('remove_logo', '0')
      } else if (!selectedImage?.preview && businessData?.company?.logo) {
        logoFormData.append('remove_logo', '1')
      }

      // Favicon handling
      if (selectedFavicon?.file) {
        logoFormData.append('favicon', selectedFavicon.file)
        logoFormData.append('remove_favicon', '0')
      } else if (!selectedFavicon?.preview && businessData?.company?.favicon) {
        logoFormData.append('remove_favicon', '1')
      }

      let logoResponse = await updateBusinessLogo(logoFormData)

      // Get existing stored values first
      const existingLogo = localStorage.getItem("business_logo")
      const existingFavicon = localStorage.getItem("business_favicon")

      if (logoResponse) {
        const newLogo = logoResponse?.logo;
        const newFavicon = logoResponse?.favicon;

        if (newLogo) {
          localStorage.setItem('companyLogo', newLogo);
          localStorage.setItem("business_logo", newLogo || fallbackCompanyLogo)
        } else if (!selectedImage?.preview && businessData?.company?.logo) {
          // Logo removed
          localStorage.setItem("business_logo", fallbackCompanyLogo)
          localStorage.removeItem('companyLogo');
        } else {
          // No change → keep existing
          if (!existingLogo) {
            localStorage.setItem("business_logo", fallbackCompanyLogo)
          }
        }

        if (newFavicon) {
          localStorage.setItem("business_favicon", newFavicon || fallbackFavicon)
        } else if (!selectedFavicon?.preview && businessData?.company?.favicon) {
          // Favicon removed
          localStorage.setItem("business_favicon", fallbackFavicon)
        } else {
          // No change → keep existing
          if (!existingFavicon) {
            localStorage.setItem("business_favicon", fallbackFavicon)
          }
        }
      }

      queryClient.invalidateQueries({
        queryKey: ['businessLogo'],
      })
      queryClient.invalidateQueries({
        queryKey: ['businessProfile'],
      })

      setIsFetching(true)
      // setSaveStatus(true)
      // const latest = await getSuperAdmindetils()
      setIsFetching(false)
      useBrandingStore.getState().setIsProfileUpdated(!isProfileUpdated)
      toast.success(t("bussiness_profile.company_profile_update"), { duration: 3000 })
      // setLatestBusiness(latest)
    } catch (err: any) {
      const errormessage = err.response.data.message;
      if (errormessage.includes('email')) {
        toast.error(errormessage, { duration: 3000 })
        setEmailError(errormessage)
      } else {
        toast.error(t("bussiness_profile.fail_company_profile_update"), { duration: 3000 })
      }
    } finally {
      setLoading(false)
    }
  }

  // const formatPhone = (value: string) => {
  //   if (!value) return ''
  //   const digits = value.replace(/\D/g, '')
  //   if (digits.length <= 3) return `(${digits}`
  //   if (digits.length <= 6) return `(${digits.slice(0, 3)})-${digits.slice(3)}`
  //   return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`
  // }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(value)) {
      setEmailError(t("bussiness_profile.valid_email"))
    } else {
      setEmailError('')
    }
    setBusiness((prev: any) => ({
      ...prev,
      company: {
        ...prev.company,
        email: value,
      },
    }))
  }

  // const phoneRegex = /^\(\d{3}\) \d{3}-\d{4}$/
  // const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const rawValue = e.target.value
  //   const digits = rawValue.replace(/\D/g, '')
  //   const formattedPhone = formatPhone(digits)
  //   setBusiness((prev: any) => ({
  //     ...prev,
  //     company: {
  //       ...prev.company,
  //       phone: formattedPhone,
  //     },
  //   }))
  //   if (!phoneRegex.test(formattedPhone)) {
  //     setPhoneError('Enter a valid phone number, e.g., (123) 456-7890')
  //   } else {
  //     setPhoneError('')
  //   }
  // }

  const websiteRegex = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/
  const handleWebsiteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setBusiness((prev: any) => ({
      ...prev,
      company: {
        ...prev.company,
        business_website: value,
      },
    }))
    setWebsiteError(value.length > 0 && !websiteRegex.test(value))
  }

  // const phoneCoRegex = /^\(\d{3}\) \d{3}-\d{4}$/
  // const handlePhoneCoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const value = e.target.value

  //   setSelectedWorkPhone(value)

  //   if (!phoneCoRegex.test(value)) {
  //     setError('Enter a valid phone number with country code')
  //   } else {
  //     setError('')
  //   }
  // }

  const permission = usePermissionStore((state) => state.permissions)
  const hasAccess =
    permission.includes('settings.business_profile.add') ||
    permission.includes('settings.business_profile.edit')

  /* const [selectedCountryId, setSelectedCountryId] = useState<string>('')
   console.log("selectedCountryId======<<<", selectedCountryId);
 
   const [userCountry, setUserCountry] = useState('');
   console.log("userCountry=======>>>", userCountry);
 
   const [userTimezone, setUserTimezone] = useState('');
   console.log("userTimezone=======>><<<", userTimezone);
 
   useEffect(() => {
     getUserLocation().then((res) => {
       setSelectedCountryId(res?.country?.id ? String(res?.country?.id) : '');
       setUserCountry(res?.country?.name);
       setUserTimezone(res?.timezone?.name);
 
       if (res?.state) {
         setSelectedState(String(res?.state?.id));
         setSelectedStateName(res?.state?.name);
       }
     });
  
   }, []);*/

  function BusinessProfileSkeleton() {
    return (
      <Card className="w-full rounded-xl bg-white shadow-sm">
        <CardContent className="grid grid-cols-12 gap-6 p-6">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="col-span-12 sm:col-span-6 lg:col-span-4 2xl:col-span-3 flex flex-col gap-2">
              <div className="h-4 w-28 bg-gray-300 rounded animate-pulse" />
              <div className="h-10 w-full bg-gray-200 rounded-md animate-pulse" />
            </div>
          ))}

          <div className="col-span-12 mt-6 flex justify-end gap-4">
            <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse" />
            <div className="h-10 w-32 bg-gray-200 rounded-md animate-pulse" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <PhoneCountrySyncProvider initialIsoCode={phoneIso} initialDialCode={phoneCountryCode}>
      {isPageLoading ? (
        <div className='mx-3'>
          <BusinessProfileSkeleton />
        </div>
      ) : (
        <>
          <div className='mt-2 p-2'>
            <CardContent className='px-3 md:px-4 grid grid-cols-1 sm:grid-cols-2 gap-8 xl:grid-cols-4 mt-1'>
              <div className='col-span-2 flex items-start justify-start'>
                {/* Crop Dialog */}
                <Dialog open={cropDialogOpen} onOpenChange={setCropDialogOpen}>
                  <DialogContent className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'>
                    <div className='max-h-[90vh] w-full max-w-4xl overflow-auto rounded-lg bg-white p-6 shadow-lg'>
                      <DialogHeader className='mb-4'>
                        <DialogTitle className='text-xl font-semibold'>
                          {t("bussiness_profile.label_crop_logo")}
                        </DialogTitle>
                        <p className='mt-2 text-sm text-gray-600'>
                          {t("bussiness_profile.label_crop_logo_desc")}
                        </p>
                      </DialogHeader>

                      <div className='space-y-6'>
                        {originalImage && (
                          <div className='flex justify-center rounded-lg bg-gray-50 p-4'>
                            <ReactCrop
                              crop={crop}
                              onChange={(_, percentCrop) => setCrop(percentCrop)}
                              onComplete={(c) => setCompletedCrop(c)}
                              className='max-h-[60vh]'
                              keepSelection
                              minWidth={50}
                              minHeight={50}
                            >
                              <img
                                ref={imageReff}
                                src={originalImage}
                                alt='Crop preview'
                                style={{
                                  maxHeight: '60vh',
                                  maxWidth: '100%',
                                  display: 'block',
                                }}
                                onLoad={() => {
                                  // Reset crop to cover entire image when it loads
                                  if (imageReff.current) {
                                    const { width, height } = imageReff.current
                                    const minDimension = Math.min(width, height)
                                    setCrop({
                                      unit: 'px',
                                      width: minDimension,
                                      height: minDimension,
                                      x: (width - minDimension) / 2,
                                      y: (height - minDimension) / 2,
                                    })
                                  }
                                }}
                              />
                            </ReactCrop>
                          </div>
                        )}
                      </div>

                      <DialogFooter className='mt-6 flex justify-end gap-3'>
                        <Button
                          variant='outline'
                          onClick={handleCropCancel}
                          className='min-w-[100px]'
                        >
                          {t("bussiness_profile.button_cancel")}
                        </Button>
                        <Button
                          onClick={handleCropComplete}
                          className='min-w-[100px] bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btn-color)]/90'
                        >
                          {t("bussiness_profile.button_apply_crop")}
                        </Button>
                      </DialogFooter>
                    </div>
                  </DialogContent>
                </Dialog>

                {/* Favicon Crop Dialog */}
                <Dialog open={faviconCropDialogOpen} onOpenChange={setFaviconCropDialogOpen}>
                  <DialogContent className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'>
                    <div className='max-h-[90vh] w-full max-w-4xl overflow-auto rounded-lg bg-white p-6 shadow-lg'>
                      <DialogHeader className='mb-4'>
                        <DialogTitle className='text-xl font-semibold'>
                          {t("bussiness_profile.label_crop_favicon")}
                        </DialogTitle>
                        <p className='mt-2 text-sm text-gray-600'>
                          {t("bussiness_profile.label_crop_favicon_desc")}
                        </p>
                      </DialogHeader>

                      <div className='space-y-6'>
                        {faviconOriginalImage && (
                          <div className='flex justify-center rounded-lg bg-gray-50 p-4'>
                            <ReactCrop
                              crop={faviconCrop}
                              onChange={(_, percentCrop) => setFaviconCrop(percentCrop)}
                              onComplete={(c) => setFaviconCompletedCrop(c)}
                              className='max-h-[60vh]'
                              aspect={1}
                              keepSelection
                              minWidth={32}
                              minHeight={32}
                            >
                              <img
                                ref={favIconReff}
                                src={faviconOriginalImage}
                                alt='Favicon Crop preview'
                                style={{
                                  maxHeight: '60vh',
                                  maxWidth: '100%',
                                  display: 'block',
                                }}
                                onLoad={() => {
                                  if (favIconReff.current) {
                                    const { width, height } = favIconReff.current
                                    const minDimension = Math.min(width, height)
                                    setFaviconCrop({
                                      unit: 'px',
                                      width: minDimension,
                                      height: minDimension,
                                      x: (width - minDimension) / 2,
                                      y: (height - minDimension) / 2,
                                    })
                                  }
                                }}
                              />
                            </ReactCrop>
                          </div>
                        )}
                      </div>

                      <DialogFooter className='mt-6 flex justify-end gap-3'>
                        <Button
                          variant='outline'
                          onClick={handleFaviconCropCancel}
                          className='min-w-[100px]'
                        >
                          {t("bussiness_profile.button_cancel")}
                        </Button>
                        <Button
                          onClick={handleFaviconCropComplete}
                          className='min-w-[100px] bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btn-color)]/90'
                        >
                          {t("bussiness_profile.button_apply_crop")}
                        </Button>
                      </DialogFooter>
                    </div>
                  </DialogContent>
                </Dialog>

                {/* Logo Display and Upload Section */}
                <div className='flex flex-col sm:flex-row items-center gap-4 md:gap-6 lg:gap-10 w-full'>
                  <div className='flex flex-col items-center gap-4 w-full'>
                    <div className=''>
                      <CardTitle className='text-md text-[#111322]'>
                        {t("bussiness_profile.label_logo")}
                      </CardTitle>
                    </div>
                    <div className='w-full h-[100px] rounded-md'>
                      {loading ? (
                        <div className='flex h-full w-full items-center justify-center bg-gray-50/50 rounded-md'>
                          <Loader2 className='h-8 w-8 animate-spin text-[var(--crm-btn-color)]' />
                        </div>
                      ) : selectedImage?.preview ? (
                        <img
                          src={selectedImage.preview}
                          alt='Business Logo'
                          className='max-h-full w-full h-full m-auto object-contain rounded-md'
                        />
                      ) : business?.company?.logo && !logoError ? (
                        <img
                          src={business.company.logo}
                          alt='Business Logo'
                          className='max-h-full w-full h-full m-auto object-contain rounded-md'
                          onError={() => {
                            setLogoError(true);
                          }}
                        />
                      ) : fallbackLogo ? (
                        <img
                          src={fallbackCompanyLogo}
                          alt='Fallback Logo'
                          className='max-h-full w-full h-full m-auto object-contain rounded-md'
                        />
                      ) : (
                        <div className='flex h-full w-full items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-100 text-3xl font-semibold text-gray-500'>
                          {(business?.company?.name?.[0] || '').toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className='text-center'>
                      <p className=' text-muted-foreground mb-4 max-w-xs text-xs'>
                        {t("bussiness_profile.logo_desc")}
                      </p>
                      {(permission.includes('settings.business_profile.add') ||
                        permission.includes('settings.business_profile.edit')) && (
                          <div className='flex flex-col justify-center gap-2 sm:flex-row'>
                            <input
                              type='file'
                              accept='image/*'
                              ref={fileInputRef}
                              onChange={handleImageChange}
                              className='hidden'
                            />

                            <Button
                              variant='outline'
                              onClick={handleRemove}
                              disabled={
                                !hasAccess ||
                                (!selectedImage?.preview && !business?.company?.logo)
                              }
                              className=' gap-2 text-xs sm:w-24'
                            >
                              <Trash2 className='h-4 w-4' />
                              {t("bussiness_profile.button_remove")}
                            </Button>

                            <Button
                              onClick={handleButtonClick}
                              className=' gap-2 bg-[var(--crm-btn-color)] text-xs hover:bg-[var(--crm-btn-color)]/90 sm:w-24'
                            >
                              <Upload className='h-4 w-4' />
                              {t("bussiness_profile.button_upload")}
                            </Button>
                          </div>
                        )}
                    </div>
                  </div>

                  <Separator className='!w-[1px] !h-[240px] hidden sm:block' />

                  {/* Favicon Display and Upload Section */}
                  <div className='flex flex-col items-center gap-4 w-full'>
                    <div className=''>
                      <CardTitle className='text-md text-[#111322]'>
                        {t("bussiness_profile.label_favicon")}
                      </CardTitle>
                    </div>
                    <div className='w-[100px] h-[100px] rounded-md'>
                      {loading ? (
                        <div className='flex h-full w-full items-center justify-center bg-gray-50/50 rounded-md'>
                          <Loader2 className='h-8 w-8 animate-spin text-[var(--crm-btn-color)]' />
                        </div>
                      ) : selectedFavicon?.preview ? (
                        <img
                          src={selectedFavicon.preview}
                          alt='Business Favicon'
                          className='max-h-full w-full h-full m-auto object-contain rounded-md'
                        />
                      ) : business?.company?.favicon && !faviconError ? (
                        <img
                          src={business.company.favicon}
                          alt='Business Favicon'
                          className='max-h-full w-full h-full m-auto object-contain rounded-md'
                          onError={() => {
                            setFaviconError(true);
                          }}
                        />
                      ) : (
                        // <div className='flex h-full w-full items-center justify-center text-gray-400'>
                        //   <Upload className='h-4 w-4 opacity-20' />
                        // </div>
                        <img
                          src={fallbackFavicon}
                          alt='Fallback Logo'
                          className='max-h-full w-full h-full m-auto object-contain rounded-md'
                        />
                      )}
                    </div>

                    <div className='text-center'>
                      <p className=' text-muted-foreground mb-4 max-w-xs text-xs'>
                        {t("bussiness_profile.favicon_desc")}
                      </p>
                      {(permission.includes('settings.business_profile.add') ||
                        permission.includes('settings.business_profile.edit')) && (
                          <div className='flex flex-col justify-center gap-2 sm:flex-row'>
                            <input
                              type='file'
                              accept='image/*,.ico'
                              ref={favIconInputRef}
                              onChange={handleFaviconChange}
                              className='hidden'
                            />

                            <Button
                              variant='outline'
                              onClick={handleFaviconRemove}
                              disabled={
                                !hasAccess ||
                                (!selectedFavicon?.preview && !business?.company?.favicon)
                              }
                              className=' gap-2 text-xs sm:w-24'
                            >
                              <Trash2 className='h-4 w-4' />
                              {t("bussiness_profile.button_remove")}
                            </Button>

                            <Button
                              onClick={handleFaviconButtonClick}
                              className=' gap-2 bg-[var(--crm-btn-color)] text-xs hover:bg-[var(--crm-btn-color)]/90 sm:w-24'
                            >
                              <Upload className='h-4 w-4' />
                              {t("bussiness_profile.button_upload")}
                            </Button>
                          </div>
                        )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column - Form Fields */}
              <div className='col-span-2 grid grid-cols-1 gap-4 gap-y-2 md:grid-cols-2 lg:grid-cols-2 lg:border-gray-300 xl:pl-6 xl:grid-cols-2'>
                <div className='space-y-2'>
                  <Label className=' text-sm'>{t("bussiness_profile.label_company_name")}<span className='text-red-500'>*</span></Label>
                  <Input
                    placeholder={t("bussiness_profile.placeholder_company_name")}
                    className={`py-4.5 ${legalnameError ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : " "}`}
                    value={business?.company?.name ?? ''}
                    onChange={(e) => {
                      const value = e.target.value
                      const regex = /^[A-Za-z\s]*$/

                      if (!regex.test(value)) {
                        setLegalNameError('Only alphabets are allowed.')
                        return
                      }

                      if (value.length > 100) {
                        setLegalNameError('Maximum 100 characters allowed.')
                        return
                      }

                      setBusiness((prev: any) => ({
                        ...prev,
                        company: {
                          ...prev.company,
                          name: value,
                        },
                      }))

                      if (value.trim()) {
                        setLegalNameError('')
                      }
                    }}
                    disabled={!hasAccess}
                  />
                  {legalnameError && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {legalnameError}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <Label className=' text-sm'>
                    {t("bussiness_profile.label_company_email")}<span className='text-red-500'>*</span>
                  </Label>
                  <Input
                    type='email'
                    placeholder={t("bussiness_profile.placeholder_company_email")}
                    className={` ${emailError ? 'border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30' : ''} py-4.5 `}
                    value={business?.company?.email ?? ''}
                    onChange={handleEmailChange}
                    disabled={!hasAccess}
                  />
                  {emailError && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {emailError}
                    </p>
                  )}
                </div>
                {/* <div className='space-y-2'>
                <Label className=' text-sm'>
                  Company Phone <span className='text-red-500'>*</span>
                </Label>
                <Input
                  placeholder='Enter Company Phone'
                  value={formatPhone(business?.company?.phone ?? '')}
                  className={` ${phoneError ? 'border-red-500' : ''} py-4.5 focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500`}
                  onChange={handlePhoneChange}
                />
                {phoneError && (
                  <p className=' text-xs text-red-500'>{phoneError}</p>
                )}
              </div> */}

                <div className='space-y-2'>
                  <Label className=' text-sm text-nowrap'>
                    {t("bussiness_profile.label_company_phone")} <span className='text-red-500'>*</span>
                  </Label>
                  <div>
                    <CompanyPhoneInput
                      disabled={!hasAccess}
                      selectedPhone={selectedPhone}
                      setSelectedPhone={setSelectedPhone}
                      phoneIso={phoneIso}
                      setPhoneIso={setPhoneIso}
                      phoneCountryCode={phoneCountryCode}
                      setPhoneCountryCode={setPhoneCountryCode}
                      lastCountry={lastCountry}
                      phoneError={phoneError}
                      setPhoneError={setPhoneError}
                      validatorError={validatorErrors.phone}
                      clearError={clearError}
                      handleChange={handleChange}
                      companyPhonePlaceholder={t("bussiness_profile.placeholder_company_phone")}
                      companyPhoneLabel={t("bussiness_profile.label_company_phone")}
                    />
                  </div>
                  {(phoneError || validatorErrors.phone) && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {phoneError || validatorErrors.phone}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <Label className=' text-sm'>{t("bussiness_profile.label_company_website")}</Label>
                  <Input
                    placeholder={t("bussiness_profile.placeholder_company_website")}
                    className={`py-4.5 ${websiteError ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : " "}`}
                    value={business?.company?.business_website}
                    onChange={handleWebsiteChange}
                    disabled={!hasAccess}
                  />
                  {websiteError && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {t("bussiness_profile.valid_website_url")}
                    </p>
                  )}
                </div>
                <div className='space-y-2'>
                  <Label className=' text-sm'>{t("bussiness_profile.label_industry")}</Label>
                  <Select
                    value={selectedBusinessIndustry}
                    onValueChange={(value: any) =>
                      setSelectedBusinessIndustry(value)
                    }
                    disabled={!hasAccess}
                  >
                    <SelectTrigger
                      className={` w-full rounded-md border py-4.5 [&>svg]:!text-black [&>svg]:opacity-100`}
                    >
                      <SelectValue placeholder={t("bussiness_profile.placeholder_industry")} />
                    </SelectTrigger>
                    <SelectContent>
                      {businessIndustry.map((ins) => (
                        <SelectItem key={ins.id} value={ins.id.toString()}>
                          {ins.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </div>
          {/* Business Physical Address */}
          <div className='w-full py-6 px-3 md:px-6'>
            <Separator />
            <div className='space-y-6 py-6'>
              <h3 className='text-md  text-[#111322] font-semibold'>
                {t("bussiness_profile.label_company_physical_address")}
              </h3>
              {/* Row 1 */}
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4'>
                <div className='space-y-2 md:col-span-1'>
                  <Label className=' text-sm'>{t("bussiness_profile.label_address")}</Label>
                  <Textarea
                    id='street'
                    placeholder={t("bussiness_profile.placeholder_address")}
                    className=' min-h-9 rounded-md py-2 '
                    value={business?.company?.address}
                    onChange={(e) =>
                      setBusiness((prev: any) => ({
                        ...prev,
                        company: {
                          ...prev.company,
                          address: e.target.value,
                        },
                      }))
                    }
                    disabled={!hasAccess}
                  />
                </div>
                {/* <div className='space-y-2'>
                <Label className=' text-sm'>Country</Label>
                <Select
                  value={selectedCountry}
                  onValueChange={(value) => setSelectedCountry(value)}
                >
                  <SelectTrigger
                    className={` w-full rounded-lg border border-gray-300 py-4.5 focus:outline-none focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500`}
                  >
                    <SelectValue placeholder='Select Country' />
                  </SelectTrigger>
                  <SelectContent className='scrollbar-thin z-50 max-h-60 overflow-y-auto'>
                    {countries.map((country) => (
                      <SelectItem key={country.id} value={country.id.toString()}>
                        {country.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div> */}

                <div className='relative mt-1' ref={countryDropdownRef}>
                  <label
                    className={` mb-1 block text-sm font-medium ${isFocusedCountry ? ' ' : 'text-[#030712]'}`}
                  >
                    {t("bussiness_profile.label_country")}
                  </label>

                  <div className='relative'>
                    <Input
                      placeholder={t("bussiness_profile.placeholder_country")}
                      value={selectedCountryName}
                      onChange={(e) => handleCountrySearch(e.target.value)}
                      onFocus={handleCountryFocus}
                      onBlur={() => setIsFocusedCountry(false)}
                      autoComplete='off'
                      disabled={!hasAccess}
                      className={`!placeholder:text-sm w-full rounded-md border py-4.5 pr-20 
                                !text-sm text-xs placeholder:text-md  sm:text-sm
                                ${'placeholder:text-gray-400'}`}
                    />

                    <div className='absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-1'>
                      <button
                        type='button'
                        onClick={toggleCountryDropdown}
                        className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 opacity-100 text-black ${isCountryDropdownOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </div>

                    {isCountryDropdownOpen && (
                      <div className='absolute z-[9] mt-1 max-h-60 w-full overflow-auto rounded-lg border border-gray-200 bg-white text-sm shadow-md'>
                        {filteredCountries.length > 0 ? (
                          filteredCountries.map((c: any) => (
                            <div
                              key={c.id}
                              className={`flex cursor-pointer items-center justify-between px-3 py-2 hover:bg-blue-50 ${c.id.toString() === selectedCountry ? 'bg-blue-50' : ''}`}
                              onClick={() => handleSelectCountry(c)}
                            >
                              <span>{c.name}</span>
                              {c.id.toString() === selectedCountry && (
                                <span className='font-bold text-blue-500'>✔</span>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className='px-3 py-2 text-gray-400'>
                            {t("bussiness_profile.no_result_found")}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className='relative m-1' ref={stateDropdownRef}>
                  <label
                    className={` mb-1 block text-sm font-medium ${isFocusedState ? ' ' : 'text-[#030712]'}`}
                  >
                    {t("bussiness_profile.label_state")}
                  </label>

                  <div className='relative'>
                    <Input
                      placeholder={t("bussiness_profile.placeholder_state")}
                      value={selectedStateName}
                      onChange={(e) => handleStateSearch(e.target.value)}
                      onFocus={handleStateFocus}
                      onBlur={() => setIsFocusedState(false)}
                      autoComplete='off'
                      disabled={!hasAccess}
                      className='!placeholder:text-xs w-full rounded-md border py-4.5 pr-16 !text-sm text-xs placeholder:text-md  sm:text-sm'
                    />

                    <div className='absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-1'>
                      <button
                        type='button'
                        onClick={toggleStateDropdown}
                        className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 opacity-100 text-black ${isStateDropdownOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </div>

                    {isStateDropdownOpen && (
                      <div className='absolute z-[9] mt-1 max-h-60 w-full overflow-auto rounded-lg border border-gray-200 bg-white text-sm shadow-md'>
                        {filteredStates.length > 0 ? (
                          filteredStates.map((s) => (
                            <div
                              key={s.id}
                              className={`flex cursor-pointer items-center justify-between px-3 py-2 hover:bg-blue-50 ${s.id.toString() === selectedState ? 'bg-blue-50' : ''}`}
                              onClick={() => handleSelectState(s)}
                            >
                              <span>{s.name}</span>
                              {s.id.toString() === selectedState && (
                                <span className='font-bold text-blue-500'>✔</span>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className='px-3 py-2 text-gray-400'>
                            {t("bussiness_profile.no_result_found")}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className='relative mt-1' ref={cityDropdownRef}>
                  <label
                    className={` mb-1 block text-sm font-medium ${isFocusedCity ? ' ' : 'text-[#030712]'}`}
                  >
                    {t("bussiness_profile.label_city")}

                  </label>

                  <div className='relative'>
                    <Input
                      placeholder={t("bussiness_profile.placeholder_city")}
                      value={selectedCityName}
                      onChange={(e) => handleCitySearch(e.target.value)}
                      onFocus={handleCityFocus}
                      onBlur={() => setIsFocusedCity(false)}
                      autoComplete='off'
                      disabled={!hasAccess}
                      className='!placeholder:text-xs w-full rounded-md border py-4.5 pr-20 !text-sm text-xs placeholder:text-md  sm:text-sm'
                    />

                    <div className='absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-1'>
                      <button
                        type='button'
                        onClick={toggleCityDropdown}
                        className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 opacity-100 text-black ${isCityDropdownOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </div>

                    {isCityDropdownOpen && (
                      <div className='absolute z-[9] mt-1 max-h-60 w-full overflow-auto rounded-lg border border-gray-200 bg-white text-sm shadow-md'>
                        {filteredCities.length > 0 ? (
                          filteredCities.map((city) => (
                            <div
                              key={city.id}
                              className={`flex cursor-pointer items-center justify-between px-3 py-2 hover:bg-blue-50 ${city.id.toString() === selectedCity ? 'bg-blue-50' : ''}`}
                              onClick={() => handleSelectCity(city)}
                            >
                              <span>{city.name}</span>
                              {city.id.toString() === selectedCity && (
                                <span className='font-bold text-blue-500'>✔</span>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className='px-3 py-2 text-gray-400'>
                            {t("bussiness_profile.no_result_found")}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {/* Row 2 */}
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4'>
                <div className='translate-y-[-8px] space-y-2'>
                  <Label className=' text-sm'>{t("bussiness_profile.label_postal/zip_code")} </Label>
                  <Input
                    id='postal'
                    placeholder={t("bussiness_profile.placeholder_postal/zip_code")}
                    className={`py-4.5 ${zipCodeError ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : " "}`}
                    value={business?.company?.zip_code ?? ''}
                    onChange={(e) => {
                      const value = e.target.value
                      const regex = /^[A-Za-z0-9-]*$/ // letters, numbers, hyphen

                      if (!regex.test(value)) {
                        setZipCodeError(
                          'Only letters, numbers, and hyphen (-) are allowed.'
                        )
                        return
                      } else {
                        setZipCodeError('')
                      }

                      setBusiness((prev: any) => ({
                        ...prev,
                        company: {
                          ...prev.company,
                          zip_code: value,
                        },
                      }))
                    }}
                    disabled={!hasAccess}
                  />
                  {zipCodeError && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {zipCodeError}
                    </p>
                  )}
                </div>
                <div className='translate-y-[-8px] space-y-2'>
                  {/* <Label className=' text-sm'>Time Zone</Label>

                <Select
                  value={selectedTimeZone}
                  onValueChange={setSelectedTimeZone}
                  disabled={!hasAccess}
                >
                  <SelectTrigger className='w-full py-4.5'>
                    <SelectValue placeholder='Choose Timezone' />
                  </SelectTrigger>
                  <SelectContent className='scrollbar-thin z-50 max-h-60 overflow-y-auto'>
                    {timeZones.map((time) => (
                      <SelectItem key={time.id} value={time.id.toString()}>
                        {time.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select> */}
                  <Label className=' text-sm'>{t("bussiness_profile.label_timezone")}</Label>
                  <TimezoneSearch
                    value={selectedTimeZone}
                    onValueChange={(value) =>
                      setSelectedTimeZone(value)
                    }
                    showLabel={false}
                    useId={true}
                  // errorMessage={errors.timezone}
                  />
                </div>
              </div>
              {/* Row 3 */}
              {/* <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4'>
              
            </div> */}
            </div>
          </div>
          {/* Authorized Representative */}
          <div className='w-full py-6 px-3 md:px-6 pt-0'>
            <div className='translate-y-[-25px]'>
              <Separator />
            </div>
            <div className='space-y-6'>
              <h3 className='text-md  text-[#111322] font-semibold'>
                {t("bussiness_profile.label_authorized_representative")}
              </h3>
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4'>
                <div className='space-y-2'>
                  <Label className=' text-sm'>{t("contact.first_name")} <span className='text-red-500'>*</span></Label>
                  <Input
                    className={` w-full py-4.5 ${firstNameError ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                    placeholder={t("contact.placeholder_first_name")}
                    value={selectedFirstName}
                    onChange={(e) => {
                      const value = e.target.value
                      const regex = /^[A-Za-z\s]*$/
                      if (!regex.test(value)) {
                        setFirstNameError('Only characters allowed')
                        return
                      }
                      if (value.length > 255) {
                        setFirstNameError('Maximum 255 characters allowed')
                        return
                      }
                      setSelectedFirstName(value)
                      if (value.trim()) setFirstNameError('')
                    }}
                    disabled={!hasAccess}
                  />
                  {firstNameError && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {firstNameError}
                    </p>
                  )}
                </div>
                <div className='space-y-2'>
                  <Label className=' text-sm'>{t("contact.last_name")} <span className='text-red-500'>*</span></Label>
                  <Input
                    className={` w-full py-4.5 ${lastNameError ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                    placeholder={t("contact.placeholder_last_name")}
                    value={selectedLastName}
                    onChange={(e) => {
                      const value = e.target.value
                      const regex = /^[A-Za-z\s]*$/
                      if (!regex.test(value)) {
                        setLastNameError('Only characters allowed')
                        return
                      }
                      if (value.length > 255) {
                        setLastNameError('Maximum 255 characters allowed')
                        return
                      }
                      setSelectedLastName(value)
                      if (value.trim()) setLastNameError('')
                    }}
                    disabled={!hasAccess}
                  />
                  {lastNameError && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {lastNameError}
                    </p>
                  )}
                </div>
                <div className='space-y-2'>
                  <Label className=' text-sm'>
                    {t("bussiness_profile.label_representative_email")} <span className='text-red-500'>*</span>
                  </Label>
                  <Input
                    className={` w-full py-4.5 ${resEmailError ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                    placeholder={`${t("common.enter")} ${t("bussiness_profile.placeholder_representative_email")}`}
                    value={selectedResEmail}
                    onChange={(e) => {
                      setSelectedResEmail(e.target.value)
                      if (resEmailError) setResEmailError('')
                    }}
                    disabled={!hasAccess}
                  />
                  {resEmailError && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {resEmailError}
                    </p>
                  )}
                </div>
                <div className='space-y-2'>
                  <Label className=' text-sm'>{t("bussiness_profile.label_job_position")} </Label>
                  <Input
                    className=' w-full py-4.5 '
                    placeholder={`${t("common.enter")} ${t("bussiness_profile.placeholder_job_position")}`}
                    value={selectedJobPosition}
                    onChange={(e) => setSelectedJobPosition(e.target.value)}
                    disabled={!hasAccess}
                  />
                </div>
              </div>
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4'>
                <div className='translate-y-[-8px] space-y-2'>
                  <Label className=' text-sm text-nowrap'>
                    {t("bussiness_profile.label_phone_number")} <span className='text-red-500'>*</span>
                  </Label>
                  <div>
                    <WorkPhoneInput
                      disabled={!hasAccess}
                      selectedWorkPhone={selectedWorkPhone}
                      setSelectedWorkPhone={setSelectedWorkPhone}
                      workPhoneIso={workPhoneIso}
                      setWorkPhoneIso={setWorkPhoneIso}
                      workPhoneCountryCode={workPhoneCountryCode}
                      setWorkPhoneCountryCode={setWorkPhoneCountryCode}
                      workLastCountry={workLastCountry}
                      error={error}
                      setError={setError}
                      validatorError={validatorErrors.work_phone}
                      clearError={clearError}
                      handleChange={handleChange}
                      workPhonePlaceholder={t("bussiness_profile.placeholder_company_phone")}
                      workPhoneLabel={t("bussiness_profile.label_phone_number")}
                    />
                  </div>
                  {(error || validatorErrors.work_phone) && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {error || validatorErrors.work_phone}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          {/* Business Information */}
          <div className='w-full py-6 px-3 md:px-6 pt-0 pb-0'>
            <div>
              <Separator />
            </div>
            <div className='space-y-6 py-6'>
              <h3 className='text-md  text-[#111322] font-semibold'>
                {t("bussiness_profile.label_company_information")}
              </h3>

              {/* Row 1 */}
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4'>
                <div className='space-y-2 md:col-span-1'>
                  <Label className=' text-sm'> {t("bussiness_profile.label_company_type")}  </Label>
                  <Select
                    value={selectedBusinessType}
                    onValueChange={(value) => setSelectedBusinessType(value)}
                    disabled={!hasAccess}
                  >
                    <SelectTrigger
                      className={` w-full rounded-md border py-4.5 focus:outline-none [&>svg]:!text-black [&>svg]:opacity-100`}
                    >
                      <SelectValue placeholder={t("bussiness_profile.placeholder_company_type")} />
                    </SelectTrigger>
                    <SelectContent>
                      {businessTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id.toString()}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className='space-y-2'>
                  <Label className=' text-sm'>
                    {t("bussiness_profile.label_registration_id_type")}
                  </Label>
                  <Select
                    value={selectedBusinessReg}
                    onValueChange={(value) => setSelectedBusinessReg(value)}
                    disabled={!hasAccess}
                  >
                    <SelectTrigger
                      className={` w-full rounded-md border py-4.5 focus:outline-none [&>svg]:!text-black [&>svg]:opacity-100`}
                    >
                      <SelectValue placeholder={t("bussiness_profile.placeholder_registration_id_type")} />
                    </SelectTrigger>
                    <SelectContent>
                      {businessReg.map((reg) => (
                        <SelectItem key={reg.id} value={reg.id.toString()}>
                          {reg.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className='space-y-2'>
                  <Label className=' text-sm'>
                    {t("bussiness_profile.label_company_registration_number")}
                  </Label>
                  <Input
                    id='country'
                    placeholder={t("bussiness_profile.placeholder_company_registration_number")}
                    className=' py-4.5 '
                    value={businessRegistrationNo}
                    onChange={(e) => setBusinessRegistrationNo(e.target.value)}
                    disabled={!hasAccess}
                  />
                </div>
              </div>
              {/* Row 2 */}
              {/* <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4'>

              
            </div> */}
            </div>
            {/* Business Regions of Operations */}
            {/* <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <div>
              <label className=' text-sm font-medium text-gray-700'>
                Company Regions of Operations
              </label>
              <div className='mt-3 flex flex-wrap items-center gap-4'>
                {regions.map((region) => (
                  <label
                    key={region.id}
                    className=' flex cursor-pointer items-center gap-1'
                  >
                    <input
                      type='checkbox'
                      checked={selectedRegions.includes(region.id.toString())}
                      onChange={() => handleToggleRegion(region.id)}
                      className='h-4 w-4'
                    />
                    <span className=' text-sm text-gray-800'>
                      {region.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div> */}
          </div>
          {/* Update button with call */}
          <div className='px-3 md:px-6 flex justify-end'>
            {(permission.includes('settings.business_profile.add') ||
              permission.includes('settings.business_profile.edit')) && (
                <Button
                  className=' rounded bg-[var(--crm-btn-color)] px-6 py-3 text-sm text-white'
                  onClick={handleUpdateProfile}
                >
                  {loading ? (
                    <>
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                      {t("bussiness_profile.label_loading")}
                    </>
                  ) : (

                    t("bussiness_profile.button_update")
                  )}
                </Button>
              )}
          </div>
          {/* {latestBusiness && (
          <>
            <AppSidebar business={latestBusiness} />
          </>
        )} */}
        </>
      )}
    </PhoneCountrySyncProvider>
  )
}