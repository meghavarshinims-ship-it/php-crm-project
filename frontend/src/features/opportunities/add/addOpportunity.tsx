import { useEffect, useState, useMemo } from 'react'
import { AxiosError } from 'axios'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertCircle, Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import {
  createOpportunity,
  getOpportunityStages,
  getPipelines,
  getStatuses,
} from '@/api/Opportunity'
import { getContactById } from '@/api/contact'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { ContactMultiSearch, ContactSearch } from '@/components/searchable-dropdowns/contact-search'
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import { useQueryClient } from '@tanstack/react-query'
import { FormProvider, useForm, Controller, FieldError, useFormContext } from 'react-hook-form'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { SourceSearch } from '@/components/searchable-dropdowns/source-search'
import { useTranslation } from "react-i18next"
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search'
import { getCustomFieldsMeta } from '@/features/custom-fields/api/custom-fields.api'
import { CustomField } from '@/features/custom-fields/types/custom-fields.types'
import { InputField } from '@/features/contacts/form/InputField'
import { MultiSelectField } from '@/features/contacts/form/Multiselect'
import { CheckboxField } from '@/features/contacts/form/CheckboxField'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent } from '@/components/ui/card'
// import { Skeleton } from '@/components/ui/skeleton'
import axios from 'axios'
import { DatePickerDOBForm } from '@/components/DatePickerDOBForm'
import { SearchableSelectField } from '@/components/searchable-dropdowns/SearchableSelectField'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { getUserLocation } from '@/api/Employee'
import { useEmployeeFormValidator } from '@/features/opportunities/components/OpportunitiesTable/validators'
import { countryPhoneRules } from '@/features/employees/add/phoneRules'
import { useRef } from 'react'
import { usePermissionStore } from '@/stores/permissionStore'

export type Pipeline = {
  id: number
  name: string
  stages?: Stage[]
}

export type Stage = {
  id: number
  name: string
}

export type Status = {
  id: number
  status: string
}

export type Tag = {
  id: number
  name: string
}

export type IndustryType = {
  id: number
  name: string
}

export interface PhoneInputFieldProps {
  name: string
  label: string
  placeholder?: string
  onCountryCodeChange?: (countryCode: string) => void
  required?: boolean
  disabled?: boolean
  defaultCountry?: string
  rules?: any
  onIsoChange?: (iso: string) => void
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
  required = false,
  disabled = false,
  defaultCountry = 'in',
  rules = {},
  onIsoChange,
  onChangeOverride,
  onBlurOverride,
  validatorError,
  lastCountry,
  setLastCountry,
  clearError,
  validatorKey,
}) => {
  const { control } = useFormContext()
  const { t } = useTranslation()

  return (
    <div className='relative w-full gap-2'>
      <div className='flex items-center pb-1'>
        <label className='mb-0.7 text-sm font-semibold text-black'>{label}</label>
        {required && <span className='text-destructive'>*</span>}
      </div>
      <Controller
        control={control}
        name={name}
        rules={{
          ...rules,
          required: required ? t('common.phone_no_required') : (rules.required || false),
          validate: {
            ...rules.validate,
            internal: (value: any) => {
              if (!value) return true
              const phoneRegex = /^[0-9]{0,15}$/
              return (
                phoneRegex.test(value.replace(/\D/g, '')) ||
                t('common.invalid_phone_number')
              )
            },
          },
        }}
        render={({ field, fieldState }) => (
          <>
            <div>
              <PhoneInput
                country={defaultCountry}
                value={field.value || ''}
                onChange={(phone: string, data: any) => {
                  const newCountry = data?.countryCode;
                  const isCountryChanged = newCountry && lastCountry && newCountry !== lastCountry;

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
                placeholder={placeholder}
                //inputClass={`flex h-[37px] min-h-[36px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 !w-full ${fieldState.error ? 'ring-1 ring-destructive border-red-500 focus-visible:ring-red-500/20 focus-within:ring-4' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
                inputClass={`flex items-center ${disabled ? 'opacity-50 !cursor-default' : ''} border border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${fieldState.error || validatorError ? 'ring-1 ring-destructive border-red-500 focus-visible:ring-red-500/30 focus-within:ring-4' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
                containerClass='!w-full'
                disabled={disabled}
                onBlur={(_event: any, data: any) => {
                  field.onBlur()
                  if (onBlurOverride) {
                    onBlurOverride(field.value || '', data)
                  }
                }}
              />
            </div>
            {(fieldState.error || validatorError) && (
              <div className='text-destructive absolute bottom-[-20px] flex items-center gap-1 text-[12px]'>
                <AlertCircle className='h-4 w-4' />
                <span>{fieldState.error?.message || validatorError}</span>
              </div>
            )}
          </>
        )}
      />
    </div>
  )
}

const OpportunityFormSkeleton = () => (
  <>
    {/* <div className="space-y-6">
    {[1, 2].map((group) => (
      <div key={group} className="space-y-4">
        <Skeleton className="h-4 w-32 mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((field) => (
            <div key={field} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </div> */}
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
  </>
)

export function AddOpportunity({ pipeline, stageId }: any) {
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const [customFields, setCustomFields] = useState<CustomField[]>([])
  const [isLoadingFields, setIsLoadingFields] = useState(true)
  const [dynamicOptions, setDynamicOptions] = useState<Record<string, any[]>>({})
  const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({})
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)

  const [defaultCountry, setDefaultCountry] = useState<string>('in')

  // Validator states
  const [formDataVal, setFormDataVal] = useState<any>({
    mobile_no: '',
    work_phone_no: '',
  })
  const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>('91')
  const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>('91')
  const [phoneIsoMobile, setPhoneIsoMobile] = useState("in")
  const [phoneIsoWork, setPhoneIsoWork] = useState("in")
  const [lastCountry, setLastCountry] = useState<string | null>(null)

  const { errors: validatorErrors, validateForm, handleChange, clearError } =
    useEmployeeFormValidator(formDataVal, setFormDataVal, null, phoneCountryCodeMobile, phoneCountryCodeWork, phoneIsoMobile, phoneIsoWork, { eitherEmailOrPhone: true })
  const fieldLabelsRef = useRef<Record<string, string>>({})

  const rawUserData = localStorage.getItem('user_data');
  const userData = rawUserData ? JSON.parse(rawUserData) : { id: 0 };

  const form = useForm({
    defaultValues: {
      contact_id: '',
      email: '',
      phone_no: '',
      opportunity_name: '',
      pipline_id: '',
      opportunity_stage_id: '',
      opportunity_status_id: '',
      opportunity_value: 0,
      owner_id: userData.id ? userData.id.toString() : '',
      follower_id: '',
      followers: [] as number[],
      business_name: '',
      opportunity_source: '',
      tags: [] as number[],
      industry_type_id: '',
      phone_country_code: '',
      custom_fields: {} as Record<string, any>,
      additional_contact_ids: [] as string[],
    }
  })

  const { setValue, reset, handleSubmit } = form

  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [stages, setStages] = useState<Stage[]>([])
  const [isStageLoading, setIsStageLoading] = useState(false)
  const [statuses, setStatuses] = useState<Status[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const selectedPipelineId = useOpportunitiesStore((state) => state.selectedPipeline)
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const industryType = usePermissionStore((state) => state.industryType)

  const resetForm = () => {
    reset()
  }

  const handleInputTrim = (value: string): string => {
    return value.replace(/^\s+/, '')
  }

  const fetchOptionsFromAPI = async (fieldKey: string, apiUrl: string) => {
    if (loadingOptions[fieldKey]) return
    setLoadingOptions((prev) => ({ ...prev, [fieldKey]: true }))
    try {
      const response = await axios.get(apiUrl, { params: { lang: i18n.language } })
      const data = response.data.data || response.data
      setDynamicOptions((prev) => ({ ...prev, [fieldKey]: data }))
    } catch (error) {
      console.error(`Failed to fetch options for ${fieldKey}:`, error)
    } finally {
      setLoadingOptions((prev) => ({ ...prev, [fieldKey]: false }))
    }
  }

  const fetchStagesForPipeline = async (pipelineId: number) => {
    try {
      setIsStageLoading(true)
      setStages([])
      const res = await getOpportunityStages(pipelineId, "all", i18n.language)
      setStages(res)
    } catch (error) {
      console.error('Failed to fetch opportunity stages:', error)
      setStages([])
    } finally {
      setIsStageLoading(false)
    }
  }

  useEffect(() => {
    const fetchCustomFieldsData = async () => {
      setIsLoadingFields(true)
      try {
        const response: any = await getCustomFieldsMeta({ type: 'opportunity', lang: i18n.language, limit: 'all' })
        if (response?.data) {
          setCustomFields(response.data)
        }
      } catch (error) {
        console.error('Failed to fetch custom fields:', error)
      } finally {
        setIsLoadingFields(false)
      }
    }

    Promise.all([
      fetchCustomFieldsData(),
      getPipelines({}, i18n.language).then(setPipelines),
      getStatuses(i18n.language).then(setStatuses),
    ])

  }, [i18n.language])

  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const res = await getUserLocation()
        if (res?.country?.iso_code) {
          const iso = String(res.country.iso_code).toLowerCase()
          setDefaultCountry(iso)
          setPhoneIsoMobile(iso)
          setPhoneIsoWork(iso)
          setLastCountry(iso)
        }
        if (res?.country?.phone_code) {
          setPhoneCountryCodeMobile(String(res.country.phone_code))
          setPhoneCountryCodeWork(String(res.country.phone_code))
        }
      } catch (error) {
        console.warn('Failed to detect user location', error)
        setDefaultCountry('in')
      }
    }
    detectUserCountry()
  }, [])

  useEffect(() => {
    if (stageId) {
      setValue('opportunity_stage_id', stageId)
    }
    if (pipeline && pipeline.id !== 0) {
      fetchStagesForPipeline(pipeline.id)
      setValue('pipline_id', pipeline.id.toString())
    } else if (selectedPipelineId) {
      fetchStagesForPipeline(selectedPipelineId)
      setValue('pipline_id', selectedPipelineId.toString())
    }
    setValue('opportunity_status_id', '1')
  }, [stageId, pipeline, selectedPipelineId, setValue])

  const onSubmit = async (data: any) => {
    if (!validateForm(fieldLabelsRef.current)) {
      toast.error(t('calendar.errors.required_all_fields'), { duration: 3000 })
      return
    }
    setIsSubmitting(true)
    try {
      const payload: Record<string, any> = {
        contact_id: data.contact_id,
        email: data.email,
        phone_no: data.phone_no,
        opportunity_name: data.opportunity_name,
        pipline_id: data.pipline_id,
        opportunity_stage_id: data.opportunity_stage_id,
        opportunity_status_id: data.opportunity_status_id,
        opportunity_value: data.opportunity_value,
        owner_id: data.owner_id,
        followers: data.followers,
        business_name: data.business_name,
        opportunity_source: data.opportunity_source,
        tags: data.tags,
        industry_type_id: data.industry_type_id,
        additional_contact_ids: data.additional_contact_ids
      }

      const customFieldsPayload: Record<string, any> = {}
      Object.entries(data.custom_fields || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          const fieldMeta = customFields.find((f) => f.key === key)
          // Map special fields back to the flat structure if needed, or put them in custom_fields
          if (fieldMeta?.deletable) {
            customFieldsPayload[key] = value
          } else {
            // Mapping for core fields if they are in custom_fields
            const mapping: Record<string, string> = {
              'primaryContactName': 'contact_id',
              'email': 'email',
              'phone_no': 'phone_no',
              'opportunityName': 'opportunity_name',
              'pipline_id': 'pipline_id',
              'stage_id': 'opportunity_stage_id',
              'status_id': 'opportunity_status_id',
              'opportunity_value': 'opportunity_value',
              'owner_id': 'owner_id'
            }
            const targetKey = mapping[key] || key
            payload[targetKey] = value
          }
        }
      })

      if (Object.keys(customFieldsPayload).length > 0) {
        payload.custom_fields = customFieldsPayload
      }

      await createOpportunity(payload)
      toast.success(t("opportunity.add_opportunity.opportunity_added_successfully"), { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
      queryClient.invalidateQueries({ queryKey: ['opportunities-kanban'] });
      navigate({ to: `/${identifier}/opportunities` })
    } catch (error) {
      const axiosError = error as AxiosError<any>
      toast.error(axiosError.response?.data?.message || t("opportunity.add_opportunity.opportunity_add_error"), { duration: 3000 })
    } finally {
      setIsSubmitting(false)
    }
  }

  const CustomFormMessage = ({ error }: { error: FieldError | undefined }) => {
    if (!error) return null
    return (
      <div className='text-destructive absolute bottom-[-20px] flex items-center gap-1 text-[12px]'>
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
      return (dynamicOptions[field.key] || []).map((opt: any) => ({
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
    // if (isRequired) fieldLabel = `${fieldLabel} *`

    if (field.key === 'primaryContactName') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          rules={{ required: isRequired ? t("opportunity.add_opportunity.contact_required") : false }}
          render={({ field: controllerField, fieldState }) => (
            <div className="space-y-4">
              <ContactSearch
                label={<Label className='font-semibold mb-2 gap-0'>{fieldLabel}<span className='text-destructive'>*</span></Label>}
                value={form.watch("contact_id")}
                onValueChange={async (value) => {
                  form.setValue('contact_id', value)
                  controllerField.onChange(value)
                  if (!value || value.toString().startsWith('NEW_CONTACT:')) {
                    form.setValue('email', '')
                    form.setValue('phone_no', '')
                    form.setValue('custom_fields.primaryEmail' as any, '')
                    form.setValue('custom_fields.phone_no' as any, '')
                    setFormDataVal((prev: any) => ({
                      ...prev,
                      mobile_no: '',
                    }))
                    return;
                  }
                  try {
                    const contact = await getContactById(parseInt(value, 10))
                    form.setValue('email', contact.email || '')
                    form.setValue('phone_no', contact.phone_no || '')
                    form.setValue('custom_fields.primaryEmail' as any, contact.email || '')
                    form.setValue('custom_fields.phone_no' as any, contact.phone_no || '')

                    setFormDataVal((prev: any) => ({
                      ...prev,
                      mobile_no: contact.phone_no || '',
                    }))
                    clearError('mobile_no')
                  } catch (error) {
                    console.error('Failed to fill contact details', error)
                  }
                }}
                errorMessage={fieldState.error?.message}
                allowAdd={true}
              />
            </div>
          )}
        />
      )
    }

    if (field.key === 'additional_contact_ids') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={"additional_contact_ids"}
          render={({ field: controllerField }) => (
            <div className="space-y-2">
              <ContactMultiSearch
                label={<Label className='font-semibold mb-2'>{fieldLabel}</Label>}
                value={form.watch("additional_contact_ids") as string[]}
                onValueChange={(value) => {
                  form.setValue('additional_contact_ids', value)
                  controllerField.onChange(value)
                }}
              />
            </div>
          )}
        />
      )
    }

    if (field.key === 'owner_id' || field.key === 'owner') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          rules={{ required: isRequired ? t("opportunity.add_opportunity.owner_required") : false }}
          render={({ field: controllerField, fieldState }) => (
            <div className="space-y-2">
              <TeamMemberSearch
                label={<Label className='font-semibold'>{fieldLabel}</Label>}
                value={controllerField.value}
                onValueChange={(val) => {
                  controllerField.onChange(val)
                  form.setValue('owner_id', val)
                }}
                placeholder={fieldPlaceholder}
              />
              <CustomFormMessage error={fieldState.error} />
            </div>
          )}
        />
      )
    }

    if (field.key === 'followers') {
      const selectedOwnerId = form.watch('owner_id')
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
                controllerField.onChange(val)
                form.setValue('followers', val as any)
              }}
              className="bg-white"
              placeholder={fieldPlaceholder}
              excludeIds={selectedOwnerId ? [selectedOwnerId.toString()] : []}
            />
          )}
        />
      )
    }

    if (field.key === 'pipline_id') {
      return (
        <SearchableSelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel + "*"}
          placeholder={fieldPlaceholder}
          options={pipelines.map(p => ({ label: p.name, value: p.id.toString() }))}
          form={form}
          onValueChange={(val) => {
            form.setValue('pipline_id', val)
            fetchStagesForPipeline(Number(val))
            form.setValue('custom_fields.stage_id' as any, '')
          }}
          rules={{ required: { value: true, message: t("opportunity.add_opportunity.pipeline_required") } }}
        />
      )
    }

    if (field.key === 'stage_id') {
      return (
        <SearchableSelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel + "*"}
          placeholder={fieldPlaceholder}
          options={stages.map(s => ({ label: s.name, value: s.id.toString() }))}
          form={form}
          loading={isStageLoading}
          onValueChange={(val) => form.setValue('opportunity_stage_id', val)}
          rules={{ required: { value: true, message: t("opportunity.add_opportunity.stage_required") } }}
        />
      )
    }

    if (field.key === 'status_id') {
      return (
        <SearchableSelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={fieldPlaceholder}
          options={statuses.map(s => ({ label: s.status, value: s.id.toString() }))}
          form={form}
          onValueChange={(val) => form.setValue('opportunity_status_id', val)}
          rules={isRequired ? { required: { value: true, message: t("opportunity.add_opportunity.status_required") } } : {}}
        />
      )
    }

    if (field.key === 'opportunity_value') {
      return (
        <InputField
          name="opportunity_value"
          label={fieldLabel}
          placeholder={t("opportunity.add_opportunity.placeholder_opportunity_amount")}
          type="number"
          form={form}
          rules={{
            validate: {
              nonNegative: (value) => {
                if (value === '' || value === null || value === undefined) return true
                const num = Number(value)
                if (isNaN(num)) return true
                if (num < 0) return t("opportunity.add_opportunity.opportunity_value_non_negative")
                return true
              },
            },
          }}
        />
      )
    }

    if (field.key === 'tags') {
      return (
        <Controller
          key={field.id}
          control={form.control}
          name={fieldName as any}
          render={({ field: controllerField }) => (
            <TagMultiSelect
              label={<Label className='font-semibold'>{fieldLabel}</Label>}
              value={controllerField.value ?? []}
              onValueChange={(val) => {
                controllerField.onChange(val)
                form.setValue('tags', val as any)
              }}
              className="bg-white"
              placeholder={fieldPlaceholder}
            />
          )}
        />
      )
    }

    if (field.key === 'opportunity_source' || field.key === 'source_id' || field.key === 'opportunitySource') {
      return (
        <SourceSearch
          key={field.id}
          label={<Label className='font-semibold'>{fieldLabel}</Label>}
          value={form.watch('opportunity_source')}
          onValueChange={(val) => {
            form.setValue('opportunity_source', val)
            form.setValue(`custom_fields.${field.key}` as any, val)
          }}
          required={isRequired}
        />
      )
    }

    if (inputType === 'text') {
      return (
        <InputField
          key={field.id}
          name={fieldName as any}
          label={field.key === 'opportunity_name' ? fieldLabel + "*" : fieldLabel}
          placeholder={fieldPlaceholder}
          type="text"
          form={form}
          rules={isRequired ? { required: { value: true, message: `${field.fields?.label} is required` } } : {}}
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
          rules={isRequired ? { required: { value: true, message: `${field.fields?.label} is required` } } : {}}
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
          rules={isRequired ? { required: { value: true, message: `${field.fields?.label} is required` } } : {}}
          handleInputTrim={handleInputTrim}
          onBlur={(e: any) => handleChange('email', e.target.value, fieldLabel)}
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
          onCountryCodeChange={(code) => {
            if (isMobile) setPhoneCountryCodeMobile(code)
            if (isWork) setPhoneCountryCodeWork(code)
            form.setValue(`${fieldName}_country_code` as any, code)
          }}
          onIsoChange={(iso) => {
            if (isMobile) setPhoneIsoMobile(iso)
            if (isWork) setPhoneIsoWork(iso)
          }}
          onChangeOverride={(value) => {
            if (validatorKey) {
              handleChange(validatorKey, value, fieldLabel)
            }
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
          defaultCountry={defaultCountry}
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
            placeholder={isLoading ? t("common.loading") : fieldPlaceholder}
            options={options}
            form={form}
            rules={isRequired ? { required: { value: true, message: `${field.fields?.label || fieldLabel} ${t("common.is_required")}` } } : {}}
          />
        )
      }
      return (
        <MultiSelectField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          placeholder={isLoading ? t("common.loading") : fieldPlaceholder}
          options={options}
          form={form}
          openDropdown={openDropdown}
          setOpenDropdown={setOpenDropdown}
        />
      )
    }

    if (inputType === 'checkbox') {
      return (
        <CheckboxField
          key={field.id}
          name={fieldName as any}
          label={fieldLabel}
          form={form}
        />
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
              <Label className='font-semibold mb-2'>{fieldLabel}</Label>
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

    return null
  }

  const groupedFields = useMemo(() => {
    return customFields.reduce((acc, field) => {
      const folderId = (field.custom_folder_id || 'no-folder').toString()
      if (!acc[folderId]) {
        acc[folderId] = {
          name: field.custom_folder?.fields?.label || (industryType === 'homeBuilder' ? field.custom_folder?.fields?.labels?.homeBuilder || t('opportunity.add_opportunity.opportunity_buyer_details') : t('opportunity.add_opportunity.header_contact_details')),
          fields: []
        }
      }
      acc[folderId].fields.push(field)
      return acc
    }, {} as Record<string, { name: string, fields: CustomField[] }>)
  }, [customFields, t, i18n.language, industryType])


  return (
    <FormProvider {...form}>
      <div className='flex  flex-col overflow-hidden bg-white'>
        <div className='flex-1 overflow-y-auto px-4 sm:px-6 pb-6 bg-white'>
          {isLoadingFields ? (
            <OpportunityFormSkeleton />
          ) : (
            <>
              <div className="space-y-6">
                {Object.values(groupedFields).map((folder, index) => (
                  <Card key={index} className="p-4 sm:p-6">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <h3 className="text-lg font-bold text-gray-800 whitespace-nowrap">
                          {folder.name}
                        </h3>
                        <Separator className="flex-1" />
                      </div>
                      <div className='grid grid-cols-1 gap-4 lg:gap-6 2xl:gap-8 md:grid-cols-2 lg:grid-cols-2 2xl:grid-cols-4 items-start'>
                        {folder.fields.map((field) => renderDynamicField(field))}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>

        <div className='flex w-full flex-col justify-end gap-3 px-6 py-4 sm:flex-row bg-white  z-20'>
          <Button
            variant='outline'
            className='min-w-[100px]'
            disabled={isSubmitting}
            onClick={() => {
              resetForm()
              navigate({ to: `/${identifier}/opportunities` })
            }}
          >
            {t("common.cancel")}
          </Button>
          <Button
            className='bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] min-w-[120px]'
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("common.submitting")}
              </>
            ) : (
              t("common.submit")
            )}
          </Button>
        </div>
      </div>
    </FormProvider>
  )
}
