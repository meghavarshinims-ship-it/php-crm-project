import { useEffect, useState } from 'react'
import { AxiosError } from 'axios'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertCircle, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import {
  createOpportunity,
  getContact,
  getIndustryTypes,
  getOpportunityStages,
  getPipelines,
  getSources,
  getStatuses,
} from '@/api/Opportunity'
import { getTags } from '@/api/contact'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { usePermissionStore } from '@/stores/permissionStore'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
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
import { CustomPhoneInput } from '../components/OpportunitiesTable/AddOpportunityDialog'
import { useQueryClient } from '@tanstack/react-query'
import { SourceSelect } from '../components/OpportunitiesTable/SourceSelect'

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

interface Contact {
  id: number
  first_name: string
  last_name: string
  tags: Tag[]
}
type IndustryType = {
  id: number
  name: string
}

export function AddOpportunity({ pipeline, stageId }: any) {
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const [sources, setSources] = useState<any[]>([])
  const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([])
  const [formData, setFormData] = useState({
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
  })

  const resetForm = () => {
    setFormData({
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
    })
    setErrors({})
  }

  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [stages, setStages] = useState<Stage[]>([])
  const [statuses, setStatuses] = useState<Status[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [contact, setContact] = useState<Contact[]>([])
  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const [loading, setLoading] = useState(false)
  const selectedPipeline = useOpportunitiesStore(
    (state) => state.selectedPipeline
  )
  const industryType = usePermissionStore((state) => state.industryType)
  const queryClient = useQueryClient()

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
    setFormData((prev) => ({ ...prev, phone_no: value }))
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

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear error when user starts typing/selecting
    if (value.trim()) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const validateRequiredFields = (): boolean => {
    let isValid = true
    const newErrors: { [key: string]: string } = {}

    // Validate contact_id
    if (!formData.contact_id.trim()) {
      newErrors.contact_id = `Primary ${industryType === 'homeBuilder' ? 'Buyer' : 'Contact'} Name is required.`
      isValid = false
    }

    // Validate opportunity_name
    if (!formData.opportunity_name.trim()) {
      newErrors.opportunity_name = 'Opportunity name is required.'
      isValid = false
    }

    // Validate pipline_id
    if (!formData.pipline_id.trim()) {
      newErrors.pipline_id = 'Pipeline is required.'
      isValid = false
    }

    // Validate opportunity_stage_id
    if (!formData.opportunity_stage_id.trim()) {
      newErrors.opportunity_stage_id = 'Stage is required.'
      isValid = false
    }

    // Validate owner_id
    if (!formData.owner_id.trim()) {
      newErrors.owner_id = 'Owner is required.'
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
      toast.success('Opportunity added successfully', { duration: 3000 })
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
    setter: React.Dispatch<React.SetStateAction<T>>
  ) => {
    try {
      const res = await fn()
      setter(res)
    } catch (error) {
      console.error(`Failed to fetch ${fn.name}:`, error)
    }
  }

  const fetchStagesForPipeline = async (pipelineId: number) => {
    try {
      const res = await getOpportunityStages(pipelineId)
      setStages(res)
    } catch (error) {
      console.error('Failed to fetch opportunity stages:', error)
    }
  }

  useEffect(() => {
    Promise.all([
      safeFetch(getPipelines, setPipelines),
      safeFetch(getStatuses, setStatuses),
      safeFetch(getTags, setTags),
      safeFetch(getContact, setContact),
      safeFetch(getSources, setSources),
      safeFetch(getIndustryTypes, setIndustryTypes),
    ])

    if (selectedPipeline) {
      fetchStagesForPipeline(selectedPipeline)
      setFormData((prev) => ({ ...prev, pipline_id: selectedPipeline }))
    }
  }, [])

  useEffect(() => {
    if (stageId) {
      setFormData((prev) => ({ ...prev, opportunity_stage_id: stageId }))
    }
    ; (async function () {
      if (pipeline && pipeline.id !== 0) {
        await fetchStagesForPipeline(pipeline.id)
        setFormData((prev) => ({ ...prev, pipline_id: pipeline.id }))
      } else if (selectedPipeline) {
        await fetchStagesForPipeline(selectedPipeline)
        setFormData((prev) => ({
          ...prev,
          pipline_id: selectedPipeline.toString(),
        }))
      }
    })()
  }, [stageId, pipeline])

  return (
    <div className='w-full overflow-hidden rounded-2xl bg-white p-0'>
      <div className='grid h-[calc(100vh-100px)] grid-rows-[auto,1fr,auto]'>
        {loading && (
          <div className='bg-opacity-60 fixed inset-0 z-50 flex flex-col items-center justify-center rounded-2xl bg-white'>
            <div className='h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
            <p className='mt-2 text-sm text-gray-600'>
              Submitting Opportunity data...
            </p>
          </div>
        )}
        <div className='overflow-y-auto px-6'>
          <section className='py-2'>
            <h3 className='text-foreground mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
              {industryType === 'homeBuilder'
                ? 'Buyer Details'
                : 'Contact Details'}
            </h3>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <div className='space-y-2'>
                <ContactSearch
                  label={
                    <span className="text-sm text-gray-700 font-bold">
                      Primary {industryType === 'homeBuilder' ? 'Buyer' : 'Contact'} Name
                      <span className="text-red-500">*</span>
                    </span>
                  }
                  value={formData.contact_id}
                  onValueChange={(value) => {
                    if (value !== '') {
                      const selectedContact: any = contact.find(
                        (c: any) => c.id === Number(value)
                      )
                      if (selectedContact) {
                        setFormData((prev) => ({
                          ...prev,
                          contact_id: selectedContact.id.toString(),
                          contact_name: `${selectedContact.first_name} ${selectedContact.last_name}`,
                          phone_no: selectedContact.phone_no
                            ? formatPhoneNumber(selectedContact.phone_no)
                            : '',
                          email: selectedContact.email,
                          tags: selectedContact.tags.map((t: any) => t.id),
                        }))
                        // Clear error when contact is selected
                        setErrors((prev) => ({ ...prev, contact_id: '' }))
                      }
                    } else {
                      setFormData((prev) => ({
                        ...prev,
                        contact_id: '',
                        contact_name: '',
                        phone_no: '',
                        email: '',
                        tags: [],
                      }))
                    }
                  }}
                  errorMessage={errors.contact_id}
                />
                {/* {errors.contact_id && (
                  <p className='text-destructive mt-1 flex items-center gap-1 text-sm'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.contact_id}
                  </p>
                )} */}
              </div>

              <div className='space-y-2'>
                <Label>Primary Email<span className="text-red-500 ml-[-5px]">*</span></Label>
                <Input
                  placeholder='Enter Primary Email'
                  value={formData.email}
                  readOnly={true}
                  onChange={(e) => handleChange('email', e.target.value)}
                  className={`${!formData.email && errors.email ? 'border-destructive' : ''}`}
                />
                {errors.email && (
                  <p className='text-destructive mt-1 flex items-center gap-1 text-sm'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.email}
                  </p>
                )}
              </div>
              <CustomPhoneInput
                label='Primary Phone No'
                placeholder='Enter Primary Phone No'
                value={formData.phone_no}
                onChange={handlePhoneChange}
                onCountryCodeChange={(code: string) => {
                  setFormData((prev) => ({ ...prev, phone_country_code: code }))
                }}
                error={errors.phone_no}
              />
            </div>
          </section>

          <section className='py-6'>
            <h3 className='text-foreground mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
              Opportunity Details
            </h3>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <div className='space-y-2'>
                <Label>
                  Opportunity Name<span className='text-red-500 translate-x-[-6px]'>*</span>
                </Label>
                <Input
                  placeholder='Enter Opportunity Name'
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
                <Label>Pipeline<span className='text-red-500 translate-x-[-6px]'>*</span></Label>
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
                    <SelectValue placeholder='Select Pipeline' />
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
                          No data found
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
                <Label>Stage<span className='text-red-500 translate-x-[-6px]'>*</span></Label>
                <Select
                  onValueChange={(val) =>
                    handleChange('opportunity_stage_id', val)
                  }
                  value={formData.opportunity_stage_id || ''}
                >
                  <SelectTrigger className={`w-full ${errors.opportunity_stage_id ? 'border-destructive' : ''}`}>
                    <SelectValue placeholder='Select Stage' />
                  </SelectTrigger>
                  <SelectContent>
                    {stages.length > 0 ? (
                      stages.map((stage) => (
                        <SelectItem key={stage.id} value={stage.id.toString()}>
                          {stage.name}
                        </SelectItem>
                      ))
                    ) : (
                      <div className='text-muted-foreground px-4 py-2 text-sm'>
                        No data found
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
                <Label>Status</Label>
                <Select
                  onValueChange={(val) =>
                    handleChange('opportunity_status_id', val)
                  }
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='Select Status' />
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
                        No data found
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label>Opportunity Amount</Label>
                <Input
                  type='number'
                  step='0.01'
                  placeholder='Enter Opportunity Amount'
                  value={formData.opportunity_value}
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
                      Owner<span className='text-red-500 translate-x-[-6px]'>*</span>
                    </Label>
                  }
                  value={formData.owner_id}
                  onValueChange={(val) => handleChange('owner_id', val)}
                  placeholder='Select Owner'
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
                  label="Follower"
                  value={formData.followers ?? []}
                  onValueChange={(val) => setFormData((prev) => ({
                    ...prev,
                    followers: val,
                  }))}
                  className="bg-white"
                  placeholder='Select Followers'
                />
              </div>

              <div className='space-y-2'>
                <Label>Business Name</Label>
                <Input
                  placeholder='Enter Business Name'
                  value={formData.business_name}
                  onChange={(e) =>
                    handleChange('business_name', e.target.value)
                  }
                />
              </div>

              <div className='space-y-2'>
                <SourceSelect
                  onChange={(e) => handleChange('opportunity_source', e)}
                  sources={sources}
                  value={formData.opportunity_source}
                  setValue={(val: any) =>
                    setFormData((prev) => ({ ...prev, source_id: val }))
                  }
                  onSourceAdd={() => {
                    safeFetch(getSources, setSources)
                  }}
                />
              </div>

              <div className='space-y-2'>
                <Label>Tags</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type='button'
                      variant='outline'
                      className='w-full justify-between bg-white border border-gray-400 ring-gray-400'
                    >
                      {formData.tags.length === 0 ? (
                        <span className='text-slate-500'>Select Tags</span>
                      ) : formData.tags.length === 1 ? (
                        tags.find((tag) => tag.id === formData.tags[0])?.name
                      ) : (
                        `${formData.tags.length} selected`
                      )}
                      <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                    </Button>
                  </PopoverTrigger>

                  <PopoverContent
                    align='start'
                    sideOffset={4}
                    style={{ width: 'var(--radix-popover-trigger-width)' }}
                    className='max-h-[200px] overflow-y-auto p-0'
                  >
                    {tags.length === 0 ? (
                      <div className='p-2 text-center text-sm text-gray-500'>
                        No tags found
                      </div>
                    ) : (
                      <div className='flex flex-col gap-2'>
                        {tags.map((tag) => {
                          const isSelected = formData.tags.includes(tag.id)

                          const toggleTag = () => {
                            setFormData((prev) => ({
                              ...prev,
                              tags: isSelected
                                ? prev.tags.filter((id) => id !== tag.id)
                                : [...prev.tags, tag.id],
                            }))
                          }

                          return (
                            <label
                              key={tag.id}
                              className='flex cursor-pointer items-center space-x-2'
                            >
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={toggleTag}
                                className='h-5 w-5 border border-gray-300'
                              />
                              <span className='text-sm'>{tag.name}</span>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </PopoverContent>
                </Popover>
              </div>
              <div className='space-y-2'>
                <Label>Industry Type</Label>
                <Select
                  onValueChange={(val) =>
                    handleChange('industry_type_id', val)
                  }
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='Select Industry Type' />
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
                        No industry type found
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
            Cancel
          </Button>
          <Button
            className=' bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
            onClick={handleSubmit}
          >
            Submit
          </Button>
        </div>
      </div>
    </div>
  )
}