'use client'

import { useEffect, useState } from 'react'
import * as z from 'zod'
import { useForm,Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from '@/lib/toast-utils'
import {
  getHomeDesignStatus,
  getCommunities,
  getHomeDesignStories,
 // getHomeDesignSeries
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
import MultiSelect from '@/components/multi-select'
import { ReactNode } from "react";
import { AlertCircle } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { X } from 'lucide-react'
import { deleteVideo } from '@/api/Community'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"

/* ------------------- Validation Schema ------------------- */
const schema = z
  .object({
    
name: z
  .string()
  .min(1, 'Home design name is required')
  .max(50, 'Home design name must be less than 50 characters')
.regex(
  /^[A-Za-z0-9\s'-]+$/,
  'Home design name can only contain letters, numbers, spaces, hyphens, and apostrophes'
)
  .refine(
    (val) => val.trim().length > 0,
    'Home design name cannot be empty or just spaces'
  )
  .refine(
    (val) => val.trim().length >= 3,
    'Home design name must be at least 3 characters'
  ),


    design_code: z
      .string()
     // .regex(/^[a-zA-Z0-9]*$/, 'Only alphanumeric values allowed')
      .optional(),

    status_id: z
      .string()
      .min(1, 'Status is required')
      .refine((val) => val.trim().length > 0, 'Status is required'),
    square_footage: z
      .string()
      .regex(/^(?:(?:0?\.\d{1,2})|(?:[1-9]\d{0,4}(?:\.\d{1,2})?))$/, 'Square footage must be a valid number')
      .optional()
      .or(z.literal('')),
    number_of_bedrooms: z
      .string()
      .regex(/^(?:\d{1,2}(?:\.5)?)?$/, 'Bedrooms must be a valid number')
      .optional()
      .or(z.literal('')),
    number_of_bathrooms: z
      .string()
      .regex(/^(?:\d{1,2}(?:\.5)?)?$/, 'Bathrooms must be a valid number')
      .optional()
      .or(z.literal('')),
    garage_capacity: z
      .string()
      .regex(/^(?:\d{1,2})?$/, 'Garage capacity must be a valid number')
      .optional()
      .or(z.literal('')),

       no_of_exteriors: z
      .string()
      .regex(/^(?:\d{1,2})?$/, 'No of exteriors must be a valid number')
      .optional()
      .or(z.literal('')),

      
    home_design_story_id: z
      .string()
      .min(1, 'Stories is required')
      .refine((val) => val.trim().length > 0, 'Stories is required'),

      home_design_series_id: z
      .string().optional(),
    //  .min(1, 'Series is required')
      //.refine((val) => val.trim().length > 0, 'Stories is required'),

    plan_description: z
      .string()
      .optional()
      .or(z.literal(''))
      .refine(
        (val) => !val || val.trim().length > 0,
        'Description cannot be just spaces'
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

      brochure_id: z.number().nullable().optional(),
      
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

    
  


  })

type FormValues = z.infer<typeof schema>

/* ------------------- Input Components ------------------- */
interface InputWithLabelProps {
  label: ReactNode,
  name: string
  type?: string
  placeholder?: string
  error?: string
  register: any
  readOnly?: boolean
  required?: boolean
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void
  
}

const generateSeoUrl = (name: string) => {
  if (!name) return ''

  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}
const InputWithLabel = ({
  label,
  name,
  type = 'text',
  placeholder,
  error,
  register,
  readOnly = false,
  required = false,
  onBlur,
}: InputWithLabelProps) => (
  <div className='space-y-2'>
    <Label htmlFor={name} className='gap-1'>{label} {required && <span className='text-red-500'>*</span>}</Label>
    <Input
      id={name}
      type={type}
      placeholder={placeholder || "Enter "+label}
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
      className={`font-funnel w-full outline-none ${error ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}
    />
    {error && <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />{error}</p>}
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
    <Label className='gap-1'>
      {label}
      {required && <span className='text-red-500'>*</span>}
    </Label>
    <Select
      value={value}
      onValueChange={(val: string) =>
        setValue(name, val, { shouldValidate: true })
      }
    >
      <SelectTrigger  className={`w-full mb-0 ${error ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}>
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
    {error && <p className='text-destructive mt-1 flex items-center gap-1 text-xs'> <AlertCircle className='h-4 w-4' />{error}</p>}
  </div>
)
interface FileUploadWithLabelProps {
  label: string
  error?: string
  existingFile?: string
  onFileChange: (file: File | null) => void
  accept?: string,
  brochure_id?: number | null
  handleDeleteConfirm: () => void
  setOpen: (open: boolean) => void
  open: boolean
  loading: boolean
}

const FileUploadWithLabel = ({
  label,
  error,
  existingFile,
  onFileChange,
  accept = '.pdf',
  brochure_id,
  handleDeleteConfirm
  ,setOpen, open, loading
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
        setFileError('Only PDF file is allowed')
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
            className={`flex items-center gap-2 mt-2 bg-blue-100 px-3 py-1 rounded justify-between ${
              fileError
                ? 'border-red-200 bg-red-50'
                : 'border-blue-200 bg-blue-100'
            }`}
          >
            <span
                className={`text-sm w-[80%] truncate inline-block ${
                  fileError ? 'text-red-800' : 'text-blue-800'
                }`}
              >
                {selectedFile.name}
                </span>
            <div className='flex items-center gap-2 p-0 rounded justify-between'>
              {!fileError && (
                 <div className="flex items-center gap-2 p-0 rounded justify-between">
                    <span className="text-sm max-w-[calc(100% - 50px)] truncate inline-block">
                      ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                    <X
                      className="h-4 w-4 cursor-pointer text-red-500 hover:text-red-700 flex-shrink-0"
                      onClick={removeFile}
                    />
                  </div>
              )}
            </div>
          </div>
        )}

        {/* Existing file info */}
        {brochure_id && !selectedFile && (
             <div className="flex items-center gap-2 mt-2 bg-blue-100 px-3 py-1 rounded justify-between">
                   <span className="text-sm max-w-[calc(100% -20px)] truncate inline-block">
                     <a href={existingFile} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
                     {existingFile ? existingFile.split('/').pop() : 'No Video'}
                     </a>
                   </span>
         
                   <X
                     className="h-4 w-4 cursor-pointer text-red-500 hover:text-red-700 flex-shrink-0"
                     onClick={() => setOpen(true)}
                   /> 
                 </div>
        )}


        <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Video?</DialogTitle>
          </DialogHeader>

          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete this video? This action cannot be undone.
          </p>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm} disabled={loading}>
              {loading ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

        {/* Error messages */}
        {fileError && <p className='text-sm text-red-500'>{fileError}</p>}
        {error && <p className='text-sm text-red-500'>{error}</p>}
      </div>
    </div>
  )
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

 const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      design_code: '',
      status_id: '',
      square_footage: '',
      number_of_bedrooms: '',
      number_of_bathrooms: '',
      garage_capacity: '',
      home_design_story_id: '',
      home_design_series_id:'',
      plan_description: '',
      virtual_walkthrough: '',
      video_url: '',
      communities: [],
      no_of_exteriors:'',
      brochure_id:null
    },
  })

   const  {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors, isSubmitting },
  } = form

 // const watchedCommunities = watch('communities') || []
  const watchedStatus = watch('status_id')
  const watchedStory = watch('home_design_story_id')
  const watchedName = watch('name')
  //const watchedSeries = watch('home_design_series_id')
  const watchedBrochureId = watch('brochure_id')

  

useEffect(() => {
  if (watchedName != null) {
    const newCode = generateSeoUrl(watchedName.trim());
    const currentCode = watch('design_code');
    if (currentCode !== newCode) {
      setValue('design_code', newCode, { shouldValidate: true });
    }
  }
}, [watchedName, setValue]);


  const [loadingStatic, setLoadingStatic] = useState(true)
  const [isLoadingData, setIsLoadingData] = useState(isEditMode)
  const [status, setStatus] = useState<DropdownOption[]>([])

  const [communities, setCommunities] = useState<DropdownOption[]>([])
  //const [series, setSeries] = useState<DropdownOption[]>([])
  const [story, setStory] = useState<DropdownOption[]>([])
  const [brochureFile, setBrochureFile] = useState<File | null>(null)
  const [existingBrochure, setExistingBrochure] = useState('')
  const [brochureError, setBrochureError] = useState('')
  const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)



  const resetForm = () => navigate({ to: `/${identifier}/home-designs` })

  /* ------------------- Load Static Data ------------------- */
  useEffect(() => {
    async function fetchData() {
      try {
        const [statusData, communityData, storyData] =
          await Promise.all([
            getHomeDesignStatus(),
            getCommunities(),
            getHomeDesignStories(),
           // getHomeDesignSeries()
          ])
        setStatus(statusData as DropdownOption[])
        setCommunities(communityData as DropdownOption[])
        setStory(storyData as DropdownOption[])
        //setSeries(seriesData as DropdownOption[])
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
         setValue(
          'no_of_exteriors',
          formatFloatValue(data.no_of_exteriors)
        )

        setValue('brochure_id',data.brochure_id || null)
        
        setValue('garage_capacity', formatFloatValue(data.garage_capacity))
        setValue(
          'home_design_story_id',
          data.homeDesignStory?.id?.toString() || ''
        )

         setValue(
          'home_design_series_id',
          data.homeDesignSeries?.id?.toString() || ''
        )
 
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
        `Home design ${isEditMode ? 'updated' : 'created'} successfully`,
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


  const storyOptions = story.map((s) => ({
    label: s.title || s.name,
    value: s.id.toString(),
  }))


    /*const seriesOptions = series.map((s) => ({
    label: s.title || s.name,
    value: s.id.toString(),
  }))*/


      const handleDeleteConfirm = async () => {
      try {
        setLoading(true)
        await deleteVideo(watchedBrochureId as number) 
         setValue('brochure_id', null)
         toast.success('Video deleted Successfully', { duration: 3000 })
      } catch (error) {
        console.error("Error deleting video:", error)
        toast.success('Video delete failed', { duration: 3000 })
      } finally {
         setLoading(false)
          setOpen(false)
      }
    }

  /* ------------------- Render Form ------------------- */
  return (
    <form onSubmit={handleSubmit(onSubmit)} className='w-full space-y-8'>
      {/* Basic Info */}

        <h3 className='text-md mb-3 font-semibold text-[#111322]'>
            General Information
          </h3>
          <Separator className='mb-5' />
          
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        <InputWithLabel
          label="Home Design Name"
          name='name'
          register={register}
          error={errors.name?.message}
          required
        /> 

        {/*<InputWithLabel
          label='Slug'
          name='design_code'
          register={register}
          error={errors.design_code?.message}
          readOnly={true}
        />*/}
       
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

         <h3 className='text-md mb-3 font-semibold text-[#111322]'>
           Home Design Attributes
          </h3>
          <Separator className='mb-5' />
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>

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

         <InputWithLabel
          label='No of Exteriors'
          name='no_of_exteriors'
          register={register}
          error={errors.no_of_exteriors?.message}
        />

       {/* <SelectWithLabel
          label='Series'
          name='home_design_series_id'
          options={seriesOptions}
          setValue={setValue}
          value={watchedSeries}
          error={errors.home_design_series_id?.message}
          required
        /> */}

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

         <h3 className='text-md mb-3 font-semibold text-[#111322]'>
           Sales & Marketing
          </h3>
          <Separator className='mb-5' />
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
     
               <Controller
          control={form.control}
          name='communities'
          render={({ field }) => (
            <MultiSelect
              label='Communities Available In'
              options={communities}
              // normalize to strings so includes() works as expected:
              value={(field.value || []).map(String)}
              onChange={(v) => field.onChange(v)}
              required
              error={errors.communities?.message}
            />
          )}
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
    
    



      </div>
<div className="grid grid-cols-12 gap-4">
  {/* Brochure Upload (PDF only) - span 4 columns */}
  <div className="col-span-12 md:col-span-4">
    <FileUploadWithLabel
      label="Brochure Upload (PDF only)"
      error={brochureError}
      existingFile={existingBrochure}
      onFileChange={handleBrochureChange}
      accept=".pdf"
      brochure_id={watchedBrochureId}
      handleDeleteConfirm={handleDeleteConfirm}
      setOpen={setOpen}
      open={open}
      loading={loading}
    />
  </div>

  {/* Description - span 8 columns */}
  <div className="col-span-12 md:col-span-8 space-y-2">
    <Label className="mb-2">
      <span>Description</span>
      <span className="text-xs text-gray-500">
        (Max 1500-2000 characters)
      </span>
    </Label>
    <Textarea
      {...register("plan_description", {
        onBlur: (e: React.FocusEvent<HTMLTextAreaElement>) => {
          // Auto-trim on blur
          const trimmedValue = e.target.value.trim()
          if (trimmedValue !== e.target.value) {
            e.target.value = trimmedValue
            setTimeout(() => {
              const event = new Event("input", { bubbles: true })
              e.target.dispatchEvent(event)
            }, 100)
          }
        },
      })}
      placeholder="Enter description..."
    />
    {errors.plan_description && (
      <p className="text-sm text-red-500">
        {errors.plan_description.message}
      </p>
    )}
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
