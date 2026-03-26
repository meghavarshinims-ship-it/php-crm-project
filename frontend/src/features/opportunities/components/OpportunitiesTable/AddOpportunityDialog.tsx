// Refactored AddOpportunityDialog
import { useNavigate, useParams } from '@tanstack/react-router'
import {
  AlertCircle,
  CirclePlus,
  Loader2,
} from 'lucide-react'
import { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import axios from 'axios'
import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Card } from '@/components/ui/card'
import { getUserLocation } from '@/api/Employee'
import { useEmployeeFormValidator } from '@/features/opportunities/components/OpportunitiesTable/validators'
import { countryPhoneRules } from '@/features/employees/add/phoneRules'
import { getCountryCallingCode } from 'libphonenumber-js'

import {
  createOpportunity,
  getContactById,
  getPipelines,
  getOpportunityStages,
  getStatuses,
  getIndustryTypes,
} from '@/api/Opportunity'
import { createContact } from '@/api/contact'
import { getCustomFieldsMeta } from '@/features/custom-fields/api/custom-fields.api'
import { CustomField } from '@/features/custom-fields/types/custom-fields.types'
import { Pipeline } from '@/types/opportunities'
import { ContactMultiSearch, ContactSearch } from '@/components/searchable-dropdowns/contact-search'
import { SourceSearch } from '@/components/searchable-dropdowns/source-search'
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { SearchableSelect } from "@/components/ui/searchable-dropdown"
import { PhoneInputFieldRHF as PhoneInputField } from '@/components/phone/PhoneInputFieldRHF'
import { InputField } from '@/features/contacts/form/InputField'
import { MultiSelectField } from '@/features/contacts/form/Multiselect'
import { CheckboxField } from '@/features/contacts/form/CheckboxField'
import { DatePickerDOBForm } from '@/components/DatePickerDOBForm'
import { SearchableSelectField } from '@/components/searchable-dropdowns/SearchableSelectField'
import { usePermissionStore } from '@/stores/permissionStore'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { PhoneCountrySyncProvider } from '@/components/phone/PhoneCountrySync'

export function AddOpportunityDialog({
  pipeline,
  stageId,
  open,
  onOpenChange,
  isFromContact = false,
  opportunityName = '',
  contactId,
  hideBtn = true
}: {
  pipeline?: Pipeline
  stageId?: string | number
  open: boolean
  onOpenChange: (open: boolean) => void
  isFromContact?: boolean
  contactId?: string | number
  hideBtn?: boolean
  hideTrigger?: boolean
  opportunityName?: string
}) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const queryClient = useQueryClient()
  const selectedPipelineId = useOpportunitiesStore((state: any) => state.selectedPipeline)

  const [loading, setLoading] = useState(false)
  const [customFields, setCustomFields] = useState<CustomField[]>([])
  const [isLoadingFields, setIsLoadingFields] = useState(true)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)

  const [popOpen, setPopOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const observer = new MutationObserver(() => {
      const formEl = document.getElementById('add-opportunity-form')
      if (formEl) {
        const hasExpanded = !!formEl.querySelector('[aria-expanded="true"]')
        setPopOpen(hasExpanded)
      }
    })
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded'] })
    return () => observer.disconnect()
  }, [open])

  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [stages, setStages] = useState<{ id: number; name: string }[]>([])
  const [statuses, setStatuses] = useState<any[]>([])
  const [industries, setIndustries] = useState<any[]>([])
  const [defaultCountry, setDefaultCountry] = useState<string>('in')

  // Validator states
  const [formDataVal, setFormDataVal] = useState<any>({
    phone_number: '',
    work_phone_no: '',
    email: '',
  })
  const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>('91')
  const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>('91')
  const [phoneIsoMobile, setPhoneIsoMobile] = useState("in")
  const [phoneIsoWork, setPhoneIsoWork] = useState("in")
  const [lastCountry, setLastCountry] = useState<string | null>(null)

  const { errors: validatorErrors, validateForm, handleChange, clearError } =
    useEmployeeFormValidator(formDataVal, setFormDataVal, null, phoneCountryCodeMobile, phoneCountryCodeWork, phoneIsoMobile, phoneIsoWork, { eitherEmailOrPhone: true })

  const fieldLabelsRef = useRef<Record<string, string>>({})

  const [dynamicOptions, setDynamicOptions] = useState<Record<string, any[]>>({})
  const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({})
  const permission = usePermissionStore((state) => state.permissions)
  const industryType = usePermissionStore((state) => state.industryType)

  const [pipelineSearchResults, setPipelineSearchResults] = useState<{ label: string; value: string }[]>([])
  const [isSearchingPipelines, setIsSearchingPipelines] = useState(false)

  const truncate = useCallback(
    (text: string, max = 30) => (text.length > max ? text.slice(0, max) + "..." : text),
    []
  )

  const handlePipelineSearch = useCallback(async (query: string) => {
    setIsSearchingPipelines(true)
    try {
      const res = await getPipelines({ name: query, limit: 10 }, i18n.language)
      setPipelineSearchResults((res || []).map((p: any) => ({ label: truncate(p.name), value: p.id.toString() })))
    } catch (error) {
      console.error("Failed to search pipelines", error)
    } finally {
      setIsSearchingPipelines(false)
    }
  }, [i18n.language, truncate])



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
      opportunity_status_id: '1',
      opportunity_value: '',
      owner_id: userData.id ? userData.id.toString() : '',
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

  const { watch, setValue, reset, handleSubmit, trigger } = form

  const mergedPipelineOptions = useMemo(() => {
    const optionsMap = new Map<string, { label: string; value: string }>()
    const currentPipelineId = form.getValues('pipline_id')

    if (currentPipelineId) {
      const inInitial = pipelines.find(p => p.id.toString() === currentPipelineId.toString())
      const inSearch = pipelineSearchResults.find(p => p.value === currentPipelineId.toString())
      const pipe = inInitial ? { label: inInitial.name, value: inInitial.id.toString() } : inSearch

      if (pipe) {
        optionsMap.set(currentPipelineId.toString(), {
          label: truncate(pipe.label || (pipe as any).name),
          value: currentPipelineId.toString()
        })
      }
    }

    pipelineSearchResults.forEach(opt => {
      if (!optionsMap.has(opt.value)) {
        optionsMap.set(opt.value, opt)
      }
    })

    return Array.from(optionsMap.values())
  }, [watch('pipline_id'), pipelines, pipelineSearchResults, truncate])

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoadingFields(true)
        const [fieldsRes, pipelinesRes, statusesRes, industriesRes] = await Promise.all([
          getCustomFieldsMeta({ type: 'opportunity', lang: i18n.language, limit: 'all' }),
          getPipelines({}, i18n.language),
          getStatuses(i18n.language),
          getIndustryTypes(i18n.language),
        ])
        setCustomFields((fieldsRes as any).data || fieldsRes)
        setPipelines(pipelinesRes)
        setPipelineSearchResults(pipelinesRes.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() })))
        setStatuses(statusesRes)
        setIndustries(industriesRes)
      } catch (error) {
        console.error('Failed to fetch opportunity data:', error)
      } finally {
        setIsLoadingFields(false)
      }
    }
    if (open) {
      fetchData()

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
    }
  }, [open, i18n.language])

  const fetchStages = async (pipelineId: number) => {
    try {
      const response = await getOpportunityStages(pipelineId, 'all', i18n.language)
      setStages(response)
    } catch (error) {
      console.error('Failed to fetch stages:', error)
    }
  }

  const fillContactDetails = async (cid: string) => {
    try {
      const contact = await getContactById(parseInt(cid, 10))
      setValue('email', contact.email || '')
      setValue('phone_no', contact.phone_no || '')
      // Also update the fields in custom_fields if they exist
      setValue('custom_fields.primaryEmail' as any, contact.email || '')
      setValue('custom_fields.phone_no' as any, contact.phone_no || '')

      // Sync both phone and email into formDataVal so the validator's
      // eitherEmailOrPhone logic sees the correct state (hasEmail = true)
      setFormDataVal((prev: any) => ({
        ...prev,
        phone_number: contact.phone_no || '',
        email: contact.email || '',
      }))
      clearError('phone_number')
      clearError('email')

      // Sync phone country states from the contact's stored country code
      const isoRaw = contact.phone_number_country_code || ''
      if (isoRaw) {
        const iso = isoRaw.toLowerCase()
        setPhoneIsoMobile(iso)
        setDefaultCountry(iso)
        try {
          const dialCode = getCountryCallingCode(iso.toUpperCase() as any)
          if (dialCode) setPhoneCountryCodeMobile(String(dialCode))
        } catch (_) { /* unknown iso */ }
      }
    } catch (error) {
      console.error('Failed to fill contact details', error)
    }
  }

  const pipline_id = watch('pipline_id')
  useEffect(() => {
    if (pipline_id) {
      fetchStages(parseInt(pipline_id))
    }
  }, [pipline_id])

  useEffect(() => {
    if (open) {
      reset()
      if (stageId) {
        setValue('opportunity_stage_id', stageId.toString())
      }
      if (pipeline?.id) {
        setValue('pipline_id', pipeline.id.toString())
      } else if (selectedPipelineId) {
        setValue('pipline_id', selectedPipelineId.toString())
      }

      if (opportunityName) {
        setValue('opportunity_name', opportunityName)
      }

      if (isFromContact && contactId) {
        setValue('contact_id', contactId.toString())
        fillContactDetails(contactId.toString())
      }
    }
  }, [open, stageId, pipeline, selectedPipelineId, opportunityName, setValue, reset, isFromContact, contactId])

  useEffect(() => {
    const subscription = watch((_value, { name }) => {
      if (name === 'phone_no' || name === 'email') {
        const isDirty = form.formState.dirtyFields.phone_no || form.formState.dirtyFields.email;
        if (form.formState.isSubmitted || isDirty) {
          trigger(['phone_no', 'email']);
        }
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, trigger, form.formState.isSubmitted, form.formState.dirtyFields]);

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
    }, {} as Record<string, { name: string; fields: CustomField[] }>)
  }, [customFields, t, i18n.language, industryType])

  const onSubmit = async (data: any) => {
    const contactIdVal = data.contact_id || ''
    const isExistingContact = !!contactIdVal && !contactIdVal.toString().startsWith('NEW_CONTACT:')

    // For existing contacts, phone/email fields are disabled (read-only) and already validated.
    // Running validateForm() would use stale geo-detected country state and fail non-Indian numbers.
    // For new contacts, run full validation as before.
    if (!isExistingContact && !isFromContact) {
      if (!validateForm(fieldLabelsRef.current)) {
        toast.error(t('calendar.errors.required_all_fields'), { duration: 3000 })
        return
      }
    }
    setLoading(true)
    try {
      const rawPayload: Record<string, any> = {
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
        source_id: data.opportunity_source,
        tags: data.tags,
        industry_type_id: data.industry_type_id,
        additional_contact_ids: data.additional_contact_ids
      }

      const payload: Record<string, any> = {}
      Object.entries(rawPayload).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          payload[key] = value
        }
        if (key === 'opportunity_value' && value === '') {
          payload[key] = 0
        }
      })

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

      let contact_id = payload.contact_id || data.contact_id
      if (contact_id && contact_id.toString().startsWith('NEW_CONTACT:')) {
        const name = contact_id.toString().substring(12)
        const nameParts = name.trim().split(' ')
        const firstName = nameParts[0] || name
        const lastName = nameParts.slice(1).join(' ') || ''

        // Check if email exists before creating contact
        if (data.email) {
          try {
            const searchRes = await axios.get('/contacts_list', {
              params: { email: data.email }
            })
            if (searchRes.data?.data?.length > 0 || searchRes.data?.total > 0 || searchRes.data?.meta?.total > 0) {
              const errMsg = "The email has already been taken"
              form.setError('email', { type: 'manual', message: errMsg })
              toast.error(errMsg, { duration: 3000 })
              setLoading(false)
              return
            }
          } catch (error: any) {
            console.error('Email check failed', error)
          }
        }

        const formData = new FormData()
        formData.append('first_name', firstName)
        if (lastName) {
          formData.append('last_name', lastName)
        }
        if (data.email) {
          formData.append('email', data.email)
        } else {
          formData.append('email', '')
        }

        const phoneValue = data.phone_no ? data.phone_no.toString().trim() : ''
        // If it's just a dial code (e.g. "1" for US), treat it as empty
        const digitsOnly = phoneValue.replace(/\D/g, '')
        if (digitsOnly.length > 3) {
          formData.append('phone_no', phoneValue)
        } else {
          formData.append('phone_no', '')
        }
        formData.append('contact_created_from_opportunity', '1')

        const newContact = await createContact(formData)
        contact_id = newContact.id
        //toast.success(t("common.contact_created_success", { name: `${firstName} ${lastName}`.trim() }) || `Contact "${`${firstName} ${lastName}`.trim()}" created successfully!`, { duration: 3000 })
        toast.success(t('common.contact_created_success'), { duration: 3000 })
      }

      payload.contact_id = contact_id

      await createOpportunity(payload)
      toast.success(t("opportunity.add_opportunity.opportunity_added_successfully"), { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
      queryClient.invalidateQueries({ queryKey: ['opportunities-kanban'] })
      onOpenChange(false)
      reset()
      if (!isFromContact) {
        navigate({ to: `/${identifier}/opportunities` })
      }
    } catch (error: any) {
      const errorData = error.response?.data
      if (errorData?.errors) {
        Object.entries(errorData.errors).forEach(([key, messages]) => {
          const message = Array.isArray(messages) ? messages[0] : (messages as string)
          form.setError(key as any, { type: 'manual', message })
        })
      }
      toast.error(error.response?.data?.message || t("opportunity.add_opportunity.opportunity_add_error"), { duration: 3000 })
    } finally {
      setLoading(false)
    }
  }

  const renderDynamicField = (field: CustomField) => {
    const fieldKey = field.key
    const label = field.fields?.label || field.key
    const placeholder = field.fields?.placeholder || ''
    const isRequired = field.fields?.required || false
    const isLoading = loadingOptions[fieldKey]

    const contactIdValue = watch('contact_id')
    const isExistingContact = !!contactIdValue && !contactIdValue.toString().startsWith('NEW_CONTACT:')
    const fieldsDisabled = isExistingContact || isFromContact

    if (fieldKey === 'primaryContactName' || fieldKey === 'contact_id') {
      return (
        <Controller
          control={form.control}
          name="contact_id"
          rules={isRequired ? { required: { value: true, message: t("opportunity.add_opportunity.contact_required") } } : {}}
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <ContactSearch
              label={<Label className='font-semibold mb-2 text-black gap-0'>{label}<span className='text-destructive'>*</span></Label>}
              value={value}
              onValueChange={async (val) => {
                onChange(val)
                if (val && !val.toString().startsWith('NEW_CONTACT:')) {
                  fillContactDetails(val)
                } else {
                  setValue('email', '')
                  setValue('phone_no', '')
                  // Also clear custom field versions if they exist
                  setValue('custom_fields.primaryEmail' as any, '')
                  setValue('custom_fields.phone_no' as any, '')
                  setFormDataVal((prev: any) => ({
                    ...prev,
                    phone_number: '',
                  }))
                  form.clearErrors('email')
                  form.clearErrors('phone_no')
                }
              }}
              errorMessage={error?.message}
              allowAdd={true}
              required={isRequired}
              disabled={isFromContact}
              autoCreate={false}
            />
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
                label={<Label className='font-semibold mb-2'>{label}</Label>}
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

    if (fieldKey === 'phone_no') {
      const validatorKey = 'phone_number'
      fieldLabelsRef.current[validatorKey] = label

      return (
        <PhoneInputField
          name="phone_no"
          label={label}
          disabled={fieldsDisabled}
          defaultCountry={defaultCountry}
          onCountryCodeChange={(code) => {
            form.setValue('phone_country_code', code)
            setPhoneCountryCodeMobile(code)
          }}
          onIsoChange={(iso) => setPhoneIsoMobile(iso)}
          onBlurOverride={(value) => handleChange(validatorKey, value, label)}
          validatorError={validatorErrors[validatorKey]}
          lastCountry={lastCountry}
          setLastCountry={setLastCountry}
          clearError={clearError}
          validatorKey={validatorKey}
          rules={{
            validate: {
              eitherRequired: (val: any) => {
                if (fieldsDisabled) return true;
                //if (!form.formState.isSubmitted && !form.formState.dirtyFields.phone_no && !form.formState.dirtyFields.email) return true;
                if (!form.formState.isSubmitted) return true;
                const emailValue = form.getValues('email');
                const digitsOnly = val ? val.toString().replace(/\D/g, '') : '';
                const isPhoneProvided = digitsOnly.length > 3;
                if (!emailValue && !isPhoneProvided) {
                  return t("opportunity.add_opportunity.email_phone_required");
                }
                return true;
              },
              validPhoneLength: (val: any) => {
                if (fieldsDisabled) return true;
                const digitsOnly = val ? val.toString().replace(/\D/g, '') : '';
                if (digitsOnly.length <= 3) return true;

                const expectedLength = countryPhoneRules[phoneIsoMobile?.toUpperCase() || ""];
                const countryCodeClean = phoneCountryCodeMobile.replace(/\D/g, "");
                let numWithoutCountry = digitsOnly;
                if (numWithoutCountry.startsWith(countryCodeClean)) {
                  numWithoutCountry = numWithoutCountry.slice(countryCodeClean.length);
                }

                if (numWithoutCountry.length > 0 && expectedLength !== undefined) {
                  if (Array.isArray(expectedLength)) {
                    if (!expectedLength.includes(numWithoutCountry.length)) {
                      return t("employee.validation.invalid_phone", {
                        label: label.toLowerCase(),
                        expectedLength: expectedLength.join(" or ")
                      }) || "Invalid phone number length";
                    }
                  } else {
                    if (numWithoutCountry.length !== expectedLength) {
                      return t("employee.validation.invalid_phone", {
                        label: label.toLowerCase(),
                        expectedLength
                      }) || "Invalid phone number length";
                    }
                  }
                }
                return true;
              }
            }
          }}
        />
      )
    }

    if (fieldKey === 'email') {
      return (
        <InputField
          name="email"
          label={label + "*"}
          placeholder={placeholder || t("opportunity.add_opportunity.placeholder_primary_email")}
          form={form}
          rules={{
            validate: {
              eitherRequired: (val: any) => {
                if (fieldsDisabled) return true;
                //if (!form.formState.isSubmitted && !form.formState.dirtyFields.phone_no && !form.formState.dirtyFields.email) return true;
                if (!form.formState.isSubmitted) return true;
                const phoneValue = form.getValues('phone_no');
                const digitsOnly = phoneValue ? phoneValue.toString().replace(/\D/g, '') : '';
                const isPhoneProvided = digitsOnly.length > 3;
                if (!val && !isPhoneProvided) {
                  return t("opportunity.add_opportunity.email_phone_required");
                }
                return true;
              },
              validEmail: (val: any) => {
                if (fieldsDisabled || !val) return true;
                //const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
                if (!emailRegex.test(val)) {
                  return t("employee.validation.invalid_email", { label: "Email" }) || "Invalid email format";
                }
                return true;
              }
            }
          }}
          onBlur={async (e) => {
            const val = e.target.value
            handleChange('email', val, label)
            if (fieldsDisabled || !val) return
            try {
              const res = await axios.get('/contacts_list', {
                params: { email: val }
              })
              if (res.data?.data?.length > 0 || res.data?.total > 0 || res.data?.meta?.total > 0) {
                form.setError('email', { type: 'manual', message: "The email has already been taken" })
              }
            } catch (error: any) {
              console.error('Email check failed', error)
            }
          }}
          disabled={fieldsDisabled}
        />
      )
    }

    if (fieldKey === 'opportunity_name') {
      return (
        <InputField
          name="opportunity_name"
          label={label + "*"}
          placeholder={placeholder || t("opportunity.add_opportunity.placeholder_opportunity_name")}
          form={form}
          rules={{ required: { value: true, message: t("opportunity.add_opportunity.opportunity_required") } }}
        />
      )
    }

    if (fieldKey === 'pipline_id') {
      return (
        <Controller
          control={form.control}
          name="pipline_id"
          rules={{ required: { value: true, message: t("opportunity.add_opportunity.pipeline_required") } }}
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <div className="space-y-2">
              <Label className='font-semibold mb-2 text-black gap-0'>{label}<span className='text-destructive'>*</span></Label>
              <SearchableSelect
                value={value?.toString() || ""}
                onValueChange={(val) => {
                  onChange(val)
                  setValue('pipline_id', val)
                  setValue('opportunity_stage_id', '')
                }}
                onSearch={handlePipelineSearch}
                searchResults={mergedPipelineOptions}
                isLoading={isSearchingPipelines}
                placeholder={placeholder || t("opportunity.add_opportunity.placeholder_pipeline")}
                searchPlaceholder={t("common.search_pipeline")}
                className={`w-full ${error && 'border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30'}`}
              />
              {error && (
                <p className="flex items-center gap-1 text-xs font-normal text-destructive">
                  <AlertCircle className="w-4 h-4" />
                  {error.message}
                </p>
              )}
            </div>
          )}
        />
      )
    }

    if (fieldKey === 'stage_id') {
      return (
        <SearchableSelectField
          name="opportunity_stage_id"
          label={label + "*"}
          placeholder={placeholder || t("opportunity.add_opportunity.placeholder_stage")}
          options={stages.map(s => ({ label: s.name, value: s.id.toString() }))}
          form={form}
          rules={{ required: { value: true, message: t("opportunity.add_opportunity.stage_required") } }}
        />
      )
    }

    if (fieldKey === 'status_id') {
      return (
        <SearchableSelectField
          name="opportunity_status_id"
          label={label + "*"}
          placeholder={placeholder || t("opportunity.add_opportunity.placeholder_status")}
          options={statuses.map(s => ({ label: s.status, value: s.id.toString() }))}
          form={form}
          onValueChange={(val) => form.setValue('opportunity_status_id', val)}
          rules={{ required: { value: true, message: t("opportunity.add_opportunity.status_required") } }}
        />
      )
    }

    if (fieldKey === 'opportunity_value') {
      return (
        <InputField
          name="opportunity_value"
          label={label}
          placeholder={placeholder || t("opportunity.add_opportunity.placeholder_opportunity_amount")}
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

    if (fieldKey === 'business_name') {
      return (
        <InputField
          name="business_name"
          label={label}
          placeholder={placeholder || t("opportunity.add_opportunity.placeholder_business_name")}
          form={form}
        />
      )
    }

    if (fieldKey === 'industry_type_id') {
      return (
        <SearchableSelectField
          name="industry_type_id"
          label={label}
          placeholder={placeholder || t("opportunity.add_opportunity.placeholder_industry_type")}
          options={industries.map(i => ({ label: i.name, value: i.id.toString() }))}
          form={form}
        />
      )
    }

    if (fieldKey === 'owner_id') {
      return (
        <Controller
          control={form.control}
          name="owner_id"
          rules={isRequired ? { required: { value: true, message: t("opportunity.add_opportunity.owner_required") } } : {}}
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <TeamMemberSearch
              label={<Label className='font-semibold mb-1 text-black gap-0'>{label}<span className='text-destructive'>*</span></Label>}
              value={value}
              onValueChange={onChange}
              errorMessage={error?.message}
              required={isRequired}
              placeholder={placeholder || t("opportunity.add_opportunity.placeholder_owner")}
            />
          )}
        />
      )
    }

    if (fieldKey === 'followers') {
      const selectedOwnerId = watch('owner_id');
      return (
        <Controller
          control={form.control}
          name="followers"
          render={({ field: { value, onChange } }) => (
            <TeamMemberMultiSelect
              label={<Label className='font-semibold mb-1 text-black'>{label}</Label>}
              value={value}
              onValueChange={onChange}
              placeholder={placeholder || t("contact.details.followers")}
              excludeIds={selectedOwnerId ? [selectedOwnerId.toString()] : []}
            />
          )}
        />
      )
    }

    if (fieldKey === 'tags') {
      return (
        <Controller
          control={form.control}
          name="tags"
          render={({ field: { value, onChange } }) => (
            <TagMultiSelect
              label={<Label className='font-semibold mb-1 text-black'>{label}</Label>}
              value={value}
              onValueChange={onChange}
              placeholder={placeholder || t("contact.details.placeholder_tag")}
            />
          )}
        />
      )
    }

    if (fieldKey === 'opportunity_source' || fieldKey === 'source_id' || fieldKey === 'opportunitySource') {
      return (
        <Controller
          control={form.control}
          name="opportunity_source"
          rules={isRequired ? { required: { value: true, message: t("opportunity.add_opportunity.source_required") } } : {}}
          render={({ field: { value, onChange } }) => (
            <SourceSearch
              label={<Label className='font-semibold mb-1 text-black'>{label}</Label>}
              value={value}
              onValueChange={(val) => {
                onChange(val)
                setValue('opportunity_source', val)
                setValue(`custom_fields.${field.key}` as any, val)
              }}
              required={isRequired}
            />
          )}
        />
      )
    }

    // Generic dynamic fields
    const name = field.deletable ? `custom_fields.${fieldKey}` : fieldKey
    const inputType = field.fields?.input_type || field.field_type

    switch (inputType) {
      case 'text':
      case 'single_line':
      case 'number':
      case 'monetary':
      case 'email':
      case 'phone':
        if (inputType === 'phone') {
          const isMobile = field.key === 'phone_no' || field.key === 'mobile_no';
          const isWork = field.key === 'home_phone_no' || field.key === 'work_phone_no' || field.key === 'work_phone';
          const validatorKey = isMobile ? 'phone_number' : (isWork ? 'work_phone_no' : null);

          if (validatorKey) {
            fieldLabelsRef.current[validatorKey] = label;
          }

          return (
            <PhoneInputField
              name={name as any}
              label={label}
              disabled={fieldsDisabled}
              defaultCountry={defaultCountry}
              onCountryCodeChange={(code) => {
                if (isMobile) setPhoneCountryCodeMobile(code)
                if (isWork) setPhoneCountryCodeWork(code)
              }}
              onIsoChange={(iso) => {
                if (isMobile) setPhoneIsoMobile(iso)
                if (isWork) setPhoneIsoWork(iso)
              }}
              onBlurOverride={(value) => {
                if (validatorKey) {
                  handleChange(validatorKey, value, label)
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
        const isOppName = field.key === 'opportunity_name';
        const isEmailField = field.key === 'email' || field.key === 'primaryEmail';
        const vKey = isOppName ? 'opportunity_name' : (isEmailField ? 'email' : null);

        return (
          <InputField
            name={name as any}
            // label={field.key === 'opportunity_name' ? label + "*" : label}
            label={isOppName ? label + "*" : label}
            placeholder={placeholder}
            type={inputType === 'number' || inputType === 'monetary' ? 'number' : 'text'}
            form={form}
            rules={isRequired ? { required: { value: true, message: `${label} is required` } } : {}}
            disabled={fieldsDisabled && (fieldKey === 'email' || fieldKey === 'phone_no')}
            onBlur={(e) => {
              if (vKey) handleChange(vKey, e.target.value, label)
            }}
            validatorError={vKey ? validatorErrors[vKey] : undefined}
            clearError={clearError}
            validatorKey={vKey || undefined}
          />
        )
      case 'multi_line':
      case 'textarea':
        return (
          <InputField
            name={name as any}
            label={label}
            placeholder={placeholder}
            type="text"
            as="textarea"
            form={form}
            rules={isRequired ? { required: { value: true, message: `${label} is required` } } : {}}
          />
        )
      case 'date_picker':
      case 'date':
        return (
          <DatePickerDOBForm
            control={form.control}
            name={name as any}
            label={label}
            placeholder={placeholder}
            usecase="modal"
          />
        )
      case 'select':
      case 'dropdown_single':
        return (
          <SearchableSelectField
            key={field.id}
            name={name as any}
            label={label}
            placeholder={isLoading ? t("common.loading") : placeholder}
            options={getFieldOptions(field)}
            form={form}
            rules={isRequired ? { required: { value: true, message: `${field.fields?.label || label} ${t("common.is_required")}` } } : {}}
          />
        )
      case 'dropdown_multiple':
      case 'multi_select':
        return (
          <MultiSelectField
            key={field.id}
            name={name as any}
            label={label}
            placeholder={isLoading ? t("common.loading") : placeholder}
            options={getFieldOptions(field)}
            form={form}
            openDropdown={openDropdown}
            setOpenDropdown={setOpenDropdown}
          />
        )
      case 'checkbox':
        return (
          <CheckboxField
            name={name as any}
            label={label}
            form={form}
          />
        )

      case 'radio':
        const options = getFieldOptions(field)
        return (
          <Controller
            key={field.id}
            control={form.control}
            name={name as any}
            rules={isRequired ? { required: { value: true, message: `${label} is required` } } : {}}
            render={({ field: controllerField }) => (
              <div className="space-y-2">
                <Label className='font-semibold mb-2'>{label}</Label>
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
      default:
        // Try to render as text if unknown but not hidden
        if (!field.fields?.input_type && !field.field_type) return null
        return (
          <InputField
            name={name as any}
            label={label}
            placeholder={placeholder}
            type="text"
            form={form}
            rules={isRequired ? { required: { value: true, message: `${label} is required` } } : {}}
          />
        )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {permission.includes('opportunities.add') && (
        hideBtn ? null : <DialogTrigger asChild>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant='default'
                  size='icon'
                  onClick={() => onOpenChange(true)}
                  className={`${isFromContact ? 'w-6 h-6 flex items-center justify-center rounded-full bg-white hover:bg-white text-[var(--crm-btn-color)] hover:text-[var(--crm-btnHover-color)] hover:shadow' : 'bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] hover:shadow w-auto px-4'} `}
                >
                  <CirclePlus className='h-4 w-4' />
                  {isFromContact ? '' : t("opportunity.add_opportunity.add")}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t("opportunity.header_add_opportunity")}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </DialogTrigger>
      )}
      <DialogContent className='max-h-[85vh] w-[95vw] overflow-hidden rounded-2xl p-0 sm:max-w-[700px] bg-white'>
        <PhoneCountrySyncProvider initialIsoCode={defaultCountry} initialDialCode={phoneCountryCodeMobile}>
          <FormProvider {...form}>
            <form onSubmit={handleSubmit(onSubmit)} className='flex flex-col h-full max-h-[85vh]'>
              <div className='px-4 sm:px-6 pt-6 pb-2 border-b'>
                <DialogHeader className='items-start'>
                  <DialogTitle className='text-lg font-bold'>
                    {t("opportunity.header_add_opportunity")}
                  </DialogTitle>
                </DialogHeader>
              </div>

              {/* <div className='flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-4'> */}
              <div className={`flex-1 ${popOpen || !!openDropdown ? 'overflow-hidden' : 'overflow-y-auto'} overflow-x-hidden px-4 sm:px-6 py-4`}>
                {isLoadingFields ? (
                  <div className="flex h-40 flex-col items-center justify-center gap-2">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">{t("common.loading_fields")}</p>
                  </div>
                ) : (
                  <div className="space-y-6 pb-4">
                    {Object.values(groupedFields).reverse().map((group, idx) => (
                      <Card key={idx} className="p-4 sm:p-6">
                        <div className="space-y-4">
                          {group.name && (
                            <div>
                              <h3 className="text-lg font-semibold mb-2">
                                {group.name}
                              </h3>
                              <Separator className="mb-4" />
                            </div>
                          )}
                          <div className='grid grid-cols-1 gap-4 lg:gap-6 md:grid-cols-2 lg:grid-cols-2 items-start space-y-2'>
                            {group.fields.map(field => (
                              <div key={field.id}>
                                {renderDynamicField(field)}
                              </div>
                            ))}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              <div className='flex items-center justify-end gap-3 border-t px-4 sm:px-6 py-4 '>
                {!isLoadingFields && (
                  <>
                    <DialogClose asChild>
                      <Button variant='outline' type="button" className="px-6">
                        {t("common.cancel")}
                      </Button>
                    </DialogClose>
                    <Button
                      type='submit'
                      disabled={loading}
                      className=' px-8 bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]'
                    >
                      {loading ? (
                        <>
                          <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                          {t("common.creating")}
                        </>
                      ) : (
                        t("common.create")
                      )}
                    </Button>
                  </>
                )}
              </div>
            </form>
          </FormProvider>
        </PhoneCountrySyncProvider>
      </DialogContent>
    </Dialog>
  )
} 