'use client'

import { useEffect, useState } from 'react'
import * as z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  getStatus,
  getPropertyCategory,
  getCommunities,
  getHomeDesignStories,
} from '@/api/Dropdown'
import { createHomeDesign } from '@/api/HomeDesign'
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

const schema = z.object({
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
    .regex(/^\d*\.?\d*$/, 'Square Footage must be a valid number')
    .optional()
    .or(z.literal('')),
  number_of_bedrooms: z
    .string()
    .regex(/^\d*\.?\d*$/, 'Bedrooms must be a valid number')
    .optional()
    .or(z.literal('')),
  number_of_bathrooms: z
    .string()
    .regex(/^\d*\.?\d*$/, 'Bathrooms must be a valid number')
    .optional()
    .or(z.literal('')),
  garage_capacity: z
    .string()
    .regex(/^\d*$/, 'Garage must be a valid number')
    .optional()
    .or(z.literal('')),
  home_design_story_id: z.string().min(1, 'Stories is required'),
  starting_price: z.string().optional().or(z.literal('')),
  end_price: z.string().optional().or(z.literal('')),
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
  communities: z.string().min(1, 'Community is required'),
})
type FormValues = z.infer<typeof schema>
// Reusable Input component
const InputWithLabel = ({
  label,
  name,
  type = 'text',
  placeholder,
  error,
  register,
}: {
  label: string
  name: string
  type?: string
  placeholder?: string
  error?: string
  register: any
}) => (
  <div className='space-y-2'>
    <Label htmlFor={name}>{label}</Label>
    <Input
      id={name}
      type={type}
      placeholder={placeholder || label}
      {...register(name)}
      className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
    />
    {error && <p className='text-sm text-red-500'>{error}</p>}
  </div>
)
// Reusable Select component
const SelectWithLabel = ({
  label,
  name,
  options,
  placeholder,
  error,
  setValue,
  required = false,
}: {
  label: string
  name: string
  options: { label: string; value: string }[]
  placeholder?: string
  error?: string
  setValue: any
  required?: boolean
}) => (
  <div className='space-y-2'>
    <Label>
      {label}
      {required && <span className='ml-1 text-red-500'>*</span>}
    </Label>
    <Select
      onValueChange={(val) => setValue(name, val, { shouldValidate: true })}
    >
      <SelectTrigger className='w-full'>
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
// Skeleton loader
function AddHomeDesignSkeleton() {
  return (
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
}
export default function HomeDesign() {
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
      communities: '',
    },
  })
  // File states
  const [brochureFile, setBrochureFile] = useState<File | null>(null)
  const [galleryFiles, setGalleryFiles] = useState<File[]>([])
  const [status, setStatus] = useState<{ id: number; status: string }[]>([])
  const [propertycategory, setPropertycategory] = useState<
    { id: number; name: string }[]
  >([])
  const [communities, setCommunities] = useState<
    { id: number; name: string }[]
  >([])
  const [story, setStory] = useState<{ id: number; title: string }[]>([])
  const [loadingStatic, setLoadingStatic] = useState(true)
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
      } catch (err) {
        toast.error('Failed to load static data')
      } finally {
        setLoadingStatic(false)
      }
    }
    fetchData()
  }, [])
  const onSubmit = async (data: FormValues) => {
    const isValid = await trigger()
    if (!isValid) {
      toast.error('Please fix validation errors before submitting')
      return
    }
    try {
      const formData = new FormData()
      // Append all non-file fields
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          formData.append(key, String(value))
        }
      })
      // Append brochure
      if (brochureFile) formData.append('brochure', brochureFile)
      // Append gallery
      galleryFiles.forEach((file) => formData.append('image_gallery[]', file))
      const res = await createHomeDesign(formData)
      toast.success('Home Design created successfully!')
      setBrochureFile(null)
      setGalleryFiles([])
    } catch (err: any) {
      toast.error('Failed to create Home Design')
      console.error(err)
    }
  }
  const statusOptions = status.map((s) => ({
    label: s.status,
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
    label: s.title,
    value: s.id.toString(),
  }))
  if (loadingStatic) return <AddHomeDesignSkeleton />
  return (
    <form onSubmit={handleSubmit(onSubmit)} className='w-full space-y-8'>
      {/* Basic Info */}
      <div className='space-y-6'>
        <h3 className='text-md font-semibold text-[#111322]'>
          Basic Information
        </h3>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
          <InputWithLabel
            label='Home Design Name'
            name='name'
            error={errors.name?.message}
            register={register}
          />
          <InputWithLabel
            label='Design Code / ID'
            name='design_code'
            error={errors.design_code?.message}
            register={register}
          />
          <SelectWithLabel
            label='Property Type'
            name='product_type'
            options={propertyOptions}
            error={errors.product_type?.message}
            setValue={setValue}
            required
          />
          <SelectWithLabel
            label='Status'
            name='status_id'
            options={statusOptions}
            error={errors.status_id?.message}
            setValue={setValue}
            required
          />
        </div>
      </div>
      {/* Specs */}
      <div className='space-y-6'>
        <h3 className='text-md font-semibold text-[#111322]'>
          Dimensions & Specs
        </h3>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
          <InputWithLabel
            label='Square Footage'
            name='square_footage'
            error={errors.square_footage?.message}
            register={register}
          />
          <InputWithLabel
            label='Bedrooms'
            name='number_of_bedrooms'
            error={errors.number_of_bedrooms?.message}
            register={register}
          />
          <InputWithLabel
            label='Bathrooms'
            name='number_of_bathrooms'
            error={errors.number_of_bathrooms?.message}
            register={register}
          />
          <InputWithLabel
            label='Garage Capacity'
            name='garage_capacity'
            error={errors.garage_capacity?.message}
            register={register}
          />
          <SelectWithLabel
            label='Stories'
            name='home_design_story_id'
            options={storyOptions}
            error={errors.home_design_story_id?.message}
            setValue={setValue}
            required
          />
        </div>
      </div>
      {/* Marketing & Media */}
      <div className='space-y-6'>
        <h3 className='text-md font-semibold text-[#111322]'>
          Marketing & Media
        </h3>
        <div className='space-y-2'>
          <Label>Plan Description</Label>
          <Textarea
            {...register('plan_description')}
            placeholder='Enter description...'
            className='w-full'
          />
        </div>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
          <div className='space-y-2'>
            <Label>Brochure Upload (PDF only)</Label>
            <Input
              type='file'
              accept='.pdf'
              onChange={(e) => setBrochureFile(e.target.files?.[0] || null)}
            />
          </div>
          <div className='space-y-2'>
            <Label>Image Gallery</Label>
            <Input
              type='file'
              accept='image/*'
              multiple
              onChange={(e) =>
                setGalleryFiles(
                  e.target.files ? Array.from(e.target.files) : []
                )
              }
            />
          </div>
          <InputWithLabel
            label='Virtual Walkthrough URL'
            name='virtual_walkthrough'
            error={errors.virtual_walkthrough?.message}
            register={register}
          />
          <InputWithLabel
            label='Video URL'
            name='video_url'
            error={errors.video_url?.message}
            register={register}
          />
        </div>
      </div>
      {/* Communities */}
      <div className='space-y-6'>
        <h3 className='text-md font-semibold text-[#111322]'>Availability</h3>
        <SelectWithLabel
          label='Communities Available In'
          name='communities'
          options={communityOptions}
          error={errors.communities?.message}
          setValue={setValue}
          required
        />
      </div>
      {/* Actions */}
      <div className='flex justify-end gap-4'>
        <Button type='button' variant='outline'>
          Cancel
        </Button>
        <Button type='submit' disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : 'Submit'}
        </Button>
      </div>
    </form>
  )
}
