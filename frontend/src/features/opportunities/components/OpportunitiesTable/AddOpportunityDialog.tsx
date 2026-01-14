import { useEffect, useState } from 'react'
import { AxiosError } from 'axios'
import { AlertCircle, CirclePlus } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { toast } from 'sonner'
// import addColumnCardIcon from "@/assets/addColumnCardIcon.svg"
import {
  createOpportunity,
  getContactById,
  // getEmployees,
  getIndustryTypes,
  getOpportunityStages,
  getPipelines,
  getStatuses,
} from '@/api/Opportunity'
import { SearchableSelect } from "@/components/ui/searchable-dropdown"
import { useCallback } from 'react'
//import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { usePermissionStore } from '@/stores/permissionStore'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ContactSearch } from '@/components/searchable-dropdowns/contact-search'
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
// import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState'
import { useQueryClient } from '@tanstack/react-query'
import { FormProvider, useForm } from 'react-hook-form'
import { SourceSearch } from '@/components/searchable-dropdowns/source-search'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslation } from "react-i18next";
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search'


type Pipeline = {
  id: number
  name: string
  stages?: Stage[]
}

type Stage = {
  id: number
  name: string
}

type Status = {
  id: number
  status: string
}

type IndustryType = {
  id: number
  name: string
}

interface CustomPhoneInputProps {
  label: string
  placeholder?: string
  value: string
  onChange: (value: string) => void
  onCountryCodeChange?: (code: string) => void
  error?: string
  readOnly?: boolean
}
export function CustomPhoneInput({
  label,
  placeholder,
  value,
  onChange,
  onCountryCodeChange,
  error,
  readOnly = false,
}: CustomPhoneInputProps) {

  const [defaultCountry, setDefaultCountry] = useState<string>('in')

  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const resp = await fetch('https://ipinfo.io/json?token=168765ae763d56')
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

  return (
    <div className='space-y-2'>
      <Label>{label}</Label>
      <div className=''>
        <PhoneInput
          country={defaultCountry}
          placeholder={placeholder}
          enableSearch
          value={value}
          onChange={(val, data) => {
            onChange(val)
            if (
              onCountryCodeChange &&
              data &&
              typeof data === 'object' &&
              'dialCode' in data
            ) {
              onCountryCodeChange(data.dialCode || '')
            }
          }}
          inputClass='flex items-center rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90'
          buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
          dropdownClass='overflow-auto top-8'
          containerClass='flex-1'
          buttonStyle={{ border: 'none', background: 'transparent' }}
          disabled={readOnly}
        />
      </div>
      {error && (
        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
          <AlertCircle className='h-4 w-4' />
          {error}
        </p>
      )}
    </div>
  )
}

export const processTags = (tags: any[]) =>
  tags.map((tag) => ({
    label: tag.name,
    value: tag.id,
  }))

export function AddOpportunityDialog({
  type,
  pipeline,
  stageId,
  open,
  onOpenChange,
}: any) {

  const form = useForm({
    defaultValues: {
      contact_name: '',
      email: '',
      phone_no: '',
      opportunity_name: '',
      pipline_id: '',
      contact_id: '',
      opportunity_stage_id: '',
      opportunity_status_id: '',
      opportunity_value: '',
      owner_id: '',
      follower_id: '',
      followers: [] as number[],
      business_name: '',
      opportunity_source: '',
      tags: [] as number[],
      industry_type_id: '',
      source_id: '',
    }
  })

  const { watch, setValue, reset } = form
  const formData = watch()

  const resetForm = () => {
    reset()
    setErrors({})
  }

  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [selectedStatus, setSelectedStatus] = useState<string>('')
  const [stages, setStages] = useState<Stage[]>([])
  const [statuses, setStatuses] = useState<Status[]>([])
  const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([])
  const { t, i18n } = useTranslation();

  // const [sources, setSources] = useState<any[]>([])
  // const [employees, setEmployees] = useState<any[]>([])

  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const [loading, setLoading] = useState(false)
  const [openSelect, setOpenSelect] = useState<string | null>(null);
  // const isAnyThingChangedInOpportunities = useOpportunitiesStore(
  //   (state) => state.isAnyThingChangedInOpportunities
  // )
  // const setIsAnyThingChangedInOpportunities = useOpportunitiesStore(
  //   (state) => state.setIsAnyThingChangedInOpportunities
  // )
  const queryClient = useQueryClient()
  const [isStagesLoading, setIsStagesLoading] = useState(false)
  /* const selectedPipeline = useOpportunitiesStore(
     (state) => state.selectedPipeline
   )*/
  const [defaultCountry, setDefaultCountry] = useState<string>('in')
  const industryType = usePermissionStore((state) => state.industryType)
  const permission = usePermissionStore((state) => state.permissions)

  // Async pipeline search state
  const [pipelineSearchResults, setPipelineSearchResults] = useState<{ label: string; value: string }[]>([]);
  const [isSearchingPipelines, setIsSearchingPipelines] = useState(false);

  const truncate = (text: string, max = 30) =>
    text.length > max ? text.slice(0, max) + "…" : text;

  // Initialize search results with initial data
  useEffect(() => {
    if (pipelines) {
      setPipelineSearchResults(pipelines.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() })));
    }
  }, [pipelines]);

  const handlePipelineSearch = useCallback(async (query: string) => {
    setIsSearchingPipelines(true);
    try {
      const res = await getPipelines({ name: query, limit: 10 }, i18n.language);
      setPipelineSearchResults(res.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() })));
    } catch (error) {
      console.error("Failed to search pipelines", error);
    } finally {
      setIsSearchingPipelines(false);
    }
  }, [i18n.language]);


  const formatPhoneNumber = (value: string): string => {
    const cleaned = value.replace(/\D/g, '').slice(0, 12)
    const match = cleaned.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/)

    if (!match) return value

    let formatted = ''
    if (match[1]) formatted += `(${match[1]}`
    if (match[1]?.length === 3) formatted += ') '
    if (match[2]) formatted += match[2]
    if (match[2]?.length === 3) formatted += '-'
    if (match[3]) formatted += match[3]

    return formatted
  }
  // const validate = (field: string, value: string) => {
  //   let error = ''
  //   if (field === 'phone_no') {
  //     if (!value) error = 'Phone number is required.'
  //     // else if (value.length < 10) error = "Phone number is too short.";
  //   }
  //   setErrors((prev) => ({ ...prev, [field]: error }))
  //   return error === ''
  // }

  const handlePhoneChange = (value: string) => {
    setValue('phone_no', value)
    const digits = value.replace(/\D/g, '')
    validateField('phone_no', digits)
    validateField('email', form.getValues('email'))
  }

  const validateField = (field: string, value: string) => {
    let error = ''

    if (field === 'contact_id') {
      if (!value.trim()) error = t("opportunity.add_opportunity.contact_required")
    }

    if (field === 'email') {
      const phone = form.getValues('phone_no');
      if (!value.trim() && !phone) {
        error = t("contact.add_contact_form.validation_email_or_phone")
      } else if (value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        error = t("contact.add_contact_form.validation_email_pattern")
      }
    }

    if (field === 'phone_no') {
      const email = form.getValues('email');
      if (!value && !email) {
        error = t("contact.add_contact_form.validation_email_or_phone")
      }
    }

    if (field === 'opportunity_stage_id') {
      if (!value.trim()) error = t("opportunity.add_opportunity.stage_required")
    }
    if (field === 'pipline_id') {
      if (!String(value).trim()) error = t("opportunity.add_opportunity.pipeline_required")
    }
    if (field === 'owner_id') {
      if (!value.trim()) error = t("opportunity.add_opportunity.owner_required")
    }

    // if (field === "phone_no") {
    //     const digits = value.replace(/\D/g, '');
    //     if (!digits) {
    //         error = "Phone number is required.";
    //     } else if (digits.length !== 10) {
    //         error = "Phone must be 10 digits.";
    //     }
    // }

    if (field === 'opportunity_name') {
      if (!value.trim()) error = t("opportunity.add_opportunity.opportunity_required")
    }
    // if (field === "contact_id") {
    //     if (!value.trim()) error = "contact name is required."
    // }

    setErrors((prev) => ({ ...prev, [field]: error }))
    return error === ''
  }

  const handleInputTrim = (value: string): string => {
    return value.replace(/^\s+/, '')
  }

  const handleChange = (field: string, value: string) => {
    if (Array.isArray(value)) {
      setValue(field as any, value)
    } else {
      const cleanValue = handleInputTrim(value)
      setValue(field as any, value)
      validateField(field, cleanValue)
      if (field === 'email') {
        validateField('phone_no', form.getValues('phone_no'))
      }
    }
  }

  const handleSubmit = async () => {
    let isValid = true
    Object.entries(formData).forEach(([field, value]) => {
      const valid = validateField(field, value as string)
      if (!valid) isValid = false
    })

    if (!isValid) return
    setLoading(true)

    try {
      const formattedPhoneNo = formData.phone_no
        ? formatPhoneNumber(formData.phone_no)
        : ''

      const dataToSend = Object.entries({
        ...formData,
        phone_no: formattedPhoneNo,
        followers: formData.followers,
        opportunity_value: formData.opportunity_value
          ? Number(formData.opportunity_value)
          : null,
      })
        .filter(([_, value]) => {
          if (value === '' || value === null || value === undefined)
            return false
          if (Array.isArray(value) && value.length === 0) return false
          return true
        })
        .reduce(
          (obj, [key, value]) => {
            obj[key] = value
            return obj
          },
          {} as Record<string, any>
        )

      await createOpportunity(dataToSend)
      queryClient.invalidateQueries({ queryKey: ['opportunities-kanban'] })
      toast.success(t('opportunity.add_opportunity.opportunity_added_successfully'), { duration: 3000 })
      resetForm()
      onOpenChange(false)
    } catch (error) {
      const err = error as AxiosError<any>
      console.error('Error creating opportunity:', err)
      const responseMessage =
        err.response?.data?.message ||
        'Something went wrong while submitting the form.'
      const fieldErrors = err.response?.data?.errors

      if (fieldErrors && typeof fieldErrors === 'object') {
        const messages = Object.values(fieldErrors)
          .flat()
          .filter((msg): msg is string => typeof msg === 'string')
        if (messages.length > 0) {
          messages.forEach((msg) => toast.error(msg))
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

  console.log(errors)

  const safeFetch = async <T,>(
    fn: (lang?: string) => Promise<T>,
    setter: React.Dispatch<React.SetStateAction<T>>,
    identifier?: string // Add an optional identifier
  ): Promise<void> => {
    try {
      const res = await fn()
      if (identifier === "getTags") { // Use the identifier instead of fn.name
        const formattedData = processTags(res as any)
        setter(formattedData as any)
      } else {
        setter(res)
      }
    } catch (error) {
      console.error(`Failed to fetch ${identifier || 'data'}:`, error)
    }
  }

  const fetchStagesForPipeline = async (pipelineId: number,) => {
    setIsStagesLoading(true)
    try {
      if (pipelineId) {
        const res = await getOpportunityStages(pipelineId, "all", i18n.language)
        setStages(res)
      }
    } catch (error) {
      console.error('Failed to fetch opportunity stages:', error)
    } finally {
      setIsStagesLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      const loadData = async () => {
        await Promise.allSettled([
          safeFetch(getPipelines.bind(null, i18n.language), setPipelines, i18n.language),
          safeFetch(getStatuses.bind(null, i18n.language), setStatuses, i18n.language),
          safeFetch(getIndustryTypes, setIndustryTypes, i18n.language),
          // safeFetch(getEmployees, setEmployees),
          // safeFetch(getSources, setSources),
        ])
      }
      loadData()
    }
  }, [open, i18n.language]) // Added open to dependency array

  useEffect(() => {
    // Only detect country if open to save resources? Or maybe fine to do once. 
    // User didn't specify country API. Keeping it separate or inside open check is safer.
    if (open) {
      const detectUserCountry = async () => {
        try {
          const resp = await fetch('https://ipinfo.io/json?token=168765ae763d56')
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
    }
  }, [open])

  useEffect(() => {
    if (statuses.length > 0) {
      const openStatus = statuses.find((s) => s.status.toLowerCase() === 'open')
      setSelectedStatus(
        openStatus ? openStatus.id.toString() : statuses[0].id.toString()
      )
    }
  }, [statuses])

  useEffect(() => {
    if (stageId) {
      setValue('opportunity_stage_id', stageId)
    }
    (async function () {
      if (type === 'column' && pipeline && pipeline.id !== 0) {
        await fetchStagesForPipeline(pipeline.id)
        setValue('pipline_id', pipeline.id)
      }
      setValue('opportunity_status_id', "1")
    })()
  }, [stageId, pipeline, open])

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        onOpenChange(open)
        if (!open) {
          resetForm()
        }
      }}
    >
      {permission.includes('opportunities.add') && (
        <DialogTrigger asChild>
          {type === 'column' ? (
            <CirclePlus className='h-5 w-5 cursor-pointer hover:scale-110' />
          ) : (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant='default'
                    size='icon'
                    onClick={() => onOpenChange(true)}
                    className={`bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] hover:shadow ${type === 'grid' ? 'w-auto' : ''} px-4`}
                  >
                    <CirclePlus className='h-4 w-4' />
                    {type === t("opportunity.add_opportunity.grid") ? t("opportunity.add_opportunity.add") : ''}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t("opportunity.header_add_opportunity")}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </DialogTrigger>
      )}

      <DialogContent className='w-[95vw] overflow-hidden rounded-2xl p-0 sm:w-[600px] md:w-[720px] lg:w-[960px] xl:w-[1040px] bg-white'>
        <FormProvider {...form}>
          <div className='grid h-[95vh] grid-rows-[auto,1fr,auto]'>
            <div className='px-6 pt-6 pb-2'>
              <DialogHeader className='items-start'>
                <DialogTitle className='text-base font-semibold sm:text-lg md:text-xl lg:text-2xl'>
                  {t("opportunity.header_opportunity")}
                </DialogTitle>
              </DialogHeader>
            </div>
            {loading && (
              <div className='bg-opacity-60 fixed inset-0 z-50 flex flex-col items-center justify-center rounded-2xl bg-white'>
                <div className='h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
                <p className='mt-2 text-sm text-gray-600'>
                  {t("opportunity.add_opportunity.submitting_data")}
                </p>
              </div>
            )}
            <div className='overflow-y-auto px-6'>
              <section className='py-2'>
                <h3 className='text-foreground mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
                  {industryType === 'homeBuilder'
                    ? t("contact.details.realtor_buyer_details")
                    : t("opportunity.add_opportunity.header_contact_details")}

                </h3>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <div className='space-y-2'>
                    <ContactSearch
                      label={
                        <Label className='mb-2'>
                          {t("opportunity.add_opportunity.label_primary")} {industryType === t("opportunity.add_opportunity.label_homeBuilder") ? t("opportunity.add_opportunity.label_buyer") : t("opportunity.add_opportunity.label_contact")} {t("opportunity.add_opportunity.label_name")}
                          <span className='text-red-500 translate-x-[-6px]'>*</span>
                        </Label>
                      }
                      value={formData.contact_id}
                      onValueChange={async (value) => {
                        setValue('contact_id', value)
                        try {
                          const contact = await getContactById(parseInt(value, 10))
                          const email = contact.email || ''
                          const phone = contact.phone_no || ''
                          
                          setValue('email', email)
                          setValue('phone_no', phone)
                          setValue('tags', contact?.tags?.map((t: any) => t.id) ?? [])
                          setValue('source_id', contact.source_detail?.id || '')
                          setValue('opportunity_source', contact.source_detail?.id || '')
                          
                          // Trigger validation for email and phone
                          validateField('email', email)
                          validateField('phone_no', phone)
                         
                        } catch (error) {
                          setValue('email', '')
                          setValue('phone_no', '')
                        }
                      }}
                      errorMessage={!formData.contact_id ? errors?.contact_id : ''}
                      allowAdd={true}
                    />

                    {/* <div className='relative'>
                    <Input
                      ref={contactInputRef}
                      placeholder='Search contact'
                      value={formData.contact_name}
                      onChange={(e) => handleContactNameChange(e.target.value)}
                      onFocus={handleContactInputFocus}
                      onBlur={handleContactInputBlur}
                      autoComplete='off'
                      className='w-full pr-20'
                    />

                    <div className='absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-1'>
                      {(formData.contact_name || formData.contact_id) && (
                        <button
                          type='button'
                          onClick={clearContactSelection}
                          className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                        >
                          <X className='h-4 w-4' />
                        </button>
                      )}
                      <button
                        type='button'
                        onClick={toggleContactDropdown}
                        className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${isContactDropdownOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </div>
                  </div> */}

                    {/* {isContactDropdownOpen && (
                    <div className='absolute z-50 max-h-40 w-full overflow-y-auto rounded border border-gray-300 bg-white shadow-lg'>
                      {contactSuggestions.length > 0 ? (
                        <>
                          {contactSuggestions.map((contactItem) => {
                            const fullName = `${contactItem.first_name} ${contactItem.last_name}`
                            const isSelected =
                              formData.contact_id === contactItem.id.toString()

                            return (
                              <div
                                key={contactItem.id}
                                onClick={() => handleSelectContact(contactItem)}
                                className={`cursor-pointer border-l-2 px-3 py-2 text-sm hover:bg-gray-100 ${isSelected
                                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                                  : 'border-transparent'
                                  }`}
                              >
                                {fullName}
                              </div>
                            )
                          })}

                          {formData.contact_name.trim() &&
                            !contactSuggestions.some(
                              (c) =>
                                `${c.first_name} ${c.last_name}`.toLowerCase() ===
                                formData.contact_name.toLowerCase()
                            ) && (
                              <></>
                              // <div className="px-3 py-2 text-sm text-gray-500 border-t border-gray-100 bg-gray-50">
                              //     Add new contact: "<span className="font-semibold text-gray-700">{formData.contact_name}</span>"
                              // </div>
                            )}
                        </>
                      ) : (
                        <div className='px-3 py-2 text-sm text-gray-500'>
                          {formData.contact_name.trim()
                            ? 'No contacts found'
                            : 'No contacts available'}
                        </div>
                      )}
                    </div>
                  )} */}

                    {errors.contact_name && (
                      <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.contact_name}
                      </p>
                    )}
                  </div>

                  <div className='space-y-2'>
                    <Label> {t("opportunity.add_opportunity.label_primary_email")} </Label>
                    {/* <Label>Primary Email</Label> */}
                    <Input
                      placeholder={t("opportunity.add_opportunity.placeholder_primary_email")}
                      value={formData.email}
                      // readOnly={true}
                      onChange={(e) => handleChange('email', e.target.value)}
                      className={`${errors.email ? 'border-destructive' : ''}`}
                    />
                    {errors.email && (
                      <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.email}
                      </p>
                    )}
                  </div>
                  <div className='space-y-2'>
                    <Label>{t("opportunity.add_opportunity.label_primary_phone_no")}</Label>
                    <PhoneInput
                      country={defaultCountry}
                      placeholder={t("opportunity.add_opportunity.placeholder_primary_phone_no")}
                      enableSearch
                      value={formData.phone_no}
                      onChange={(val) => handlePhoneChange(val)}
                      inputClass='bg-white border-2 border-gray-400 flex focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-within:ring-1 form-control items-center overflow-hidden ring-gray-400 rounded-md'
                      buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
                      dropdownClass='overflow-auto top-8'
                      containerClass='flex-1'
                      buttonStyle={{ border: 'none', background: 'transparent' }}
                    // disabled={true}
                    />
                    {errors.phone_no && (
                      <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.phone_no}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section className='py-6'>
                <h3 className='text-foreground mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
                  {t("opportunity.add_opportunity.header_opportunity_details")}
                </h3>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <div className='space-y-2'>
                    <Label>
                      {t("opportunity.add_opportunity.opportunity_name")}<span className='text-red-500 translate-x-[-6px]'>*</span>
                    </Label>
                    <Input
                      placeholder={t("opportunity.add_opportunity.placeholder_opportunity_name")}
                      value={formData.opportunity_name}
                      onChange={(e) =>
                        handleChange('opportunity_name', e.target.value)
                      }
                      className={errors.opportunity_name ? 'border-destructive' : ''}
                    />
                    {errors.opportunity_name && (
                      <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.opportunity_name}
                      </p>
                    )}
                  </div>

                  <div className='space-y-2 text-wrap'>
                    <Label>
                      {t("opportunity.add_opportunity.label_pipeline")}<span className='text-red-500 translate-x-[-6px]'>*</span>
                    </Label>
                    <SearchableSelect
                      value={formData?.pipline_id?.toString() || ''}
                      onValueChange={(val) => {
                        handleChange('pipline_id', val)
                        if (val) {
                          fetchStagesForPipeline(Number(val))
                        }
                      }}
                      onSearch={handlePipelineSearch}
                      searchResults={pipelineSearchResults}
                      isLoading={isSearchingPipelines}
                      options={(pipelines || []).map((p) => ({
                        label: truncate(p.name),
                        value: p.id.toString(),
                      }))}
                      placeholder={t("opportunity.add_opportunity.placeholder_pipeline")}
                      searchPlaceholder={t("common.search_pipeline")}
                      className={`w-full ${errors.pipline_id ? 'border-destructive' : ''}`}
                    />
                    {errors.pipline_id && (
                      <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.pipline_id}
                      </p>
                    )}
                  </div>

                  <div className='space-y-2'>
                    <>
                      <Label>
                        {t("opportunity.add_opportunity.label_stage")} <span className='text-red-500 translate-x-[-6px]'>*</span>
                      </Label>
                      <Select
                        onValueChange={(val) =>
                          handleChange('opportunity_stage_id', val)
                        }
                        value={formData.opportunity_stage_id || ''}
                      >
                        <SelectTrigger className={`w-full ${errors.opportunity_stage_id ? 'border-destructive' : ''}`}>
                          <SelectValue placeholder={t("opportunity.add_opportunity.placeholder_stage")} />
                        </SelectTrigger>
                        <SelectContent>
                          {isStagesLoading ? (
                            <div className='text-muted-foreground flex items-center justify-center px-4 py-2 text-sm'>
                              <div className='mr-2 h-5 w-5 animate-spin rounded-full border-b-2 border-gray-900'></div>
                              {t("opportunity.add_opportunity.load_stage")}
                            </div>
                          ) : stages.length > 0 ? (
                            stages.map((stage) => (
                              <SelectItem
                                key={stage.id}
                                value={stage.id.toString()}
                              >
                                {stage.name}
                              </SelectItem>
                            ))
                          ) : (
                            <div className='text-muted-foreground px-4 py-2 text-sm'>
                              {t("opportunity.add_opportunity.no_data_found")}
                            </div>
                          )}
                        </SelectContent>
                      </Select>
                      {errors.opportunity_stage_id && (
                        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                          <AlertCircle className='h-4 w-4' />
                          {errors.opportunity_stage_id}
                        </p>
                      )}
                    </>
                  </div>

                  <div className='space-y-2'>
                    <Label>  {t("opportunity.add_opportunity.label_status")} </Label>
                    <Select
                      value={selectedStatus}
                      onValueChange={(val) => {
                        setSelectedStatus(val)
                        handleChange('opportunity_status_id', val)
                      }}
                    >
                      <SelectTrigger className='w-full'>
                        <SelectValue placeholder={t("opportunity.add_opportunity.placeholder_status")} />
                      </SelectTrigger>
                      <SelectContent>
                        {statuses.length > 0 ? (
                          statuses.map((status) => (
                            <SelectItem
                              key={status.id}
                              value={status.id.toString()}
                            >
                              {status.status}
                            </SelectItem>
                          ))
                        ) : (
                          <div className='text-muted-foreground px-4 py-2 text-sm'>
                            {t("opportunity.add_opportunity.no_data_found")}

                          </div>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className='space-y-2'>
                    <Label>  {t("opportunity.add_opportunity.label_opportunity_amount")} </Label>
                    <Input
                      type='number'
                      step='0.01'
                      placeholder={t("opportunity.add_opportunity.placeholder_opportunity_amount")}
                      value={formData.opportunity_value}
                      // onChange={(e) => handleChange("opportunity_value", e.target.value)}
                      onKeyDown={(e) => {
                        if (["e", "E", "+", "-"].includes(e.key)) {
                          e.preventDefault();
                        }
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        handleChange(
                          'opportunity_value',
                          val === '' ? '' : String(Number(val))
                        )
                      }}
                    />
                  </div>

                  <div className='space-y-2'>
                    <TeamMemberSearch
                      label={
                        <Label>
                          {t("opportunity.add_opportunity.label_owner")}<span className='text-red-500 translate-x-[-6px]'>*</span>
                        </Label>
                      }
                      value={formData.owner_id}
                      onValueChange={(value) => {
                        handleChange('owner_id', value)
                      }}
                      errorMessage={!formData.owner_id ? errors.owner_id : ''}
                      placeholder={t("opportunity.add_opportunity.placeholder_owner")}
                    />
                    {/* {errors.owner_id && (
                    <p className='text-destructive flex items-center gap-1 text-sm'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.owner_id}
                    </p>
                  )} */}
                  </div>

                  <div className='space-y-2'>
                    <TeamMemberMultiSelect
                      label={t("opportunity.add_opportunity.label_followers")}
                      value={formData.followers ?? []}
                      onValueChange={(val) => {
                        handleChange('followers', val)
                      }}
                      className="bg-white"
                      placeholder={t("opportunity.add_opportunity.placeholder_followers")}
                    />
                  </div>

                  <div className='space-y-2' style={{ marginTop: "5px" }}>
                    <Label>{t("opportunity.add_opportunity.label_business_name")}</Label>
                    <Input
                      placeholder={t("opportunity.add_opportunity.placeholder_business_name")}
                      value={formData.business_name}
                      onChange={(e) =>
                        handleChange('business_name', e.target.value)
                      }
                    />
                  </div>

                  <div className='space-y-2' style={{ marginTop: "0px" }} >
                    <SourceSearch
                      label={
                        <Label className='mb-0'>
                          {t("opportunity.add_opportunity.label_source")}
                        </Label>
                      }
                      value={formData.source_id}
                      onValueChange={(value) => {
                        setValue('source_id', value)
                        setValue('opportunity_source', value || '')
                      }}
                      errorMessage={!formData.source_id ? errors?.source_id : ''}
                    />
                  </div>

                  <div className="space-y-2 z-10 tag-multi-select-dropdown">
                    <TagMultiSelect
                      label={
                        <Label>
                          {t("opportunity.add_opportunity.tags")}
                        </Label>}
                      value={form.watch("tags") ?? []}
                      onValueChange={(val) => {
                        const uniqueValues = Array.from(new Set(val));
                        form.setValue("tags", uniqueValues as any);
                      }}
                      className="bg-white"
                      placeholder={t("opportunity.add_opportunity.select_tags")}
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label> {t("opportunity.add_opportunity.label_industry_type")}</Label>

                    <Select
                      open={openSelect === "industry"}
                      onOpenChange={(isOpen) => setOpenSelect(isOpen ? "industry" : null)}
                      onValueChange={(val) => handleChange("industry_type_id", val)}
                    >
                      <SelectTrigger className='w-full'>
                        <SelectValue placeholder={t("opportunity.add_opportunity.placeholder_industry_type")} />
                      </SelectTrigger>

                      <SelectContent>
                        {industryTypes.length > 0 ? (
                          industryTypes.map((industry) => (
                            <SelectItem key={industry.id} value={industry.id.toString()}>
                              {industry.name}
                            </SelectItem>
                          ))
                        ) : (
                          <div className='text-muted-foreground px-4 py-2 text-sm'>
                            {t("opportunity.add_opportunity.industry_not_found")}
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                </div>
              </section>
            </div>

            <div className='bg-background sticky bottom-0 z-10 w-full border-t border-gray-200 px-6 py-4'>
              <div className='flex items-center justify-end gap-2'>
                <DialogClose asChild>
                  <Button
                    variant='outline'
                    className='border-gray-300 text-gray-700'
                  >
                    {t("common.cancel")}
                  </Button>
                </DialogClose>
                <Button
                  onClick={handleSubmit}
                  className='bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white'
                >
                  {loading ? (
                    <div className='flex items-center gap-2'>
                      <div className='h-4 w-4 animate-spin rounded-full border-b-2 border-white'></div>
                      {t("common.saving")}
                    </div>
                  ) : (
                    t("common.save")
                  )}
                </Button>
              </div>
            </div>
          </div>
        </FormProvider>
      </DialogContent>
    </Dialog>
  )
}