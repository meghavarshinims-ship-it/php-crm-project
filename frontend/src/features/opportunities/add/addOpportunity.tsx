import { useEffect, useState } from 'react'
import { AxiosError } from 'axios'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import {
  createOpportunity,
  getIndustryTypes,
  getOpportunityStages,
  getPipelines,
  getStatuses,
} from '@/api/Opportunity'
import { getContactById } from '@/api/contact'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { usePermissionStore } from '@/stores/permissionStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ContactSearch } from '@/components/searchable-dropdowns/contact-search'
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import { useQueryClient } from '@tanstack/react-query'
import { FormProvider, useForm } from 'react-hook-form'
import PhoneInput from 'react-phone-input-2'
import { SourceSearch } from '@/components/searchable-dropdowns/source-search'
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

type Tag = {
  id: number
  name: string
}

type IndustryType = {
  id: number
  name: string
}

export const processTags = (tags: Tag[]) =>
  tags.map((tag) => ({
    label: tag.name,
    value: tag.id,
  }))

export function AddOpportunity({ pipeline, stageId }: any) {
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([])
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
      phone_country_code: '',
    }
  })

  const { watch, setValue, reset } = form
  const formData = watch()

  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [stages, setStages] = useState<Stage[]>([])
  const [isStageLoading, setIsStageLoading] = useState(false)
  const [statuses, setStatuses] = useState<Status[]>([])
  // const [tags, setTags] = useState<Tag[]>([])
  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const [loading, setLoading] = useState(false)
  const [defaultCountry, setDefaultCountry] = useState<string>('in')

  const selectedPipeline = useOpportunitiesStore(
    (state) => state.selectedPipeline
  )
  const industryType = usePermissionStore((state) => state.industryType)
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation();

  const resetForm = () => {
    reset()
    setErrors({})
  }

  // const fetchTags = async () => {
  //   const data = await getTags()
  //   const formattedData = processTags(data)
  //   setTags(formattedData as any)
  // }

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

  const handlePhoneChange = (value: string) => {
    setValue('phone_no', value)
    const digits = value.replace(/\D/g, '')
    validateField('phone_no', digits)
  }

  const validateField = (field: string, value: string) => {
    let error = ''

    if (field === 'contact_id') {
      if (!value.trim()) {
        error = `Primary ${industryType === 'homeBuilder' ? 'Buyer' : 'Contact'} Name is required.`
      }
    }

    if (field === 'email') {
      if (!value.trim()) {
        error = 'Primary email is required.'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        error = 'Enter a valid email.'
      }
    }

    if (field === 'opportunity_name') {
      if (!value.trim()) error = 'Opportunity name is required.'
    }

    if (field === 'pipline_id') {
      if (!value.trim()) error = 'Pipeline is required.'
    }

    if (field === 'opportunity_stage_id') {
      if (!value.trim()) error = 'Stage is required.'
    }

    if (field === 'owner_id') {
      if (!value.trim()) error = 'Owner is required.'
    }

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
    }
  }

  const validateRequiredFields = (): boolean => {
    let isValid = true
    const newErrors: { [key: string]: string } = {}

    // Validate contact_id
    if (!formData.contact_id.trim()) {
      newErrors.contact_id = `${t("opportunity.add_opportunity.label_primary")} ${industryType === t("opportunity.add_opportunity.label_homeBuilder") ? t("opportunity.add_opportunity.label_buyer") : t("opportunity.add_opportunity.label_contact")} ${t("opportunity.add_opportunity.name_required")}`;
      isValid = false
    }

    // Validate opportunity_name
    if (!formData.opportunity_name.trim()) {
      newErrors.opportunity_name = t("opportunity.add_opportunity.opportunity_required")
      isValid = false
    }

    // Validate pipline_id
    if (!formData.pipline_id.trim()) {
      newErrors.pipline_id = t("opportunity.add_opportunity.pipeline_required")
      isValid = false
    }

    // Validate opportunity_stage_id
    if (!formData.opportunity_stage_id.trim()) {
      newErrors.opportunity_stage_id = t("opportunity.add_opportunity.stage_required")
      isValid = false
    }

    // Validate owner_id
    if (!formData.owner_id.trim()) {
      newErrors.owner_id = t("opportunity.add_opportunity.owner_required")
      isValid = false
    }

    // Validate email
    if (!formData.email.trim()) {
      newErrors.email = t("opportunity.add_opportunity.email_required")
      isValid = false
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Enter a valid email.'
      isValid = false
    }

    setErrors(newErrors)
    return isValid
  }

  const handleSubmit = async () => {
    // Validate required fields
    if (!validateRequiredFields()) {
      // toast.error('Please fill in all required fields.')
      return
    }

    setLoading(true)

    try {
      const formattedPhoneNo = formData.phone_no
        ? formatPhoneNumber(formData.phone_no)
        : ''
      const dataToSend = Object.entries({
        ...formData,
        phone_no: formattedPhoneNo,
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
      toast.success(t("opportunity.add_opportunity.opportunity_added_successfully"), { duration: 3000 })
      resetForm()
      navigate({ to: `/${identifier}/opportunities` })
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['opportunities-kanban'] });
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

  const safeFetch = async <T,>(
    fn: () => Promise<T>,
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

  // const fetchStagesForPipeline = async (pipelineId: number) => {
  //   try {
  //     const res = await getOpportunityStages(pipelineId)
  //     setStages(res)
  //   } catch (error) {
  //     console.error('Failed to fetch opportunity stages:', error)
  //   }
  // }
  const fetchStagesForPipeline = async (pipelineId: number) => {
    try {
      setIsStageLoading(true)
      setStages([]) // clear old stages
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
    Promise.all([
      safeFetch(getPipelines.bind(null, {}, i18n.language), setPipelines),
      safeFetch(getStatuses.bind(null, i18n.language), setStatuses),
      // safeFetch(getTags.bind(null, {}, i18n.language), setTags, "getTags"),
      // safeFetch(getContact, setContact),
      // safeFetch(getSources, setSources),
      safeFetch(getIndustryTypes.bind(null, i18n.language), setIndustryTypes),
    ])

    if (selectedPipeline) {
      fetchStagesForPipeline(selectedPipeline)
      setValue('pipline_id', selectedPipeline)
    }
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
  }, [i18n.language])

  useEffect(() => {
    if (stageId) {
      setValue('opportunity_stage_id', stageId)
    }
    ; (async function () {
      if (pipeline && pipeline.id !== 0) {
        await fetchStagesForPipeline(pipeline.id)
        setValue('pipline_id', pipeline.id)
      } else if (selectedPipeline) {
        await fetchStagesForPipeline(selectedPipeline)
        setValue('pipline_id', selectedPipeline.toString())
      }
      setValue('opportunity_status_id', '1')
    })()
  }, [stageId, pipeline, i18n.language])


  return (
    <FormProvider {...form}>
      <div className='w-full overflow-hidden rounded-2xl bg-white p-0'>
        <div className='grid h-[calc(100vh-100px)] grid-rows-[auto,1fr,auto]'>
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
                        setValue('email', contact.email || '')
                        setValue('phone_no', contact.phone_no || '')
                        setValue('tags', contact?.tags?.map((t: any) => t.id) ?? [])
                        setValue('opportunity_source', contact.source_detail?.id || '')
                      } catch (error) {
                        setValue('email', '')
                        setValue('phone_no', '')
                      }
                    }}
                    errorMessage={!formData.contact_id ? errors?.contact_id : ''}
                    allowAdd={true}
                  />
                  {/* {errors.contact_id && (
                  <p className='text-destructive mt-1 flex items-center gap-1 text-sm'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.contact_id}
                  </p>
                )} */}
                </div>

                <div className='space-y-2'>
                  <Label>{t("opportunity.add_opportunity.label_primary_email")}<span className="text-red-500 ml-[-5px]">*</span></Label>
                  {/* <Label>Primary Email</Label> */}
                  <Input
                    placeholder={t("opportunity.add_opportunity.placeholder_primary_email")}
                    value={formData.email}
                    // readOnly={true}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className={`${!formData.email && errors.email ? 'border-destructive' : ''}`}
                  />
                  {!formData.email && errors.email && (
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
                    placeholder={t("opportunity.add_opportunity. placeholder_primary_phone_no")}
                    enableSearch
                    value={formData.phone_no}
                    onChange={(val) => handlePhoneChange(val)}
                    inputClass='flex items-center border-2 border-gray-400 ring-gray-400 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90'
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

                <div className='space-y-2'>
                  <Label> {t("opportunity.add_opportunity.label_pipeline")}<span className='text-red-500 translate-x-[-6px]'>*</span></Label>
                  <Select
                    onValueChange={(val) => {
                      handleChange('pipline_id', val)
                      if (val) {
                        fetchStagesForPipeline(Number(val))
                      }
                    }}
                    value={
                      formData.pipline_id
                        ? formData.pipline_id.toString()
                        : selectedPipeline.toString() || ''
                    }
                  >
                    <SelectTrigger className={`w-full ${errors.pipline_id ? 'border-destructive' : ''}`}>
                      <SelectValue placeholder={t("opportunity.add_opportunity.placeholder_pipeline")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {pipelines.length > 0 ? (
                          pipelines.map((pipeline) => (
                            <SelectItem
                              key={pipeline.id}
                              value={pipeline.id.toString()}
                            >
                              {pipeline.name}
                            </SelectItem>
                          ))
                        ) : (
                          <div className='text-muted-foreground px-4 py-2 text-sm'>
                            {t("opportunity.add_opportunity.no_data_found")}
                          </div>
                        )}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {errors.pipline_id && (
                    <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.pipline_id}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <Label> {t("opportunity.add_opportunity.label_stage")}<span className='text-red-500 translate-x-[-6px]'>*</span></Label>
                  <Select
                    //disabled={isStageLoading}
                    onValueChange={(val) =>
                      handleChange('opportunity_stage_id', val)
                    }
                    value={formData.opportunity_stage_id || ''}
                  >
                    <SelectTrigger className={`w-full ${errors.opportunity_stage_id ? 'border-destructive' : ''}`}>
                      <SelectValue placeholder={t("opportunity.add_opportunity.placeholder_stage")} />
                    </SelectTrigger>
                    <SelectContent>
                      {isStageLoading ? (
                        /* 🔄 Loader */
                        <div className="flex items-center justify-center py-4">
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
                          <span className="ml-2 text-sm text-muted-foreground">
                            Loading...
                          </span>
                        </div>
                      ) : stages.length > 0 ? (
                        stages.map((stage) => (
                          <SelectItem key={stage.id} value={stage.id.toString()}>
                            {stage.name}
                          </SelectItem>
                        ))
                      ) : (
                        <div className="text-muted-foreground px-4 py-2 text-sm">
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
                </div>

                <div className='space-y-2'>
                  <Label> {t("opportunity.add_opportunity.label_status")} </Label>
                  <Select
                    onValueChange={(val) =>
                      handleChange('opportunity_status_id', val)
                    }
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
                  <Label>{t("opportunity.add_opportunity.label_opportunity_amount")}</Label>
                  <Input
                    type='number'
                    step='0.01'
                    placeholder={t("opportunity.add_opportunity.placeholder_opportunity_amount")}
                    value={formData.opportunity_value}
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
                    onValueChange={(val) => handleChange('owner_id', val)}
                    placeholder={t("opportunity.add_opportunity.placeholder_owner")}
                    errorMessage={errors.owner_id}
                  />
                  {/* {errors.owner_id && (
                  <p className='text-destructive flex items-center gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.owner_id}
                  </p>
                )} */}
                </div>

                <div className='space-y-2'>
                  {/* <TeamMemberSearch
                  label='Followers'
                  value={formData.follower_id}
                  onValueChange={(val) => handleChange('follower_id', val)}
                  placeholder='Select Followers'
                /> */}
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

                <div className='space-y-2'>
                  <SourceSearch
                    label={
                      <Label className='mb-2'>
                        {t("opportunity.add_opportunity.label_source")}
                      </Label>
                    }
                    value={formData.opportunity_source}
                    onValueChange={(value) => {
                      setValue('opportunity_source', value)
                    }}
                    errorMessage={!formData.opportunity_source ? errors?.opportunity_source : ''}
                  />
                </div>

                <div className='space-y-2'>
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
                    onValueChange={(val) =>
                      handleChange('industry_type_id', val)
                    }
                  >
                    <SelectTrigger className='w-full'>
                      <SelectValue placeholder={t("opportunity.add_opportunity.placeholder_industry_type")} />
                    </SelectTrigger>
                    <SelectContent>
                      {industryTypes.length > 0 ? (
                        industryTypes.map((industry) => (
                          <SelectItem
                            key={industry.id}
                            value={industry.id.toString()}
                          >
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

          <div className='bg-white flex w-full flex-col justify-end gap-2 px-6 py-2 sm:flex-row'>
            <Button
              variant='outline'
              className=''
              onClick={() => {
                resetForm()
                navigate({ to: `/${identifier}/opportunities` })
              }}
            >
              {t("common.cancel")}
            </Button>
            <Button
              className=' bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
              onClick={handleSubmit}
            >
              {t("common.submit")}
            </Button>
          </div>
        </div>
      </div>
    </FormProvider>
  )
}