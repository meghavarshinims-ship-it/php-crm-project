'use client'

import { useEffect, useState } from 'react'
import * as z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from '@/lib/toast-utils'
import {
  getHomeDesignStatus,
  getPropertyCategory,
  getCommunities,
  getHomeDesignStories,
} from '@/api/Dropdown'
import {
  createHomeDesign,
  getHomeDesignById,
  updateHomeDesign,
} from '@/api/HomeDesign'
import { formatFloatValue } from '@/utils/numberFormat'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'

/* ------------------- Validation Schema ------------------- */
const schema = z
  .object({
    name: z
      .string()
      .min(1, 'Home Design Name is required')
      .refine(
        (val) => val.trim().length > 0,
        'Home Design Name cannot be empty or just spaces'
      )
      .refine(
        (val) => val.trim().length >= 2,
        'Home Design Name must be at least 2 characters'
      ),
    design_code: z
      .string()
      .regex(/^[a-zA-Z0-9]*$/, 'Only alphanumeric values allowed')
      .optional()
      .or(z.literal('')),
    product_type: z
      .string()
      .min(1, 'Property Type is required')
      .refine((val) => val.trim().length > 0, 'Property Type is required'),
    status_id: z
      .string()
      .min(1, 'Status is required')
      .refine((val) => val.trim().length > 0, 'Status is required'),
    square_footage: z
      .string()
      .regex(/^(?:\d{1,5}(?:\.\d{1,2})?)?$/, 'Invalid square footage')
      .optional()
      .or(z.literal('')),
    number_of_bedrooms: z
      .string()
      .regex(/^(?:\d{1,2}(?:\.5)?)?$/, 'Invalid bedrooms')
      .optional()
      .or(z.literal('')),
    number_of_bathrooms: z
      .string()
      .regex(/^(?:\d{1,2}(?:\.5)?)?$/, 'Invalid bathrooms')
      .optional()
      .or(z.literal('')),
    garage_capacity: z
      .string()
      .regex(/^(?:\d{1,2})?$/, 'Invalid garage capacity')
      .optional()
      .or(z.literal('')),
    home_design_story_id: z
      .string()
      .min(1, 'Stories is required')
      .refine((val) => val.trim().length > 0, 'Stories is required'),
    starting_price: z
      .string()
      .regex(/^(?:\d{1,7}(?:\.\d{1,2})?)?$/, 'Invalid starting price')
      .optional()
      .or(z.literal('')),
    end_price: z
      .string()
      .regex(/^(?:\d{1,7}(?:\.\d{1,2})?)?$/, 'Invalid end price')
      .optional()
      .or(z.literal('')),
    plan_description: z
      .string()
      .optional()
      .or(z.literal(''))
      .refine(
        (val) => !val || val.trim().length > 0,
        'Plan description cannot be just spaces'
      ),
    virtual_walkthrough: z
      .string()
      .url('Enter a valid URL')
      .optional()
      .or(z.literal(''))
      .refine(
        (val) => !val || val.trim().length > 0,
        'URL cannot be just spaces'
      ),
    video_url: z
      .string()
      .url('Enter a valid video URL')
      .optional()
      .or(z.literal(''))
      .refine(
        (val) => !val || val.trim().length > 0,
        'Video URL cannot be just spaces'
      ),
    communities: z
      .array(z.string().min(1, 'Community is required'))
      .min(1, 'At least one community must be selected'),
  })
  .superRefine((data, ctx) => {
    // Trim all string values for validation with proper null checks
    const trimmedData = {
      ...data,
      name: data.name.trim(),
      design_code: (data.design_code || '').trim(),
      plan_description: (data.plan_description || '').trim(),
      virtual_walkthrough: (data.virtual_walkthrough || '').trim(),
      video_url: (data.video_url || '').trim(),
    }

    const sq = parseFloat(trimmedData.square_footage || '0')
    if (trimmedData.square_footage && (sq < 0 || sq > 99999.99))
      ctx.addIssue({
        path: ['square_footage'],
        code: z.ZodIssueCode.custom,
        message: 'Square footage must be between 0 and 99999.99',
      })

    const beds = parseFloat(trimmedData.number_of_bedrooms || '0')
    if (trimmedData.number_of_bedrooms && (beds < 0 || beds > 99.5))
      ctx.addIssue({
        path: ['number_of_bedrooms'],
        code: z.ZodIssueCode.custom,
        message: 'Bedrooms must be between 0 and 99.5',
      })

    const baths = parseFloat(trimmedData.number_of_bathrooms || '0')
    if (trimmedData.number_of_bathrooms && (baths < 0 || baths > 99.5))
      ctx.addIssue({
        path: ['number_of_bathrooms'],
        code: z.ZodIssueCode.custom,
        message: 'Bathrooms must be between 0 and 99.5',
      })

    const garage = parseInt(trimmedData.garage_capacity || '0', 10)
    if (trimmedData.garage_capacity && (garage < 0 || garage > 99))
      ctx.addIssue({
        path: ['garage_capacity'],
        code: z.ZodIssueCode.custom,
        message: 'Garage capacity must be between 0 and 99',
      })

    const start = parseFloat(trimmedData.starting_price || '0')
    const end = parseFloat(trimmedData.end_price || '0')
    if (trimmedData.starting_price && (start < 0 || start > 9999999))
      ctx.addIssue({
        path: ['starting_price'],
        code: z.ZodIssueCode.custom,
        message: 'Starting price must be between 0 and 9,999,999',
      })
    if (trimmedData.end_price && (end < 0 || end > 9999999))
      ctx.addIssue({
        path: ['end_price'],
        code: z.ZodIssueCode.custom,
        message: 'End price must be between 0 and 9,999,999',
      })
    if (trimmedData.starting_price && trimmedData.end_price && end < start)
      ctx.addIssue({
        path: ['end_price'],
        code: z.ZodIssueCode.custom,
        message: 'End price must be greater than or equal to starting price',
      })
  })

type FormValues = z.infer<typeof schema>

/* ------------------- Input Components ------------------- */
interface InputWithLabelProps {
  label: string
  name: string
  type?: string
  placeholder?: string
  error?: string
  register: any
  readOnly?: boolean
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void
}

const InputWithLabel = ({
  label,
  name,
  type = 'text',
  placeholder,
  error,
  register,
  readOnly = false,
  onBlur,
}: InputWithLabelProps) => (
  <div className='space-y-2'>
    <Label htmlFor={name}>{label}</Label>
    <Input
      id={name}
      type={type}
      placeholder={placeholder || label}
      readOnly={readOnly}
      {...register(name, {
        onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
          if (onBlur) onBlur(e)
          // Auto-trim on blur
          const trimmedValue = e.target.value.trim()
          if (trimmedValue !== e.target.value) {
            e.target.value = trimmedValue
            // Trigger validation after trim
            setTimeout(() => {
              const event = new Event('input', { bubbles: true })
              e.target.dispatchEvent(event)
            }, 100)
          }
        },
      })}
    />
    {error && <p className='text-sm text-red-500'>{error}</p>}
  </div>
)

interface SelectWithLabelProps {
  label: string
  name: string
  options: Array<{ label: string; value: string }>
  placeholder?: string
  error?: string
  setValue: any
  value: string
  required?: boolean
}

const SelectWithLabel = ({
  label,
  name,
  options,
  placeholder,
  error,
  setValue,
  value,
  required = false,
}: SelectWithLabelProps) => (
  <div className='space-y-2'>
    <Label>
      {label}
      {required && <span className='ml-1 text-red-500'>*</span>}
    </Label>
    <Select
      value={value}
      onValueChange={(val: string) =>
        setValue(name, val, { shouldValidate: true })
      }
    >
      <SelectTrigger className='w-full mb-0'>
        <SelectValue placeholder={placeholder || `Select ${label}`} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
    {error && <p className='text-sm text-red-500'>{error}</p>}
  </div>
)

interface MultiSelectWithLabelProps {
  label: string
  name: string
  options: Array<{ label: string; value: string }>
  value: string[]
  setValue: any
  error?: string
  required?: boolean
}

const MultiSelectWithLabel = ({
  label,
  name,
  options,
  value,
  setValue,
  error,
  required = false,
}: MultiSelectWithLabelProps) => {
  const handleSelectChange = (selectedValue: string) => {
    const newValue = value.includes(selectedValue)
      ? value.filter((v: string) => v !== selectedValue)
      : [...value, selectedValue]
    setValue(name, newValue, { shouldValidate: true })
  }

  const removeCommunity = (val: string) => {
    setValue(
      name,
      value.filter((v: string) => v !== val),
      { shouldValidate: true }
    )
  }

  return (
    <div className='space-y-2'>
      <Label>
        {label}
        {required && <span className='ml-1 text-red-500'>*</span>}
      </Label>

      {value.length > 0 && (
        <div className='mb-2 flex flex-wrap gap-2'>
          {value.map((val: string) => {
            const opt = options.find((o) => o.value === val)
            return (
              <div
                key={val}
                className='flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-800'
              >
                {opt?.label}
                <button
                  type='button'
                  onClick={() => removeCommunity(val)}
                  className='ml-1 text-blue-600 hover:text-blue-800'
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
      )}

      <Select onValueChange={handleSelectChange}>
        <SelectTrigger className='w-full'>
          <SelectValue placeholder={`Select ${label}`} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              disabled={value.includes(opt.value)}
            >
              {opt.label} {value.includes(opt.value) && '✓'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className='text-sm text-red-500'>{error}</p>}
    </div>
  )
}

interface FileUploadWithLabelProps {
  label: string
  error?: string
  existingFile?: string
  onFileChange: (file: File | null) => void
  accept?: string
}

const FileUploadWithLabel = ({
  label,
  error,
  existingFile,
  onFileChange,
  accept = '.pdf',
}: FileUploadWithLabelProps) => {
  const [fileError, setFileError] = useState<string>('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setSelectedFile(file) // Always set the file to show the name
    setFileError('')

    if (file) {
      // Validate file type
      if (
        !file.type.includes('pdf') &&
        !file.name.toLowerCase().endsWith('.pdf')
      ) {
        setFileError('Only PDF files are allowed')
        onFileChange(null) // Don't pass invalid file to parent
        return
      }

      // Validate file size (optional: 10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        setFileError('File size must be less than 10MB')
        onFileChange(null) // Don't pass invalid file to parent
        return
      }

      onFileChange(file) // Pass valid file to parent
    } else {
      onFileChange(null)
    }
  }

  const removeFile = () => {
    setSelectedFile(null)
    setFileError('')
    onFileChange(null)
    // Reset the file input
    const fileInput = document.getElementById(
      'brochure-upload'
    ) as HTMLInputElement
    if (fileInput) fileInput.value = ''
  }

  return (
    <div className='space-y-2'>
      <Label htmlFor='brochure-upload'>{label}</Label>

      <div className='space-y-2'>
        <Input
          id='brochure-upload'
          type='file'
          accept={accept}
          onChange={handleFileChange}
          className='cursor-pointer'
        />

        {/* Show selected file even if invalid */}
        {selectedFile && (
          <div
            className={`flex items-center justify-between rounded border p-2 ${
              fileError
                ? 'border-red-200 bg-red-50'
                : 'border-green-200 bg-green-50'
            }`}
          >
            <div className='flex items-center space-x-2'>
              <span
                className={`text-sm ${
                  fileError ? 'text-red-800' : 'text-green-800'
                }`}
              >
                {selectedFile.name}
              </span>
              {!fileError && (
                <span className='text-xs text-green-600'>
                  ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                </span>
              )}
            </div>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={removeFile}
              className='text-red-600 hover:text-red-800'
            >
              Remove
            </Button>
          </div>
        )}

        {/* Existing file info */}
        {existingFile && !selectedFile && (
          <div className='flex items-center justify-between rounded border border-blue-200 bg-blue-50 p-2 w-fit gap-2'>
            <a
              href={existingFile}
              target='_blank'
              rel='noopener noreferrer'
              className='text-sm text-blue-600 hover:underline'
            >
            <svg xmlns="http://www.w3.org/2000/svg" id="Layer_1" height="20" viewBox="0 0 24 24" width="20" data-name="Layer 1"><path fill='#155dfc' d="m17 14a1 1 0 0 1 -1 1h-8a1 1 0 0 1 0-2h8a1 1 0 0 1 1 1zm-4 3h-5a1 1 0 0 0 0 2h5a1 1 0 0 0 0-2zm9-6.515v8.515a5.006 5.006 0 0 1 -5 5h-10a5.006 5.006 0 0 1 -5-5v-14a5.006 5.006 0 0 1 5-5h4.515a6.958 6.958 0 0 1 4.95 2.05l3.484 3.486a6.951 6.951 0 0 1 2.051 4.949zm-6.949-7.021a5.01 5.01 0 0 0 -1.051-.78v4.316a1 1 0 0 0 1 1h4.316a4.983 4.983 0 0 0 -.781-1.05zm4.949 7.021c0-.165-.032-.323-.047-.485h-4.953a3 3 0 0 1 -3-3v-4.953c-.162-.015-.321-.047-.485-.047h-4.515a3 3 0 0 0 -3 3v14a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3z"/></svg>
            </a>
            <span className='text-xs text-blue-600'>✓ Already uploaded</span>
          </div>
        )}

        {/* Error messages */}
        {fileError && <p className='text-sm text-red-500'>{fileError}</p>}
        {error && <p className='text-sm text-red-500'>{error}</p>}
      </div>
    </div>
  )
}

const generateDesignCode = (name: string) => {
  if (!name) return ''

  const cleanName = name.replace(/\s+/g, '') // remove spaces
  if (cleanName.length < 3) return '' // must be at least 3 chars

  const year = new Date().getFullYear().toString().slice(-2) // e.g. "25"
  const prefix = cleanName.slice(0, 2).toUpperCase() // first 2 chars
  const lastChar = cleanName.slice(-1).toUpperCase() // last char

  return `${prefix}${lastChar}${year}` // e.g. HOY254839
}

/* ------------------- Skeleton Loader ------------------- */
const AddHomeDesignSkeleton = () => (
  <Card className='w-full rounded-xl bg-white shadow-sm'>
    <CardContent className='space-y-6 p-6'>
      {[...Array(5)].map((_, i) => (
        <div key={i}>
          <Skeleton className='mb-2 h-6 w-48' />
          <Skeleton className='h-10 w-full rounded-md' />
        </div>
      ))}
      <div className='mt-4 flex justify-end'>
        <Skeleton className='h-10 w-24 rounded-md' />
        <Skeleton className='ml-4 h-10 w-24 rounded-md' />
      </div>
    </CardContent>
  </Card>
)

/* ------------------- Main Form ------------------- */
interface HomeDesignsFormProps {
  isEditMode?: boolean
  homeDesignId?: string
}

interface DropdownOption {
  id: number
  name: string
  title?: string
}

export default function HomeDesignsForm({
  isEditMode = false,
  homeDesignId = '',
}: HomeDesignsFormProps) {
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      design_code: '',
      product_type: '',
      status_id: '',
      square_footage: '',
      number_of_bedrooms: '',
      number_of_bathrooms: '',
      garage_capacity: '',
      home_design_story_id: '',
      starting_price: '',
      end_price: '',
      plan_description: '',
      virtual_walkthrough: '',
      video_url: '',
      communities: [],
    },
  })

  const watchedCommunities = watch('communities') || []
  const watchedStatus = watch('status_id')
  const watchedProduct = watch('product_type')
  const watchedStory = watch('home_design_story_id')
  const watchedName = watch('name')

  useEffect(() => {
    if (watchedName) {
      const newCode = generateDesignCode(watchedName.trim())
      setValue('design_code', newCode, { shouldValidate: true })
    }
  }, [watchedName, setValue])

  const [loadingStatic, setLoadingStatic] = useState(true)
  const [isLoadingData, setIsLoadingData] = useState(isEditMode)
  const [status, setStatus] = useState<DropdownOption[]>([])
  const [propertycategory, setPropertycategory] = useState<DropdownOption[]>([])
  const [communities, setCommunities] = useState<DropdownOption[]>([])
  const [story, setStory] = useState<DropdownOption[]>([])
  const [brochureFile, setBrochureFile] = useState<File | null>(null)
  const [existingBrochure, setExistingBrochure] = useState('')
  const [brochureError, setBrochureError] = useState('')

  const resetForm = () => navigate({ to: `/${identifier}/home-designs` })

  /* ------------------- Load Static Data ------------------- */
  useEffect(() => {
    async function fetchData() {
      try {
        const [statusData, propertyData, communityData, storyData] =
          await Promise.all([
            getHomeDesignStatus(),
            getPropertyCategory(),
            getCommunities(),
            getHomeDesignStories(),
          ])
        setStatus(statusData as DropdownOption[])
        setPropertycategory(propertyData as DropdownOption[])
        setCommunities(communityData as DropdownOption[])
        setStory(storyData as DropdownOption[])
      } catch {
        toast.error('Failed to load static data', { duration: 3000 })
      } finally {
        setLoadingStatic(false)
      }
    }
    fetchData()
  }, [])

  /* ------------------- Load Edit Mode Data ------------------- */
  useEffect(() => {
    if (!isEditMode || !homeDesignId) return

    const loadHomeDesignData = async () => {
      try {
        setIsLoadingData(true)
        const numericId = parseInt(homeDesignId, 10)
        if (isNaN(numericId)) throw new Error('Invalid home design ID')

        const res = await getHomeDesignById(numericId)
        const data = res.data

        // Trim values when setting with proper null checks
        setValue('name', (data.name || '').trim())
        setValue('design_code', (data.design_code || '').trim())
        setValue('product_type', data.product_type?.toString() || '')
        setValue('status_id', data.status?.id?.toString() || '')
        setValue('square_footage', formatFloatValue(data.square_footage))
        setValue(
          'number_of_bedrooms',
          formatFloatValue(data.number_of_bedrooms)
        )
        setValue(
          'number_of_bathrooms',
          formatFloatValue(data.number_of_bathrooms)
        )
        setValue('garage_capacity', formatFloatValue(data.garage_capacity))
        setValue(
          'home_design_story_id',
          data.homeDesignStory?.id?.toString() || ''
        )
        setValue('starting_price', data.starting_price?.toString() || '')
        setValue('end_price', data.end_price?.toString() || '')
        setValue('plan_description', (data.plan_description || '').trim())
        setValue('virtual_walkthrough', (data.virtual_walkthrough || '').trim())
        setValue('video_url', (data.video_url || '').trim())

        setValue(
          'communities',
          ((data.communities as DropdownOption[]) || []).map(
            (c: DropdownOption) => c.id.toString()
          )
        )

        setExistingBrochure(data.brochure || '')
      } catch (error) {
        toast.error('Failed to load home design data', { duration: 3000 })
        console.error(error)
      } finally {
        setIsLoadingData(false)
      }
    }

    loadHomeDesignData()
  }, [isEditMode, homeDesignId, setValue])

  const handleBrochureChange = (file: File | null) => {
    setBrochureFile(file)
    setBrochureError('')
  }

  /* ------------------- Submit Handler ------------------- */
  const onSubmit = async (data: FormValues) => {
    // Trim all string values before submission with proper null checks
    const trimmedData = {
      ...data,
      name: data.name.trim(),
      design_code: (data.design_code || '').trim(),
      plan_description: (data.plan_description || '').trim(),
      virtual_walkthrough: (data.virtual_walkthrough || '').trim(),
      video_url: (data.video_url || '').trim(),
    }

    const isValid = await trigger()
    if (!isValid) {
      toast.error('Please fix validation errors', { duration: 3000 })
      return
    }

    try {
      const formData = new FormData()

      Object.entries(trimmedData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (key === 'communities' && Array.isArray(value)) {
            formData.append('communities', JSON.stringify(value))
          } else {
            formData.append(key, String(value))
          }
        }
      })

      if (brochureFile) {
        formData.append('brochure', brochureFile)
      }

      if (isEditMode && homeDesignId) {
        formData.append('_method', 'PUT')
        await updateHomeDesign(parseInt(homeDesignId, 10), formData)
      } else {
        await createHomeDesign(formData)
      }

      toast.success(
        `Home Design ${isEditMode ? 'updated' : 'created'} successfully!`,
        { duration: 3000 }
      )
      setTimeout(() => resetForm(), 1500)
    } catch (err: any) {
      let msg = `Failed to ${isEditMode ? 'update' : 'create'} Home Design`
      if (err.response?.data?.message) msg = err.response.data.message
      toast.error(msg, { duration: 3000 })
      console.error(err)
    }
  }

  if (loadingStatic || isLoadingData) return <AddHomeDesignSkeleton />

  /* ------------------- Options ------------------- */
  const statusOptions = status.map((s) => ({
    label: s.name,
    value: s.id.toString(),
  }))
  const propertyOptions = propertycategory.map((p) => ({
    label: p.name,
    value: p.id.toString(),
  }))
  const communityOptions = communities.map((c) => ({
    label: c.name,
    value: c.id.toString(),
  }))
  const storyOptions = story.map((s) => ({
    label: s.title || s.name,
    value: s.id.toString(),
  }))

  /* ------------------- Render Form ------------------- */
  return (
    <form onSubmit={handleSubmit(onSubmit)} className='w-full space-y-8'>
      {/* Basic Info */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        <InputWithLabel
          label='Home Design Name'
          name='name'
          register={register}
          error={errors.name?.message}
        />
        <InputWithLabel
          label='Design Code / ID'
          name='design_code'
          register={register}
          error={errors.design_code?.message}
          readOnly={true}
        />
        <SelectWithLabel
          label='Property Type'
          name='product_type'
          value={watchedProduct}
          options={propertyOptions}
          setValue={setValue}
          error={errors.product_type?.message}
          required
        />
        <SelectWithLabel
          label='Status'
          name='status_id'
          options={statusOptions}
          setValue={setValue}
          value={watchedStatus}
          error={errors.status_id?.message}
          required
        />
        <InputWithLabel
          label='Square Footage'
          name='square_footage'
          register={register}
          error={errors.square_footage?.message}
        />
        <InputWithLabel
          label='Bedrooms'
          name='number_of_bedrooms'
          register={register}
          error={errors.number_of_bedrooms?.message}
        />
        <InputWithLabel
          label='Bathrooms'
          name='number_of_bathrooms'
          register={register}
          error={errors.number_of_bathrooms?.message}
        />
        <InputWithLabel
          label='Garage Capacity'
          name='garage_capacity'
          register={register}
          error={errors.garage_capacity?.message}
        />
        <SelectWithLabel
          label='Stories'
          name='home_design_story_id'
          options={storyOptions}
          setValue={setValue}
          value={watchedStory}
          error={errors.home_design_story_id?.message}
          required
        />
        <InputWithLabel
          label='Starting Price'
          name='starting_price'
          register={register}
          error={errors.starting_price?.message}
        />
        <InputWithLabel
          label='End Price'
          name='end_price'
          register={register}
          error={errors.end_price?.message}
        />

         <div>
          <Label className='mb-2'>Plan Description</Label>
          <Textarea
            {...register('plan_description', {
              onBlur: (e: React.FocusEvent<HTMLTextAreaElement>) => {
                // Auto-trim on blur
                const trimmedValue = e.target.value.trim()
                if (trimmedValue !== e.target.value) {
                  e.target.value = trimmedValue
                  setTimeout(() => {
                    const event = new Event('input', { bubbles: true })
                    e.target.dispatchEvent(event)
                  }, 100)
                }
              },
            })}
            placeholder='Enter description...'
          />
          {errors.plan_description && (
            <p className='text-sm text-red-500'>
              {errors.plan_description.message}
            </p>
          )}
        </div>
         <FileUploadWithLabel
          label='Brochure Upload (PDF only)'
          error={brochureError}
          existingFile={existingBrochure}
          onFileChange={handleBrochureChange}
          accept='.pdf'
        />
        <InputWithLabel
          label='Video URL'
          name='video_url'
          register={register}
          error={errors.video_url?.message}
        />
        <InputWithLabel
          label='Virtual Walkthrough URL'
          name='virtual_walkthrough'
          register={register}
          error={errors.virtual_walkthrough?.message}
        />
         <div>
        <MultiSelectWithLabel
          label='Communities Available In'
          name='communities'
          options={communityOptions}
          value={watchedCommunities}
          setValue={setValue}
          error={errors.communities?.message}
          required
        />
      </div>
      </div>
      {/* Actions */}
      <div className='flex justify-end gap-4'>
        <Button type='button' variant='outline' onClick={resetForm}>
          Cancel
        </Button>
        <Button type='submit' disabled={isSubmitting}>
          {isSubmitting
            ? isEditMode
              ? 'Updating...'
              : 'Submitting...'
            : isEditMode
              ? 'Update'
              : 'Submit'}
        </Button>
      </div>
    </form>
  )
}
