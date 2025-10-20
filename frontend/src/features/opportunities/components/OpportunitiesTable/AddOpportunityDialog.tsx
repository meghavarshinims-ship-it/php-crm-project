import { useEffect, useState } from 'react'
import { AxiosError } from 'axios'
import { AlertCircle, ChevronDown, CirclePlus } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { toast } from 'sonner'
import {
  createOpportunity,
  getContact,
  getIndustryTypes,
  getOpportunityStages,
  getPipelines,
  getStatuses,
  getSources,
} from '@/api/Opportunity'
import { getTags } from '@/api/contact'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { usePermissionStore } from '@/stores/permissionStore'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog'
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
import { SourceSelect } from './SourceSelect'
import { ContactSearch } from '@/components/searchable-dropdowns/contact-search'
import { TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'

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

interface Contact {
  id: number
  first_name: string
  last_name: string
  tags: Tag[]
  // Add more fields as needed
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

  return (
    <div className='space-y-2'>
      <Label>{label}</Label>
      <div className=''>
        <PhoneInput
          country='in'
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
          inputClass='flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300'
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

export function AddOpportunityDialog({
  type,
  pipeline,
  stageId,
  open,
  onOpenChange,
}: any) {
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
    source_id: '',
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
      followers: [],
      business_name: '',
      opportunity_source: '',
      tags: [] as number[],
      industry_type_id: '',
      source_id: '',
    })
    setErrors({})
  }

  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [stages, setStages] = useState<Stage[]>([])
  const [statuses, setStatuses] = useState<Status[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([])
  const [sources, setSources] = useState<any[]>([])

  const [contact, setContact] = useState<Contact[]>([])
  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const [loading, setLoading] = useState(false)
  const isAnyThingChangedInOpportunities = useOpportunitiesStore(
    (state) => state.isAnyThingChangedInOpportunities
  )
  const setIsAnyThingChangedInOpportunities = useOpportunitiesStore(
    (state) => state.setIsAnyThingChangedInOpportunities
  )
  const [isStagesLoading, setIsStagesLoading] = useState(false)
  const selectedPipeline = useOpportunitiesStore(
    (state) => state.selectedPipeline
  )
  const industryType = usePermissionStore((state) => state.industryType)
  const permission = usePermissionStore((state) => state.permissions)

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
  const validate = (field: string, value: string) => {
    let error = ''
    if (field === 'phone_no') {
      if (!value) error = 'Phone number is required.'
      // else if (value.length < 10) error = "Phone number is too short.";
    }
    setErrors((prev) => ({ ...prev, [field]: error }))
    return error === ''
  }

  const handlePhoneChange = (value: string) => {
    // const formatted = formatPhoneNumber(value);
    setFormData((prev) => ({ ...prev, phone_no: value }))
    const digits = value.replace(/\D/g, '')
    validateField('phone_no', digits)
    validate('phone_no', digits)
  }

  const validateField = (field: string, value: string) => {
    let error = ''

    if (field === 'contact_name') {
      if (!value.trim()) error = 'Primary contact name is required.'
    }

    if (field === 'email') {
      if (!value.trim()) {
        error = 'Email is required.'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        error = 'Enter a valid email.'
      }
    }

    if (field === 'opportunity_stage_id') {
      if (!value.trim()) error = 'Stage name is required.'
    }
    if (field === 'pipline_id') {
      if (!String(value).trim()) error = 'Pipeline name is required.';
    }
    if (field === 'owner_id') {
      if (!value.trim()) error = 'Owner name is required.'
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
      if (!value.trim()) error = 'Opportunity name is required.'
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
    const cleanValue = handleInputTrim(value)

    setFormData((prev) => ({ ...prev, [field]: value }))
    validateField(field, cleanValue)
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
      setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities)
      toast.success('Opportunity added successfully', { duration: 3000 })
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

  const safeFetch = async <T,>(
    fn: () => Promise<T>,
    setter: React.Dispatch<React.SetStateAction<T>>
  ): Promise<void> => {
    try {
      const res = await fn()
      setter(res)
    } catch (error) {
      console.error(`Failed to fetch ${fn.name}:`, error)
    }
  }

  const fetchStagesForPipeline = async (pipelineId: number) => {
    setIsStagesLoading(true)
    try {
      if (pipelineId) {
        const res = await getOpportunityStages(pipelineId)
        setStages(res)
      }
    } catch (error) {
      console.error('Failed to fetch opportunity stages:', error)
    } finally {
      setIsStagesLoading(false)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      await Promise.allSettled([
        safeFetch(getPipelines, setPipelines),
        safeFetch(getStatuses, setStatuses),
        safeFetch(getTags, setTags),
        safeFetch(getIndustryTypes, setIndustryTypes),
        safeFetch(getContact, setContact),
        safeFetch(getSources, setSources),
      ])
    }

    loadData()
  }, [])

  useEffect(() => {
    if (statuses.length > 0) {
      const openStatus = statuses.find(
        (s) => s.status.toLowerCase() === "open"
      )
      setSelectedStatus(
        openStatus ? openStatus.id.toString() : statuses[0].id.toString()
      )
    }
  }, [statuses])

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
            <Button
              variant='default'
              size='icon'
              onClick={() => onOpenChange(true)}
              className={`bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] hover:shadow ${type === 'grid' ? 'w-auto' : ''} px-4`}
            >
              <CirclePlus className='h-4 w-4' />
              {type === 'grid' ? 'Add Opportunity' : ''}
            </Button>
          )}
        </DialogTrigger>
      )}

      <DialogContent className='w-[95vw] overflow-hidden rounded-2xl p-0 sm:w-[600px] md:w-[720px] lg:w-[960px] xl:w-[1040px]'>
        <div className='grid h-[95vh] grid-rows-[auto,1fr,auto]'>
          <div className='px-6 pt-6 pb-2'>
            <DialogHeader className='items-start'>
              <DialogTitle className='text-base font-semibold sm:text-lg md:text-xl lg:text-2xl'>
                Add Opportunity
              </DialogTitle>
            </DialogHeader>
          </div>
          {loading && (
            <div className='bg-opacity-60 fixed inset-0 z-50 flex flex-col items-center justify-center rounded-2xl bg-white'>
              <div className='h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
              <p className='mt-2 text-sm text-gray-600'>
                Submitting contact data...
              </p>
            </div>
          )}
          <div className='overflow-y-auto px-6'>
            <section className='py-2'>
              <h3 className='text-foreground mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
                {industryType === 'homeBuilder' ? 'Buyer Details' : 'Contact Details'}
              </h3>
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                <div className='space-y-2'>
                  <ContactSearch
                    label={`Primary ${industryType === 'homeBuilder' ? 'Buyer' : 'Contact'} Name`}
                    value={formData.contact_id}
                    onValueChange={(value) => {
                      if (value !== '') {
                        const selectedContact: any = contact.find((c: any) => c.id === Number(value))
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
                </div>

                <div className='space-y-2'>
                  <Label>Primary Email</Label>
                  <Input
                    placeholder='Enter Primary Email'
                    value={formData.email}
                    readOnly={true}
                    onChange={(e) => handleChange('email', e.target.value)}
                  />
                  {errors.email && (
                    <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.email}
                    </p>
                  )}
                </div>
                <CustomPhoneInput
                  label='Primary Phone No'
                  placeholder='Enter Primary Phone No'
                  value={formData.phone_no}
                  readOnly={true}
                  onChange={handlePhoneChange}
                  onCountryCodeChange={(code: string) =>
                    setFormData((prev) => ({
                      ...prev,
                      phone_country_code: code,
                    }))
                  }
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
                    Opportunity Name<span className='text-red-500'>*</span>
                  </Label>
                  <Input
                    placeholder='Enter Opportunity Name'
                    value={formData.opportunity_name}
                    onChange={(e) =>
                      handleChange('opportunity_name', e.target.value)
                    }
                  />
                  {errors.opportunity_name && (
                    <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.opportunity_name}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <Label>
                    Pipeline<span className='text-red-500'>*</span>
                  </Label>
                  <Select
                    onValueChange={(val) => {
                      handleChange('pipline_id', val)
                      if (val) {
                        fetchStagesForPipeline(Number(val))
                        // setFormData((prev) => ({ ...prev, stage: "" }));
                      }
                      // fetchStagesForPipeline(Number(val));
                    }}
                    //  value={selectedPipeline?.toString() || ""}
                    value={formData?.pipline_id?.toString() || ''}
                  >
                    <SelectTrigger className='w-full'>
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
                  <>
                    <Label>
                      Stage<span className='text-red-500'>*</span>
                    </Label>
                    <Select
                      onValueChange={(val) =>
                        handleChange('opportunity_stage_id', val)
                      }
                      value={formData.opportunity_stage_id || ''}
                    >
                      <SelectTrigger className='w-full'>
                        <SelectValue placeholder='Select Stage' />
                      </SelectTrigger>
                      <SelectContent>
                        {isStagesLoading ? (
                          <div className='text-muted-foreground flex items-center justify-center px-4 py-2 text-sm'>
                            <div className='mr-2 h-5 w-5 animate-spin rounded-full border-b-2 border-gray-900'></div>
                            Loading stages...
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
                  </>
                </div>

                <div className='space-y-2'>
                  <Label>Status</Label>
                  <Select
                    value={selectedStatus}
                    onValueChange={(val) => {
                      setSelectedStatus(val)
                      handleChange('opportunity_status_id', val)
                    }}
                  >
                    <SelectTrigger className='w-full'>
                      <SelectValue placeholder='Select Status' />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.length > 0 ? (
                        statuses.map((status) => (
                          <SelectItem key={status.id} value={status.id.toString()}>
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
                  <Label>Value</Label>
                  <Input
                    type='number'
                    step='0.01'
                    placeholder='Enter Value'
                    value={formData.opportunity_value}
                    // onChange={(e) => handleChange("opportunity_value", e.target.value)}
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
                    label='Owner'
                    value={formData.owner_id}
                    onValueChange={(val) => handleChange('owner_id', val)}
                  />
                  {errors.owner_id && (
                    <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.owner_id}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <TeamMemberSearch
                    label='Followers'
                    value={formData.follower_id}
                    onValueChange={(val) => handleChange('follower_id', val)}
                    isMultiSelect={true}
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
                  {/* <Label>Source</Label>
                                    <Input
                                        placeholder="Enter Source"
                                        value={formData.opportunity_source}
                                        onChange={(e) => handleChange("opportunity_source", e.target.value)}
                                    /> */}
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
                        className='w-full justify-between'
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
                      className='max-h-[200px] overflow-y-auto'
                    >
                      {tags.length === 0 ? (
                        <div className='text-muted-foreground px-4 py-2 text-sm'>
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
                          No data found
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>
          </div>

          <div className='bg-background flex w-full flex-col justify-end gap-2 px-6 py-2 sm:flex-row'>
            <DialogClose asChild>
              <Button
                variant='outline'
                className='h-[48px] w-[155px]'
                onClick={resetForm}
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              className='h-[48px] w-[155px] bg-[var(--crm-btn-color)]'
              onClick={handleSubmit}
            >
              Create
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
