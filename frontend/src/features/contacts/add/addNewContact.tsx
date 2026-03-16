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
import { getUserLocation } from '@/api/Employee'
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
import { DatePickerDOBForm } from '@/components/DatePickerDOBForm'
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import { Label } from '@/components/ui/label'
import { SourceSearch } from '@/components/searchable-dropdowns/source-search'
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search'
import { getCustomFieldsMeta } from '@/features/custom-fields/api/custom-fields.api'
import { CustomField } from '@/features/custom-fields/types/custom-fields.types'
import { CheckboxField } from '../form/CheckboxField'
import { MultiSelectField } from '../form/Multiselect'
import { Checkbox } from '@/components/ui/checkbox'
import { SearchableSelectField } from '@/components/searchable-dropdowns/SearchableSelectField'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useEmployeeFormValidator } from '../../employees/add/validators'
import { countryPhoneRules } from '@/features/employees/add/phoneRules'

interface PhoneInputFieldProps {
  name: string
  label: string
  placeholder?: string
  onCountryCodeChange?: (countryCode: string) => void
  onIsoChange?: (iso: string) => void
  required?: boolean
  defaultCountry?: string
  onChangeOverride?: (value: string, data: any) => void
  onBlurOverride?: (value: string, data: any) => void
  validatorError?: string
  lastCountry?: string | null
  setLastCountry?: (country: string | null) => void
  clearError?: (field: string) => void
  validatorKey?: string | null
}

export const PhoneInputField: React.FC<PhoneInputFieldProps> = ({
  name,
  label,
  placeholder,
  onCountryCodeChange,
  onIsoChange,
  required = false,
  defaultCountry = 'in',
  onChangeOverride,
  onBlurOverride,
  validatorError,
  lastCountry,
  setLastCountry,
  clearError,
  validatorKey
}) => {
  const { control, getValues, formState: { isSubmitted } } = useFormContext()
  const { t } = useTranslation()

  // Default country is set to 'in' by default
  useEffect(() => {
    // onCountryCodeChange can still be used if needed, but we remove the automatic detection
  }, [onCountryCodeChange])

  return (
    <div className='relative w-full gap-2'>
      <div className='flex items-center gap-0.5 mb-2'>
        <label className='text-sm font-medium text-black'>
          {label.replace(/\*/g, "").trim()}
          {required && <span className='text-destructive whitespace-nowrap ml-0.5'>*</span>}
        </label>
      </div>
      <Controller
        control={control}
        name={name}
        rules={{
          validate: (value) => {
            // Handle conditional requirement (required_without)
            if (typeof required === 'object' && (required as any).required_without) {
              const otherFieldKey = (required as any).required_without;
              const otherValue = getValues(`custom_fields.${otherFieldKey}` as any);
              if (!value && !otherValue) {
                return t('common.phone_no_required');
              }
            } else if (required === true && !value) {
              return t('common.phone_no_required');
            }

            if (!value) return true;
            const phoneRegex = /^[0-9]{0,15}$/;
            return (
              phoneRegex.test(value.replace(/\D/g, '')) ||
              t('common.invalid_phone_number')
            );
          },
        }}
        render={({ field, fieldState }) => {
          const showError = (fieldState.error || validatorError) && (fieldState.isTouched || isSubmitted);
          return (
            <>
              <div>
                <PhoneInput
                  country={defaultCountry}
                  value={field.value || ''}
                  onChange={(phone: string, data: any) => {
                    const newCountry = data?.countryCode;

                    const isCountryChanged =
                      newCountry && lastCountry && newCountry !== lastCountry;

                    if (isCountryChanged && validatorError && validatorKey) {
                      clearError?.(validatorKey)
                    }

                    // Enforce length format using countryPhoneRules
                    let newPhone = phone;
                    if (data?.countryCode) {
                      const rules = countryPhoneRules[data.countryCode.toUpperCase()];
                      if (rules) {
                        const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules;
                        const dialCodeLen = data.dialCode ? data.dialCode.length : 0;
                        if (phone.length > dialCodeLen + maxDigits) {
                          newPhone = phone.substring(0, dialCodeLen + maxDigits);
                        }
                      }
                    }

                    if (newPhone !== phone) {
                      field.onChange(phone)
                      setTimeout(() => field.onChange(newPhone), 0)
                    } else {
                      field.onChange(newPhone)
                    }

                    if (data?.dialCode) {
                      onCountryCodeChange?.(data.dialCode)
                    }
                    if (data?.countryCode) {
                      onIsoChange?.(data.countryCode)
                    }
                    if (onChangeOverride) {
                      if (newPhone !== phone) {
                        onChangeOverride(phone, data)
                        setTimeout(() => onChangeOverride && onChangeOverride(newPhone, data), 0)
                      } else {
                        onChangeOverride(newPhone, data)
                      }
                    }
                    if (newCountry) {
                      setLastCountry?.(newCountry);
                    }
                  }}
                  inputClass={`flex items-center border border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${showError ? 'ring-1 ring-destructive border-red-500 focus-visible:ring-red-500/30 focus-within:ring-4' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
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
                  onBlur={(_event: any, data: any) => {
                    field.onBlur()
                    if (onBlurOverride) {
                      onBlurOverride(field.value || '', data)
                    }
                  }}
                  enableSearch
                />
              </div>
              {showError && (
                <div className='text-destructive absolute bottom-[-20px] flex items-center gap-1 text-[12px]'>
                  <AlertCircle className='h-4 w-4' />
                  <span>{fieldState.error?.message || validatorError}</span>
                </div>
              )}
            </>
          )
        }}
      />
    </div>
  )
}

// Checkbox Row Component
interface CheckboxRowProps {
  label: string
  checked: boolean
  onChange: () => void
  isHeader?: boolean
  indeterminate?: boolean
}

const CheckboxRow = ({ label, checked, onChange, isHeader = false, indeterminate = false }: CheckboxRowProps) => {
  if (isHeader) {
    return (
      <div className="py-2">
        <h3 className="text-md font-semibold text-gray-900">{label}</h3>
      </div>
    );
  }

  return (
    <label className="flex items-center justify-start py-3 gap-4 cursor-pointer">
      <Checkbox
        checked={indeterminate ? "indeterminate" : checked}
        onCheckedChange={() => onChange()}
        className="border border-gray-300 bg-white data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:border-[var(--crm-btn-color)]"
      />
      <span className="text-md text-gray-900 font-semibold">{label}</span>
    </label>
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
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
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
  // Validator hook for phone numbers
  const [formDataVal, setFormDataVal] = useState<any>({
    mobile_no: '',
    work_phone_no: '',
  })
  const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>('91')
  const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>('91')
  const [phoneIsoMobile, setPhoneIsoMobile] = useState("in");
  const [phoneIsoWork, setPhoneIsoWork] = useState("in");
  const [lastCountry, setLastCountry] = useState<string | null>(null);
  const [defaultCountry, setDefaultCountry] = useState<string>('in')

  const { errors: validatorErrors, validateForm, handleChange, clearError } =
    useEmployeeFormValidator(formDataVal, setFormDataVal, null, phoneCountryCodeMobile, phoneCountryCodeWork, phoneIsoMobile, phoneIsoWork)

  const fieldLabelsRef = useRef<Record<string, string>>({})


  const form = useForm<Contact>({
    defaultValues: {
      profilePicture: null,
      custom_fields: {} as Record<string, any>,
    },
    mode: 'onChange',
  })

  // Detect user's country from IP first
  // const [defaultCountry] = useState<string>(localStorage.getItem('country_code')?.toLowerCase() || 'in') // This line was removed as setDefaultCountry is used below

  // Effect removed: Default country is now initialized synchronously from localStorage

  useEffect(() => {
    const fetchCustomFields = async () => {
      setIsLoadingFields(true)
      try {
        const response: any = await getCustomFieldsMeta({ type: 'contact', lang: i18n.language, limit: 'all' })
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
            String(user?.id) || String(data[data.length - 1].id),
            { shouldValidate: true }
          )
        }
      } catch (error) {
        console.error('Failed to fetch employees', error)
      }
    }
    fetchEmployees()
  }, [i18n.language, user?.id])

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
    const next = allSelected ? 0 : 1;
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

  // Detect user's country using getUserLocation (similar to AddEmployee.tsx)
  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const res = await getUserLocation();
        if (res?.country?.iso_code) {
          const iso = String(res.country.iso_code).toLowerCase();
          setDefaultCountry(iso);
          setPhoneIsoMobile(iso);
          setPhoneIsoWork(iso);
          setLastCountry(iso);
        }

        if (res?.country?.phone_code) {
          setPhoneCountryCodeMobile(String(res.country.phone_code));
          setPhoneCountryCodeWork(String(res.country.phone_code));
        }
      } catch (error) {
        console.warn('Failed to detect user location', error);
      }
    };
    detectUserCountry();
  }, []);

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
      if (!validTypes.includes(file.type)) {
        form.setError('profilePicture', {
          type: 'manual',
          message: t('common.invalid_image')
        });
        return;
      }

      // Validate file size (2MB)
      if (file.size > 2 * 1024 * 1024) {
        form.setError('profilePicture', {
          type: 'manual',
          message: t('common.invalid_image_size')
        });
        return;
      }

      // If valid, clear errors and set value
      form.clearErrors('profilePicture');
      form.setValue('profilePicture', file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result as string);
        setHasCustomImage(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeProfilePicture = (): void => {
    setProfileImage('/images/formAvatar.png')
    setHasCustomImage(false)
    form.setValue('profilePicture', null)
    form.clearErrors('profilePicture')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const onSubmit = async (data: Contact): Promise<void> => {
    if (!validateForm(fieldLabelsRef.current)) {
      toast.error(t('common.please_fix_form_errors'), { duration: 3000 })
      return
    }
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

  // Trigger re-validation for phone/email when either changes
  useEffect(() => {
    const subscription = form.watch((_value, { name }) => {
      if (name === 'custom_fields.phone_no' || name === 'custom_fields.email') {
        form.trigger(['custom_fields.phone_no', 'custom_fields.email']);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const CustomFormMessage = ({ error, isFileUpload = false, validatorError }: { error?: FieldError | undefined, isFileUpload?: boolean, validatorError?: string }) => {
    if (!error && !validatorError) return null
    return (
      <div className={`text-destructive flex items-center gap-1 text-[12px] ${isFileUpload ? 'mt-1' : 'absolute bottom-[-20px]'}`}>
        <AlertCircle className='h-4 w-4' />
        <span>{error?.message || validatorError}</span>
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
      // fieldLabel = `${fieldLabel} *`
    }

    // Special handling for specific field keys to use legacy components
    if (field.key === 'owner_id') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          rules={{ required: t("contact.owner_requried") }}
          render={({ field: controllerField, fieldState }) => (
            <div className="space-y-2">
              <TeamMemberSearch
                label={<Label className='font-medium'>{fieldLabel} <span className="text-destructive">*</span></Label>}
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
              label={<Label className='font-medium'>{fieldLabel}</Label>}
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
              label={<Label className='font-medium'>{fieldLabel}</Label>}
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
              label={<Label className='font-medium'>{fieldLabel}</Label>}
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
        <SearchableSelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={country ? <span className="text-black">{country}</span> : fieldPlaceholder}
          options={countries}
          form={form}
          onValueChange={(val: any) => {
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
        <SearchableSelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          options={allStates}
          form={form}
          onValueChange={(val: any) => {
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
        <SearchableSelectField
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
        <SearchableSelectField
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
        <SearchableSelectField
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

    // Handle Zip Code with minLength validation
    if (field.key === 'zip_code' || field.key === 'zip') {
      const zipRules: any = {};
      if (typeof isRequired === 'object' && (isRequired as any).required_without) {
        zipRules.validate = {
          requiredWithout: (value: string) => {
            const otherFieldKey = (isRequired as any).required_without;
            const otherValue = form.getValues(`custom_fields.${otherFieldKey}` as any);
            if (!value && !otherValue) {
              return `${fieldLabel} is required`;
            }
            return true;
          }
        };
      } else if (isRequired === true) {
        zipRules.required = { value: true, message: `${fieldLabel} is required` };
      }

      zipRules.minLength = {
        value: 5,
        message: t('common.validation_5_digts')
      };

      return (
        <InputField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          showAsterisk={!!(isRequired === true || (typeof isRequired === 'object' && (isRequired as any).required_without))}
          placeholder={fieldPlaceholder}
          type="text"
          form={form}
          rules={zipRules}
          handleInputTrim={handleInputTrim}
          onKeyDown={(e) => {
            const isValidKey = /^[A-Za-z0-9 -]$/.test(e.key);
            const isSpecialKey = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter', 'Home', 'End'].includes(e.key);
            if (!isValidKey && !isSpecialKey) {
              e.preventDefault();
            }
          }}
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
          showAsterisk={isRequired as any}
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
      const emailRules: any = {};
      if (typeof isRequired === 'object' && (isRequired as any).required_without) {
        emailRules.validate = {
          requiredWithout: (value: string) => {
            const otherFieldKey = (isRequired as any).required_without;
            const otherValue = form.getValues(`custom_fields.${otherFieldKey}` as any);
            if (!value && !otherValue) {
              return t('contact.email_required') || t('common.something_went_wrong_submit');
            }
            return true;
          }
        };
      } else if (isRequired === true) {
        emailRules.required = { value: true, message: t('contact.email_required') };
      }

      return (
        <InputField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          showAsterisk={!!(isRequired === true || (typeof isRequired === 'object' && (isRequired as any).required_without))}
          placeholder={fieldPlaceholder}
          type="email"
          form={form}
          rules={emailRules}
          handleInputTrim={handleInputTrim}
        />
      )
    }

    if (inputType === 'phone') {
      const isMobile = field.key === 'phone_no' || field.key === 'mobile_no';
      const isWork = field.key === 'home_phone_no' || field.key === 'work_phone_no' || field.key === 'work_phone';
      const validatorKey = isMobile ? 'mobile_no' : (isWork ? 'work_phone_no' : null);

      if (validatorKey) {
        fieldLabelsRef.current[validatorKey] = fieldLabel;
      }

      return (
        <PhoneInputField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          required={isRequired as any}
          defaultCountry={defaultCountry}
          onCountryCodeChange={(code) => {
            form.setValue(`${fieldName}_country_code` as any, code)
            if (isMobile) setPhoneCountryCodeMobile(code)
            if (isWork) setPhoneCountryCodeWork(code)
          }}
          onIsoChange={(iso) => {
            if (isMobile) setPhoneIsoMobile(iso)
            if (isWork) setPhoneIsoWork(iso)
          }}
          onBlurOverride={(value) => {
            if (validatorKey) {
              handleChange(validatorKey, value, fieldLabel)
            }
          }}
          validatorError={validatorKey ? validatorErrors[validatorKey] : undefined}
          lastCountry={lastCountry}
          setLastCountry={setLastCountry}
          clearError={clearError}
          validatorKey={validatorKey}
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

    if (inputType === 'date' || inputType === 'date_picker') {
      return (
        <DatePickerDOBForm
          key={field.id}
          control={form.control}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          usecase="page"
        />
      )
    }

    if (inputType === 'select') {
      const options = getFieldOptions(field)

      if (selectionType === 'single') {
        return (
          <SearchableSelectField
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

    if (inputType === 'checkbox' && !(field.key.startsWith('dnd'))) {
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

    if (inputType === 'radio') {
      const options = getFieldOptions(field)
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
          render={({ field: controllerField }) => (
            <div className="space-y-2">
              <Label className='font-medium mb-2'>{fieldLabel}</Label>
              <RadioGroup
                onValueChange={controllerField.onChange}
                value={controllerField.value}
                className="flex flex-col space-y-1"
              >
                {options.map((option) => (
                  <div key={option.value} className="flex items-center space-x-2">
                    <RadioGroupItem value={option.value} id={`radio-${field.id}-${option.value}`} />
                    <Label htmlFor={`radio-${field.id}-${option.value}`}>
                      {option.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
          )}
        />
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
            {i === 1 && (
              <div className="flex items-center gap-4 py-2 mb-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <Skeleton className="h-10 w-32" />
              </div>
            )}
            <div className='grid grid-cols-1 gap-4 lg:gap-6 md:grid-cols-2 lg:grid-cols-3 items-start'>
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
      <section className='mt-0 mb-8'>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4' autoComplete='off'>
            <div className="space-y-6">
              {isLoadingFields ? (
                <ContactFormSkeleton />
              ) : (
                Object.entries(
                  customFields.reduce((acc: Record<string, { folder: any, fields: CustomField[] }>, field: CustomField) => {
                    const folderId = (field.custom_folder_id || 'no-folder').toString()
                    if (!acc[folderId]) acc[folderId] = {
                      folder: field.custom_folder || field.folder,
                      fields: []
                    }
                    acc[folderId].fields.push(field)
                    return acc
                  }, {} as Record<string, { folder: any, fields: CustomField[] }>)
                )
                  .filter(([_, { folder, fields }]) => {
                    const folderIndustryTypes = folder?.fields?.industry_type || []
                    if (folderIndustryTypes.length > 0 && !folderIndustryTypes.includes(permission)) {
                      return false
                    }
                    const filteredFields = fields.filter(field => {
                      const fieldIndustryTypes = field.fields?.industry_type || []
                      if (fieldIndustryTypes.length === 0) return true
                      return fieldIndustryTypes.includes(permission)
                    })
                    return filteredFields.length > 0
                  })
                  .map(([folderId, { folder, fields }], index) => {
                    const industryTypeKey = (permission === 'homeBuilder' ? 'homeBuilder' : 'default') as 'homeBuilder' | 'default'

                    const filteredFields = fields.filter(field => {
                      const fieldIndustryTypes = field.fields?.industry_type || []
                      if (fieldIndustryTypes.length === 0) return true
                      return fieldIndustryTypes.includes(permission)
                    })

                    const folderLabel = (folder?.fields?.labels as any)?.[industryTypeKey] || folder?.fields?.label || folder?.key || t("custom_fields.title");
                    const dndKeys = ['dnd_call', 'dnd_mail', 'dnd_sms', 'dnd_whatsapp'];
                    const dndFieldsInFolder = filteredFields.filter(f => dndKeys.includes(f.key));
                    const nonDNDFieldsInFolder = filteredFields.filter(f => !dndKeys.includes(f.key) && f.key !== 'dnd_all');

                    return (
                      <Card key={folderId} className="p-4 sm:p-6">
                        <div className="space-y-4">
                          {folder && (
                            <div>
                              <h2 className="text-lg font-semibold mb-2">
                                {folderLabel}
                              </h2>
                              <Separator className="mb-4" />
                            </div>
                          )}

                          <div className="space-y-6">
                            {/* Regular fields rendering */}
                            {nonDNDFieldsInFolder.length > 0 && (
                              <div className='grid grid-cols-1 gap-4 lg:gap-6 md:grid-cols-2 lg:grid-cols-3 items-start'>
                                {index === 0 && (
                                  <div className='flex flex-col items-center gap-4 text-center sm:flex-col sm:text-center md:flex-row md:text-left lg:h-16 lg:text-left'>
                                    <Avatar className='h-16 w-16'>
                                      <AvatarImage src={profileImage} alt='Profile' />
                                    </Avatar>
                                    <div className='relative'>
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
                                {nonDNDFieldsInFolder
                                  .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
                                  .map((field) => renderDynamicField(field))}
                              </div>
                            )}

                            {/* Special handling for DND fields within this folder */}
                            {dndFieldsInFolder.length > 0 && (
                              <div className="space-y-2 mt-4 pt-4 border-t">
                                {/* DND All Checkbox */}
                                <CheckboxRow
                                  label={t("contact.details.dnd_all")}
                                  checked={allSelected}
                                  indeterminate={someSelected}
                                  onChange={toggleAll}
                                />

                                <hr className="my-4" />

                                {/* Map only the DND fields that exist in this folder */}
                                {dndFieldsInFolder
                                  .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
                                  .map(field => {
                                    const name = `custom_fields.${field.key}`;
                                    const label = field.fields?.label || field.key;
                                    return (
                                      <Controller
                                        key={field.id}
                                        control={form.control}
                                        name={name as any}
                                        render={({ field: controllerField }) => (
                                          <CheckboxRow
                                            label={label}
                                            checked={controllerField.value === 1}
                                            onChange={() => controllerField.onChange(controllerField.value === 1 ? 0 : 1)}
                                          />
                                        )}
                                      />
                                    );
                                  })
                                }
                              </div>
                            )}
                          </div>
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