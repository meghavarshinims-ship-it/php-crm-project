import React, { useState, useRef, ChangeEvent, useEffect } from 'react'
import { AxiosError } from 'axios'
import axios from 'axios'
import {
  useForm,
  FieldError,
  useFormContext,
  Controller,
} from 'react-hook-form'
import { useNavigate } from '@tanstack/react-router'
import { useParams } from '@tanstack/react-router'
import { Contact } from '@/types/contact'
import { AlertCircle, Loader2, Upload } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { getEmployees, getSourcesById } from '@/api/Opportunity'
import { useTranslation } from "react-i18next"
import {
  getCountries,
  getStatesByCountry,
  getCitiesByState,
  getPriceRanges,
  createContact,
  getRelationships,
} from '@/api/contact'
import { usePermissionStore } from '@/stores/permissionStore'
import { toast } from '@/lib/toast-utils'
import { useAuth } from '@/context/AuthContext'
import { Avatar, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { Separator } from '@/components/ui/separator'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { InputField } from '../form/InputField'
import { SelectField } from '../form/SelectField'
import { DatePickerDOB } from '../components/datePickerContact'
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import { Label } from '@/components/ui/label'
import { SourceSearch } from '@/components/searchable-dropdowns/source-search'
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search'
import { getCustomFieldsMeta } from '@/features/custom-fields/api/custom-fields.api'
import { CustomField } from '@/features/custom-fields/types/custom-fields.types'
import { CheckboxField } from '../form/CheckboxField'
import { MultiSelectField } from '../form/Multiselect'
import { Checkbox } from '@/components/ui/checkbox'

interface PhoneInputFieldProps {
  name: string
  label: string
  placeholder?: string
  onCountryCodeChange?: (countryCode: string) => void
  required?: boolean
}

export const PhoneInputField: React.FC<PhoneInputFieldProps> = ({
  name,
  label,
  placeholder,
  onCountryCodeChange,
  required = false,
}) => {
  const { control } = useFormContext()
  const defaultCountry = 'in'
  const { t } = useTranslation()

  // Default country is set to 'in' by default
  useEffect(() => {
<<<<<<< HEAD
    // onCountryCodeChange can still be used if needed, but we remove the automatic detection
=======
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
  }, [onCountryCodeChange])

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
>>>>>>> fd8660e4ac172e1e978e7eaf3f349b3fdae94fb5
  }, [onCountryCodeChange])

  return (
    <div className='relative w-full gap-2'>
      <div className='flex items-center'>
        <label className='mb-2 text-sm font-semibold text-black'>{label}</label>
        {required && <span className='text-destructive'> *</span>}
      </div>
      <Controller
        control={control}
        name={name}
        rules={{
          required: required ? t('common.phone_no_required') : false,
          validate: (value) => {
            if (!value) return true
            const phoneRegex = /^[0-9]{7,15}$/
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
                inputClass='flex items-center border border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90'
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

// Checkbox Row Component
const CheckboxRow = ({ label, checked, onChange, isHeader = false, indeterminate = false }: any) => {
  if (isHeader) {
    return (
      <div className="py-2">
        <h3 className="text-md font-semibold text-gray-900">{label}</h3>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between py-3">
      <label className="text-md text-gray-900 font-semibold">{label}</label>
      <Checkbox
        checked={indeterminate ? "indeterminate" : checked}
        onCheckedChange={() => onChange()}
        className="border border-gray-300 bg-white data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:border-[var(--crm-btn-color)]"
      />
    </div>
  );
};

function AddContact(): React.ReactElement {
  const { identifier } = useParams({ strict: false })
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profileImage, setProfileImage] = useState<string>('/images/formAvatar.png')
  const [hasCustomImage, setHasCustomImage] = useState<boolean>(false)
  const permission = usePermissionStore((state) => state.industryType)
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const [customFields, setCustomFields] = useState<CustomField[]>([])
  const [openDropdown, setOpenDropdown] = useState<any>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [dynamicOptions, setDynamicOptions] = useState<Record<string, any[]>>({})
  const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({})
  const [isLoadingFields, setIsLoadingFields] = useState(true)

  // Legacy state for backward compatibility with existing form
  const [cities, setCities] = useState([])
  const [countries, setCountries] = useState<{ label: string; value: string }[]>([])
  const [allStates, setAllStates] = useState<{ label: string; value: string }[]>([])
  const [selectedCountryId, setSelectedCountryId] = useState<number | null>(null)
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null)
  const [priceRanges, setPriceRanges] = useState<{ label: string; value: string }[]>([])
  const [relationshipOptions, setRelationshipOptions] = useState<{ value: string; label: string }[]>([])
  const [isCitiesLoading, setIsCitiesLoading] = useState(false)
  const [isStateLoading, setIsStateLoading] = useState(false)
  const country = null;
  const form = useForm<Contact>({
    defaultValues: {
      profilePicture: null,
      custom_fields: {} as Record<string, any>,
    },
    mode: 'onChange',
  })

  useEffect(() => {
    const fetchCustomFields = async () => {
      setIsLoadingFields(true)
      try {
        const response: any = await getCustomFieldsMeta({ type: 'contact', lang: i18n.language })
        if (response?.data) {
          setCustomFields(response.data)
        }
      } catch (err) {
        console.error('Failed to load custom fields:', err)
      } finally {
        setIsLoadingFields(false)
      }
    }
    fetchCustomFields()
  }, [i18n.language])

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await getEmployees(i18n.language)
        if (data && data.length > 0 && !form.getValues('custom_fields.owner_id')) {
          form.setValue(
            'custom_fields.owner_id',
            permission !== 'homeBuilder' ? String(user?.id) : data[0].id.toString(),
            { shouldValidate: true }
          )
        }
      } catch (error) {
        console.error('Failed to fetch employees', error)
      }
    }
    fetchEmployees()
  }, [i18n.language, permission, user?.id])

  // ==================== DND LOGIC ====================
  const [dnd_call, dnd_mail, dnd_sms, dnd_whatsapp, dndAllChannels] = form.watch([
    "custom_fields.dnd_call",
    "custom_fields.dnd_mail",
    "custom_fields.dnd_sms",
    "custom_fields.dnd_whatsapp",
    "custom_fields.dnd_all",
  ]) as number[];

  const values = [dnd_call, dnd_mail, dnd_sms, dnd_whatsapp];
  const allSelected = values.every((v) => v === 1);
  const someSelected = values.some((v) => v === 1) && !allSelected;

  useEffect(() => {
    if (allSelected && dndAllChannels === 0) {
      form.setValue("custom_fields.dnd_all", 1);
    }
    if (!allSelected && dndAllChannels === 1) {
      form.setValue("custom_fields.dnd_all", 0);
    }
  }, [allSelected, dndAllChannels]);

  const toggleAll = () => {
    const next = allSelected ? 1 : 0;
    form.setValue("custom_fields.dnd_call", next);
    form.setValue("custom_fields.dnd_mail", next);
    form.setValue("custom_fields.dnd_sms", next);
    form.setValue("custom_fields.dnd_whatsapp", next);
    form.setValue("custom_fields.dnd_all", next);
  };

  const fetchOptionsFromAPI = async (fieldKey: string, apiUrl: string) => {
    if (dynamicOptions[fieldKey]) return

    setLoadingOptions(prev => ({ ...prev, [fieldKey]: true }))
    try {
      const response = await axios.get(`${apiUrl}?lang=${i18n.language}`)

      let options = []
      if (response.data?.data) {
        options = response.data.data
      } else if (Array.isArray(response.data)) {
        options = response.data
      } else {
        options = []
      }

      setDynamicOptions(prev => ({ ...prev, [fieldKey]: options }))
    } catch (error) {
      console.error(`Failed to load options from ${apiUrl}:`, error)
      setDynamicOptions(prev => ({ ...prev, [fieldKey]: [] }))
    } finally {
      setLoadingOptions(prev => ({ ...prev, [fieldKey]: false }))
    }
  }

  useEffect(() => {
    if (!selectedCountryId) {
      setAllStates([])
      return
    }
    const fetchStates = async () => {
      try {
        setIsStateLoading(true)
        const res = await getStatesByCountry(selectedCountryId, i18n.language)
        setAllStates(res.map((s: any) => ({ label: s.name, value: String(s.id) })))
      } catch (err) {
        console.error('Failed to load states:', err)
      } finally {
        setIsStateLoading(false)
      }
    }
    fetchStates()
  }, [selectedCountryId, i18n.language])

  useEffect(() => {
    if (!selectedStateId) return
    const fetchCities = async () => {
      try {
        setIsCitiesLoading(true)
        const res = await getCitiesByState(selectedStateId, i18n.language)
        setCities(res.map((c: any) => ({ label: c.name, value: String(c.id) })))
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
    const fetchStaticOptions = async () => {
      try {
        const [countriesRes, priceRangeRes, relationshipsRes] = await Promise.all([
          getCountries(i18n.language),
          getPriceRanges(),
          getRelationships(i18n.language),
        ])
        setCountries(countriesRes.map((c: any) => ({ label: c.name, value: String(c.id) })))
        setPriceRanges(priceRangeRes.map((p: any) => ({ label: p.range || '', value: String(p.id) })))
        const options: any = Object.entries(relationshipsRes).map(([key, value]) => ({
          label: value,
          value: key,
        }))
        setRelationshipOptions(options)
      } catch (err) {
        console.error('Failed to load form options:', err)
      }
    }
    fetchStaticOptions()
  }, [i18n.language])

  // Removed unnecessary location call
  useEffect(() => {
    // Default country/location handling if any
  }, [])

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error(t("common.validation_logo_size"))
        return
      }
      form.setValue('profilePicture', file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setProfileImage(reader.result as string)
        setHasCustomImage(true)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeProfilePicture = (): void => {
    setProfileImage('/images/formAvatar.png')
    setHasCustomImage(false)
    form.setValue('profilePicture', null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const onSubmit = async (data: Contact): Promise<void> => {
    setIsSubmitting(true)
    try {
      const formData = new FormData()
      if (data.profilePicture) {
        formData.append('profile_picture', data.profilePicture)
      }
      const customFieldsPayload: Record<string, any> = {}

      Object.entries(data.custom_fields || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          const fieldMeta = customFields.find((f) => f.key === key)
          if (fieldMeta?.deletable) {
            customFieldsPayload[key] = value
          } else {
            if (Array.isArray(value)) {
              value.forEach((v) => formData.append(`${key}[]`, v))
            } else {
              if (key === "gender") {
                formData.append(key, value.toUpperCase().trim())
              } else {
                formData.append(key, value.toString())
              }
            }
          }
        }
      })

      if (Object.keys(customFieldsPayload).length > 0) {
        formData.append('custom_fields', JSON.stringify(customFieldsPayload))
      }
      formData.append('is_email_verified', '1')
      formData.append('is_business_email_verified', '1')

      await createContact(formData)
      toast.success(t('common.contact_created_success'), { duration: 3000 })
      setIsSubmitting(false)
      form.reset()
      navigate({ to: `/${identifier}/contacts/` })
    } catch (error) {
      const err = error as AxiosError<any>
      const responseMessage = err.response?.data?.message || t('common.something_went_wrong_submit')
      toast.error(`${responseMessage}`, { duration: 3000 })
      setIsSubmitting(false)
    }
  }

  const handleInputTrim = (value: string): string => {
    return value.replace(/^\s+/, '').replace(/\s{2,}/g, ' ')
  }

  useEffect(() => {
    if (form.formState.errors && Object.keys(form.formState.errors).length > 0) {
      form.trigger()
    }
  }, [i18n.language, form])

  const CustomFormMessage = ({ error, isFileUpload = false }: { error: FieldError | undefined, isFileUpload?: boolean }) => {
    if (!error) return null
    return (
      <div className={`text-destructive flex items-center gap-1 text-[12px] ${isFileUpload ? 'mt-1' : 'absolute bottom-[-20px]'}`}>
        <AlertCircle className='h-4 w-4' />
        <span>{error.message}</span>
      </div>
    )
  }

  const getFieldOptions = (field: CustomField) => {
    const apiUrl = field.fields?.api_url
    const staticOptions = field.fields?.options || []

    if (apiUrl) {
      if (!dynamicOptions[field.key] && !loadingOptions[field.key]) {
        fetchOptionsFromAPI(field.key, apiUrl)
      }

      const options = dynamicOptions[field.key] || []
      return options.map((opt: any) => ({
        label: opt.name || opt.label || opt.title || opt.value || opt,
        value: opt.id?.toString() || opt.value || opt.name || opt
      }))
    }

    return staticOptions.map((opt: any) => ({
      label: typeof opt === 'string' ? opt : (opt.name || opt.label || opt.value),
      value: typeof opt === 'string' ? opt : (opt.id?.toString() || opt.value || opt.name)
    }))
  }

  const renderDynamicField = (field: CustomField) => {
    const fieldName = `custom_fields.${field.key}`
    let fieldLabel = field.fields?.label || field.key
    const fieldPlaceholder = field.fields?.placeholder || ""
    const isRequired = field.fields?.required || false
    const inputType = field.fields?.input_type
    const selectionType = field.fields?.selection_type
    const isLoading = loadingOptions[field.key]
    if (isRequired) {
      fieldLabel = `${fieldLabel} *`
    }

    // Special handling for specific field keys to use legacy components
    if (field.key === 'owner_id') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          rules={{ required: isRequired ? t("contact.add_contact_form.owner_required") : false }}
          render={({ field: controllerField, fieldState }) => (
            <div className="space-y-2">
              <TeamMemberSearch
                label={<Label className='font-semibold'>{fieldLabel}</Label>}
                value={controllerField.value}
                onValueChange={(val) => controllerField.onChange(val)}
                placeholder={fieldPlaceholder}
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
      )
    }

    if (field.key === 'followers') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          render={({ field: controllerField }) => (
            <TeamMemberMultiSelect
              label={<Label className='font-semibold'>{fieldLabel}</Label>}
              value={controllerField.value ?? []}
              onValueChange={(val) => {
                const ownerId = form.getValues("custom_fields.owner_id")
                const filtered = val.filter((v: string) => v !== ownerId)
                const uniqueValues = Array.from(new Set(filtered))
                controllerField.onChange(uniqueValues)
              }}
              className="bg-white"
              placeholder={fieldPlaceholder}
            />
          )}
        />
      )
    }

    if (field.key === 'tags' || field.key === 'tag') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          render={({ field: controllerField }) => (
            <TagMultiSelect
              label={<Label>{fieldLabel}</Label>}
              value={controllerField.value ?? []}
              onValueChange={(val) => {
                const uniqueValues = Array.from(new Set(val))
                controllerField.onChange(uniqueValues)
              }}
              className="bg-white"
              placeholder={fieldPlaceholder}
            />
          )}
        />
      )
    }

    if (field.key === 'source_id' || field.key === 'source') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          render={({ field: controllerField }) => (
            <SourceSearch
              value={controllerField.value || ""}
              label={<Label className='font-semibold'>{fieldLabel}</Label>}
              onValueChange={async (value) => {
                controllerField.onChange(value)
                form.setValue(fieldName as any, value)
                try {
                  const source = await getSourcesById(Number(value), i18n.language)
                  form.setValue("custom_fields.source" as any, source?.name || "")
                } catch (error) {
                  console.error("Failed to fetch source:", error)
                }
              }}
            />
          )}
        />
      )
    }

    // Handle country with special state management
    if (field.key === 'country' || field.key === 'country_id') {
      return (
        <SelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={country ? <span className="text-black">{country}</span> : fieldPlaceholder}
          options={countries}
          form={form}
          onValueChange={(val) => {
            setSelectedCountryId(Number(val))
            form.setValue(fieldName as any, val)
            form.setValue('custom_fields.state' as any, '')
            form.setValue('custom_fields.city' as any, '')
          }}
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
        />
      )
    }

    // Handle state with dependency on country
    if (field.key === 'state' || field.key === 'state_id') {
      return (
        <SelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          options={allStates}
          form={form}
          onValueChange={(val) => {
            setSelectedStateId(Number(val))
            form.setValue(fieldName as any, val)
            form.setValue('custom_fields.city' as any, '')
          }}
          loading={isStateLoading}
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
        />
      )
    }

    // Handle city with dependency on state
    if (field.key === 'city' || field.key === 'city_id') {
      return (
        <SelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          options={cities}
          form={form}
          loading={isCitiesLoading}
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
        />
      )
    }

    // Handle price range with homeBuilder permission
    if (field.key === 'price_range' || field.key === 'price_range_id') {
      if (permission !== 'homeBuilder') return null
      return (
        <SelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          options={priceRanges}
          form={form}
          className="h-[15px] gap-0"
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
        />
      )
    }

    // Handle relationship with static options
    if (field.key === 'secondaryRelationship' || field.key === 'relationship') {
      return (
        <SelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          options={relationshipOptions}
          form={form}
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
        />
      )
    }

    // Standard field rendering
    if (inputType === 'text') {
      return (
        <InputField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          type="text"
          form={form}
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
          handleInputTrim={handleInputTrim}
        />
      )
    }

    if (inputType === 'number') {
      return (
        <InputField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          type="number"
          form={form}
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
          handleInputTrim={handleInputTrim}
        />
      )
    }

    if (inputType === 'email') {
      return (
        <InputField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          type="email"
          form={form}
          rules={isRequired ? {
            required: { value: true, message: `${fieldLabel} is required` },
          } : {}}
          handleInputTrim={handleInputTrim}
        />
      )
    }

    if (inputType === 'phone') {
      return (
        <PhoneInputField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          // required={isRequired}
          onCountryCodeChange={(code) => form.setValue(`${fieldName}_country_code` as any, code)}
        />
      )
    }

    if (inputType === 'textarea') {
      return (
        <InputField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          as="textarea"
          form={form}
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
          handleInputTrim={handleInputTrim}
        />
      )
    }

    if (inputType === 'date') {
      return (
        <DatePickerDOB
          key={field.id}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          value={form.watch(fieldName as any) || ''}
          onChange={(val) => form.setValue(fieldName as any, val)}
        />
      )
    }

    if (inputType === 'select') {
      const options = getFieldOptions(field)

      if (selectionType === 'single') {
        return (
          <SelectField
            key={field.id}
            name={fieldName as any}
            label={fieldLabel}
            placeholder={isLoading ? 'Loading options...' : fieldPlaceholder}
            options={options}
            form={form}
            rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
          />
        )
      }

      if (selectionType === 'multiple') {
        return (
          <MultiSelectField
            key={field.id}
            name={fieldName as any}
            label={fieldLabel}
            placeholder={isLoading ? 'Loading options...' : fieldPlaceholder}
            options={options}
            form={form}
            openDropdown={openDropdown}
            setOpenDropdown={setOpenDropdown}
          />
        )
      }
    }

    if (inputType === 'checkbox') {
      return (
        <div key={field.id} className="flex items-center pt-8">
          <CheckboxField
            name={fieldName as any}
            label={fieldLabel}
            form={form}
            required={isRequired}
          />
        </div>
      )
    }

    return null
  }

  const ContactFormSkeleton = () => (
    <div className="space-y-8">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="p-6">
          <div className="space-y-4">
            <div>
              <Skeleton className="h-7 w-48 mb-2" />
              <Separator className="mb-4" />
            </div>
            <div className='grid grid-cols-1 gap-4 lg:gap-6 md:grid-cols-3 lg:grid-cols-3 items-start'>
              {[1, 2, 3, 4, 5, 6].map((j) => (
                <div key={j} className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>
          </div>
        </Card>
      ))}
    </div>
  )

  return (
    <>
      {isSubmitting && (
        <div className='bg-opacity-60 fixed inset-0 z-50 flex flex-col items-center justify-center bg-white'>
          <div className='h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
          <p className='mt-2 text-sm text-gray-600'>{t("contact.add_contact_form.submitting")}</p>
        </div>
      )}
      <section className='mt-8 mb-20'>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4' autoComplete='off'>
            <div className="space-y-8">
              {isLoadingFields ? (
                <ContactFormSkeleton />
              ) : (
                Object.entries(
                  customFields.reduce((acc: Record<string, { folder: any, fields: CustomField[] }>, field: CustomField) => {
                    const folderId = field.custom_folder_id || 'no-folder'
                    if (!acc[folderId]) acc[folderId] = {
                      folder: field.custom_folder || field.folder,
                      fields: []
                    }
                    acc[folderId].fields.push(field)
                    return acc
                  }, {} as Record<string, { folder: any, fields: CustomField[] }>)
                ).map(([folderId, { folder, fields }]) => {
                  const industryType = permission === 'homeBuilder' ? 'homeBuilder' : 'default'
                  const folderIndustryTypes = folder?.fields?.industry_type || []

                  if (folderIndustryTypes.length > 0 && !folderIndustryTypes.includes(permission)) {
                    return null
                  }

                  const filteredFields = fields.filter(field => {
                    const fieldIndustryTypes = field.fields?.industry_type || []
                    if (fieldIndustryTypes.length === 0) return true
                    return fieldIndustryTypes.includes(permission)
                  })

                  if (filteredFields.length === 0) return null

                  const folderLabel = folder?.fields?.labels?.[industryType] || folder?.fields?.label || folder?.key || t("custom_fields.title");
                  const isDNDSection = folderId.includes('dnd') || folderLabel.toLowerCase().includes('dnd');

                  return (
                    <Card key={folderId} className="p-6">
                      <div className="space-y-4">
                        {folder && (
                          <div>
                            <h2 className="text-lg font-semibold mb-2">
                              {folderLabel}
                            </h2>
                            <Separator className="mb-4" />
                          </div>
                        )}

                        {isDNDSection ? (
                          <div className="space-y-2">
                            {/* DND All Checkbox */}
                            <CheckboxRow
                              label={t("contact.details.dnd_all")}
                              checked={allSelected}
                              indeterminate={someSelected}
                              onChange={toggleAll}
                            />

                            <hr className="my-4" />

                            {/* Individual DND Checkboxes */}
                            <Controller
                              control={form.control}
                              name="custom_fields.dnd_call"
                              render={({ field }) => (
                                <CheckboxRow
                                  label={t("contact.details.call_voice")}
                                  checked={field.value}
                                  onChange={() => field.onChange(field.value ? 1 : 0)}
                                />
                              )}
                            />

                            <Controller
                              control={form.control}
                              name="custom_fields.dnd_mail"
                              render={({ field }) => (
                                <CheckboxRow
                                  label={t("contact.details.email")}
                                  checked={field.value}
                                  onChange={() => field.onChange(field.value ? 1 : 0)}
                                />
                              )}
                            />

                            <Controller
                              control={form.control}
                              name="custom_fields.dnd_sms"
                              render={({ field }) => (
                                <CheckboxRow
                                  label={t("contact.details.text_msg")}
                                  checked={field.value}
                                  onChange={() => field.onChange(field.value ? 1 : 0)}
                                />
                              )}
                            />

                            <Controller
                              control={form.control}
                              name="custom_fields.dnd_whatsapp"
                              render={({ field }) => (
                                <CheckboxRow
                                  label={t("contact.details.whatsapp")}
                                  checked={field.value}
                                  onChange={() => field.onChange(field.value ? 1 : 0)}
                                />
                              )}
                            />
                          </div>
                        ) : (
                          <div className='grid grid-cols-1 gap-4 lg:gap-6 md:grid-cols-3 lg:grid-cols-3 items-start'>
                            {folderId === 'no-folder' && (
                              <div className='flex flex-col items-center gap-4 text-center sm:flex-col sm:text-center md:col-span-1 md:flex-row md:text-left lg:col-span-1 lg:h-16 lg:text-left'>
                                <Avatar className='h-16 w-16'>
                                  <AvatarImage src={profileImage} alt='Profile left' />
                                </Avatar>
                                <div className='relative'>
                                  <p className='mb-2 text-xs font-semibold'>{t("contact.add_contact_form.profile_picture")}</p>
                                  <div className='flex items-center justify-center gap-2 sm:justify-center md:justify-start lg:justify-start'>
                                    {!hasCustomImage && (
                                      <Button type='button' variant='outline' size='sm' onClick={() => fileInputRef.current?.click()}>
                                        <Upload className='mr-1 h-4 w-4' />
                                        {t("contact.add_contact_form.upload")}
                                      </Button>
                                    )}
                                    {hasCustomImage && (
                                      <Button type='button' variant='outline' size='sm' onClick={removeProfilePicture}>
                                        {t("contact.add_contact_form.remove")}
                                      </Button>
                                    )}
                                  </div>
                                  <input ref={fileInputRef} type='file' accept='image/jpeg,image/png' onChange={handleFileUpload} className='hidden' />
                                  {form.formState.errors.profilePicture && (
                                    <CustomFormMessage error={form.formState.errors.profilePicture as any} isFileUpload={true} />
                                  )}
                                </div>
                              </div>
                            )}

                            {filteredFields
                              .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
                              .map((field) => renderDynamicField(field))}
                          </div>
                        )}
                      </div>
                    </Card>
                  )
                })
              )}
            </div>
            <div className='flex justify-end gap-2 pt-6'>
              <Button type='button' variant='outline' onClick={() => navigate({ to: `/${identifier}/contacts/` })}>
                {t("contact.add_contact_form.cancel_button")}
              </Button>
              <Button type='submit' disabled={isSubmitting} className='bg-[var(--crm-btn-color)]'>
                {isSubmitting ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : t("contact.add_contact_form.submit_button")}
              </Button>
            </div>
          </form>
        </Form>
      </section>
    </>
  )
}

export default AddContact