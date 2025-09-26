'use client'

import { useEffect, useState } from 'react'
import * as z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import {
  getStatus,
  getPropertyCategory,
  getCommunities,
  getHomeDesignStories,
} from '@/api/Dropdown'
import {
  createHomeDesign,
  getHomeDesignById,
  updateHomeDesign,
} from '@/api/HomeDesign'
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
    name: z.string().min(1, 'Home Design Name is required'),
    design_code: z
      .string()
      .regex(/^[a-zA-Z0-9]*$/, 'Only alphanumeric values allowed')
      .optional()
      .or(z.literal('')),
    product_type: z.string().min(1, 'Property Type is required'),
    status_id: z.string().min(1, 'Status is required'),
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
    home_design_story_id: z.string().min(1, 'Stories is required'),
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
    plan_description: z.string().optional().or(z.literal('')),
    virtual_walkthrough: z
      .string()
      .url('Enter a valid URL')
      .optional()
      .or(z.literal('')),
    video_url: z
      .string()
      .url('Enter a valid video URL')
      .optional()
      .or(z.literal('')),
    communities: z
      .array(z.string().min(1, 'Community is required'))
      .min(1, 'At least one community must be selected'),
  })
  .superRefine((data, ctx) => {
    const sq = parseFloat(data.square_footage || '0')
    if (data.square_footage && (sq < 0 || sq > 99999.99))
      ctx.addIssue({
        path: ['square_footage'],
        code: z.ZodIssueCode.custom,
        message: 'Invalid',
      })

    const beds = parseFloat(data.number_of_bedrooms || '0')
    if (data.number_of_bedrooms && (beds < 0 || beds > 99.5))
      ctx.addIssue({
        path: ['number_of_bedrooms'],
        code: z.ZodIssueCode.custom,
        message: 'Invalid',
      })

    const baths = parseFloat(data.number_of_bathrooms || '0')
    if (data.number_of_bathrooms && (baths < 0 || baths > 99.5))
      ctx.addIssue({
        path: ['number_of_bathrooms'],
        code: z.ZodIssueCode.custom,
        message: 'Invalid',
      })

    const garage = parseInt(data.garage_capacity || '0', 10)
    if (data.garage_capacity && (garage < 0 || garage > 99))
      ctx.addIssue({
        path: ['garage_capacity'],
        code: z.ZodIssueCode.custom,
        message: 'Invalid',
      })

    const start = parseFloat(data.starting_price || '0')
    const end = parseFloat(data.end_price || '0')
    if (data.starting_price && (start < 0 || start > 9999999))
      ctx.addIssue({
        path: ['starting_price'],
        code: z.ZodIssueCode.custom,
        message: 'Invalid',
      })
    if (data.end_price && (end < 0 || end > 9999999))
      ctx.addIssue({
        path: ['end_price'],
        code: z.ZodIssueCode.custom,
        message: 'Invalid',
      })
    if (data.starting_price && data.end_price && end < start)
      ctx.addIssue({
        path: ['end_price'],
        code: z.ZodIssueCode.custom,
        message: 'End price must be >= Starting price',
      })
  })

type FormValues = z.infer<typeof schema>

/* ------------------- Input Components ------------------- */
const InputWithLabel = ({
  label,
  name,
  type = 'text',
  placeholder,
  error,
  register,
  readOnly = false,
}: any) => (
  <div className='space-y-2'>
    <Label htmlFor={name}>{label}</Label>
    <Input
      id={name}
      type={type}
      placeholder={placeholder || label}
      readOnly={readOnly}
      {...register(name)}
    />
    {error && <p className='text-sm text-red-500'>{error}</p>}
  </div>
)

const SelectWithLabel = ({
  label,
  name,
  options,
  placeholder,
  error,
  setValue,
  value,
  required = false,
}: any) => (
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
      <SelectTrigger className='w-full'>
        <SelectValue placeholder={placeholder || `Select ${label}`} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option: any) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
    {error && <p className='text-sm text-red-500'>{error}</p>}
  </div>
)

const MultiSelectWithLabel = ({
  label,
  name,
  options,
  value,
  setValue,
  error,
  required = false,
}: any) => {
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
            const opt = options.find((o: any) => o.value === val)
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
          {options.map((opt: any) => (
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
export default function HomeDesignsForm({
  isEditMode = false,
  homeDesignId = '',
}: {
  isEditMode?: boolean
  homeDesignId?: string
}) {
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  function formatFloatValue(value?: number) {
    if (value === undefined || value === null) return ''

    // Convert to string with max 2 decimals without rounding up
    const truncated = Math.floor(value * 100) / 100 // truncate to 2 decimals
    let str = truncated.toString()

    // Remove trailing ".0" or ".00"
    if (str.includes('.') && str.endsWith('0')) {
      str = str.replace(/\.?0+$/, '') // removes trailing zeros after decimal
    }

    return str
  }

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
      const newCode = generateDesignCode(watchedName)
      setValue('design_code', newCode, { shouldValidate: true })
    }
  }, [watchedName, setValue])

  const [loadingStatic, setLoadingStatic] = useState(true)
  const [isLoadingData, setIsLoadingData] = useState(isEditMode)
  const [status, setStatus] = useState([])
  const [propertycategory, setPropertycategory] = useState([])
  const [communities, setCommunities] = useState([])
  const [story, setStory] = useState([])
  const [brochureFile, setBrochureFile] = useState<File | null>(null)
  const [existingBrochure, setExistingBrochure] = useState('')

  const resetForm = () => navigate({ to: `/${identifier}/home-designs` })

  /* ------------------- Load Static Data ------------------- */
  useEffect(() => {
    async function fetchData() {
      try {
        const [statusData, propertyData, communityData, storyData] =
          await Promise.all([
            getStatus(),
            getPropertyCategory(),
            getCommunities(),
            getHomeDesignStories(),
          ])
        setStatus(statusData)
        setPropertycategory(propertyData)
        setCommunities(communityData)
        setStory(storyData)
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

        setValue('name', data.name || '')
        setValue('design_code', data.design_code || '')
        setValue('product_type', data.product_type?.toString() || '')
        setValue('status_id', data.status?.id?.toString() || '') // ✅ nested object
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
        ) // ✅ nested object
        setValue('starting_price', data.starting_price?.toString() || '')
        setValue('end_price', data.end_price?.toString() || '')
        setValue('plan_description', data.plan_description || '')
        setValue('virtual_walkthrough', data.virtual_walkthrough || '')
        setValue('video_url', data.video_url || '')

        setValue(
          'communities',
          (data.communities || []).map((c: any) => c.id.toString())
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

  /* ------------------- Submit Handler ------------------- */
  const onSubmit = async (data: FormValues) => {
    const isValid = await trigger()
    if (!isValid) return toast.error('Please fix validation errors')

    try {
      const formData = new FormData()

      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (key === 'communities' && Array.isArray(value)) {
            // Send as JSON string
            formData.append('communities', JSON.stringify(value))
          } else {
            formData.append(key, String(value))
          }
        }
      })
      if (brochureFile) formData.append('brochure', brochureFile)

      if (isEditMode && homeDesignId) {
        formData.append('_method', 'PUT')
        await updateHomeDesign(parseInt(homeDesignId, 10), formData)
      } else {
        await createHomeDesign(formData)
      }

      toast.success(
        `Home Design ${isEditMode ? 'updated' : 'created'} successfully!`
      )
      /*  setTimeout(() => resetForm(), 1500) */
    } catch (err: any) {
      let msg = `Failed to ${isEditMode ? 'update' : 'create'} Home Design`
      if (err.response?.data?.message) msg = err.response.data.message
      toast.error(msg)
      console.error(err)
    }
  }

  if (loadingStatic || isLoadingData) return <AddHomeDesignSkeleton />

  /* ------------------- Options ------------------- */
  const statusOptions = status.map((s: any) => ({
    label: s.status,
    value: s.id.toString(),
  }))
  const propertyOptions = propertycategory.map((p: any) => ({
    label: p.name,
    value: p.id.toString(),
  }))
  const communityOptions = communities.map((c: any) => ({
    label: c.name,
    value: c.id.toString(),
  }))
  const storyOptions = story.map((s: any) => ({
    label: s.title,
    value: s.id.toString(),
  }))

  /* ------------------- Render Form ------------------- */
  return (
    <form onSubmit={handleSubmit(onSubmit)} className='w-full space-y-8'>
      {/* Basic Info */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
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
      </div>

      {/* Dimensions & Specs */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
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
      </div>

      {/* Pricing */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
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
      </div>

      {/* Media */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
        <div>
          <Label className='mb-2'>Plan Description</Label>
          <Textarea
            {...register('plan_description')}
            placeholder='Enter description...'
          />
        </div>
        <div>
          <Label className='mb-2'>Brochure Upload (PDF only)</Label>
          <Input
            type='file'
            accept='.pdf'
            onChange={(e) => setBrochureFile(e.target.files?.[0] || null)}
          />
          {existingBrochure && (
            <a
              href={existingBrochure}
              target='_blank'
              className='text-blue-600 hover:underline'
            >
              View Existing Brochure
            </a>
          )}
        </div>
      </div>

      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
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
      </div>

      {/* Communities */}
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
