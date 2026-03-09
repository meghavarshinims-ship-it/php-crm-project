'use client'

import { useEffect, useState, ReactNode } from 'react'
import * as z from 'zod'
import { useForm, Controller } from 'react-hook-form'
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
import { Textarea } from '@/components/ui/textarea'
import MultiSelect from '@/components/multi-select'
import { AlertCircle, X } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { deleteVideo } from '@/api/Community'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { useTranslation } from 'react-i18next'

/* ------------------- i18n hook ------------------- */
const I18N_NAMESPACE = 'homeDesign' // you can change namespace if you want

/* ------------------- Validation Schema ------------------- */
// placeholder to allow top-level exports if needed

// Inside component we'll call useTranslation and then the schema uses t(), so we build schema factory
const makeSchema = (t: (k: string) => string) =>
  z
    .object({
      name: z
        .string()
        .min(1, t(`${I18N_NAMESPACE}.errors.name_required`))
        .max(50, t(`${I18N_NAMESPACE}.errors.name_max`))
        .regex(/^[A-Za-z0-9\s'-]+$/, t(`${I18N_NAMESPACE}.errors.name_regex`))
        .refine((val) => val.trim().length > 0, t(`${I18N_NAMESPACE}.errors.no_spaces`))
        .refine((val) => val.trim().length >= 3, t(`${I18N_NAMESPACE}.errors.name_min`)),

      design_code: z.string().optional(),

      status_id: z
        .string()
        .min(1, t(`${I18N_NAMESPACE}.errors.status_required`))
        .refine((val) => val.trim().length > 0, t(`${I18N_NAMESPACE}.errors.status_required`)),

      square_footage: z
        .string()
        .regex(/^(?:(?:0?\.\d{1,2})|(?:[1-9]\d{0,4}(?:\.\d{1,2})?))$/, t(`${I18N_NAMESPACE}.errors.square_invalid`))
        .optional()
        .or(z.literal('')),

      number_of_bedrooms: z
        .string()
        .regex(/^(?:\d{1,2}(?:\.5)?)?$/, t(`${I18N_NAMESPACE}.errors.bedrooms_invalid`))
        .optional()
        .or(z.literal('')),

      number_of_bathrooms: z
        .string()
        .regex(/^(?:\d{1,2}(?:\.5)?)?$/, t(`${I18N_NAMESPACE}.errors.bathrooms_invalid`))
        .optional()
        .or(z.literal('')),

      garage_capacity: z
        .string()
        .regex(/^(?:\d{1,2})?$/, t(`${I18N_NAMESPACE}.errors.garage_invalid`))
        .optional()
        .or(z.literal('')),

      no_of_exteriors: z
        .string()
        .regex(/^(?:\d{1,2})?$/, t(`${I18N_NAMESPACE}.errors.exterior_invalid`))
        .optional()
        .or(z.literal('')),

      home_design_story_id: z
        .string()
        .min(1, t(`${I18N_NAMESPACE}.errors.story_required`))
        .refine((val) => val.trim().length > 0, t(`${I18N_NAMESPACE}.errors.story_required`)),

      home_design_series_id: z.string().optional(),

      plan_description: z
        .string()
        .optional()
        .or(z.literal(''))
        .refine((val) => !val || val.trim().length > 0, t(`${I18N_NAMESPACE}.errors.description_spaces`)),

      virtual_walkthrough: z
        .string()
        .url(t(`${I18N_NAMESPACE}.errors.url_invalid`))
        .optional()
        .or(z.literal(''))
        .refine((val) => !val || val.trim().length > 0, t(`${I18N_NAMESPACE}.errors.url_spaces`)),

      video_url: z
        .string()
        .url(t(`${I18N_NAMESPACE}.errors.video_invalid`))
        .optional()
        .or(z.literal(''))
        //.refine((val) => !val || val.trim().length > 0, t(`${I18N_NAMESPACE}.errors.video_spaces`)),
        .refine((val) => {
          if (!val) return true // allow empty

          const trimmed = val.trim()

          const youtubeRegex =
            /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/

          const vimeoRegex =
            /^(https?:\/\/)?(www\.)?vimeo\.com\/.+$/

          return youtubeRegex.test(trimmed) || vimeoRegex.test(trimmed)
        }, t(`${I18N_NAMESPACE}.errors.video_only_allowed`)),

      communities: z
        .array(z.string().min(1, t(`${I18N_NAMESPACE}.errors.community_required`)))
        .min(1, t(`${I18N_NAMESPACE}.errors.community_required`)),

      brochure_id: z.number().nullable().optional(),
    })
    .superRefine((data, ctx) => {
      const trimmedData = {
        ...data,
        name: data.name.trim(),
        design_code: (data.design_code || '').trim(),
        plan_description: (data.plan_description || '').trim(),
        virtual_walkthrough: (data.virtual_walkthrough || '').trim(),
        video_url: (data.video_url || '').trim(),
      };

      const sq = parseFloat(trimmedData.square_footage || '0');
      if (trimmedData.square_footage && (sq < 0 || sq > 99999.99))
        ctx.addIssue({
          path: ['square_footage'],
          code: z.ZodIssueCode.custom,
          message: t(`${I18N_NAMESPACE}.errors.square_range`),
        });

      const beds = parseFloat(trimmedData.number_of_bedrooms || '0');
      if (trimmedData.number_of_bedrooms && (beds < 0 || beds > 99.5))
        ctx.addIssue({
          path: ['number_of_bedrooms'],
          code: z.ZodIssueCode.custom,
          message: t(`${I18N_NAMESPACE}.errors.bedroom_range`),
        });

      const baths = parseFloat(trimmedData.number_of_bathrooms || '0');
      if (trimmedData.number_of_bathrooms && (baths < 0 || baths > 99.5))
        ctx.addIssue({
          path: ['number_of_bathrooms'],
          code: z.ZodIssueCode.custom,
          message: t(`${I18N_NAMESPACE}.errors.bathroom_range`),
        });

      const garage = parseInt(trimmedData.garage_capacity || '0', 10);
      if (trimmedData.garage_capacity && (garage < 0 || garage > 99))
        ctx.addIssue({
          path: ['garage_capacity'],
          code: z.ZodIssueCode.custom,
          message: t(`${I18N_NAMESPACE}.errors.garage_range`),
        });
    })

/* ------------------- Types ------------------- */
type SchemaType = z.infer<ReturnType<typeof makeSchema>> // helper
type FormValues = SchemaType

/* ------------------- Small helpers ------------------- */
const generateSeoUrl = (name: string) => {
  if (!name) return ''

  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

/* ------------------- Input components ------------------- */
interface InputWithLabelProps {
  label: string | ReactNode
  name: string
  type?: string
  placeholder?: string
  error?: string | undefined
  register: any
  readOnly?: boolean
  required?: boolean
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
  required = false,
  onBlur,
}: InputWithLabelProps) => {
  const { t } = useTranslation()
  const labelKey = typeof label === 'string' ? label : ''
  return (
    <div className='space-y-2'>
      <Label htmlFor={name} className='gap-1'>
        {labelKey ? t(labelKey) : label}
        {required && <span className='text-red-500'>*</span>}
      </Label>
      <Input
        id={name}
        type={type}
        placeholder={placeholder || t(`${I18N_NAMESPACE}.placeholders.${name}`)}
        readOnly={readOnly}
        {...register(name, {
          onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
            if (onBlur) onBlur(e)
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
        className={` w-full outline-none ${error ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}
      />
      {error && <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />{error}</p>}
    </div>
  )
}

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
}: SelectWithLabelProps) => {
  const { t } = useTranslation()
  return (
    <div className='space-y-2'>
      <Label className='gap-1'>
        {t(label)}
        {required && <span className='text-red-500'>*</span>}
      </Label>
      <Select
        value={value}
        onValueChange={(val: string) =>
          setValue(name, val, { shouldValidate: true })
        }
      >
        <SelectTrigger className={`w-full mb-0 [&>svg]:!text-black [&>svg]:opacity-100 ${error ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}>
          <SelectValue placeholder={placeholder || t(`${I18N_NAMESPACE}.placeholders.select_${name}`)} />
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
}
interface FileUploadWithLabelProps {
  label: string
  error?: string
  existingFile?: string
  onFileChange: (file: File | null) => void
  accept?: string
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
  handleDeleteConfirm,
  setOpen,
  open,
  loading
}: FileUploadWithLabelProps) => {
  const { t } = useTranslation()
  const [fileError, setFileError] = useState<string>('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setSelectedFile(file)
    setFileError('')

    if (file) {
      if (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
        setFileError(t(`${I18N_NAMESPACE}.errors.file_type_pdf`))
        onFileChange(null)
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        setFileError(t(`${I18N_NAMESPACE}.errors.file_size`))
        onFileChange(null)
        return
      }
      onFileChange(file)
    } else {
      onFileChange(null)
    }
  }

  const removeFile = () => {
    setSelectedFile(null)
    setFileError('')
    onFileChange(null)
    const fileInput = document.getElementById('brochure-upload') as HTMLInputElement
    if (fileInput) fileInput.value = ''
  }

  return (
    <div className='space-y-2'>
      <Label htmlFor='brochure-upload'>{t(label)}</Label>

      <div className='space-y-2'>
        <Input
          id='brochure-upload'
          type='file'
          accept={accept}
          onChange={handleFileChange}
          className='cursor-pointer'
        />

        {selectedFile && (
          <div className={`flex items-center gap-2 mt-2 px-3 py-1 rounded justify-between ${fileError ? 'border-red-200 bg-red-50' : 'border-blue-200 bg-blue-100'}`}>
            <span className={`text-sm w-[80%] truncate inline-block ${fileError ? 'text-red-800' : 'text-blue-800'}`}>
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

        {brochure_id && !selectedFile && (
          <div className="flex items-center gap-2 mt-2 px-3 py-1 rounded justify-between border-blue-200 bg-blue-100">
            <span className="text-sm max-w-[calc(100% -20px)] truncate inline-block">
              <a href={existingFile} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
                {existingFile ? existingFile.split('/').pop() : t(`${I18N_NAMESPACE}.labels.no_file`)}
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
              <DialogTitle>{t(`${I18N_NAMESPACE}.dialogs.delete_video_title`)}</DialogTitle>
            </DialogHeader>

            <p className="text-sm text-muted-foreground">
              {t(`${I18N_NAMESPACE}.dialogs.delete_video_msg`)}
            </p>

            <DialogFooter className="mt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>
                {t(`${I18N_NAMESPACE}.actions.cancel`)}
              </Button>
              <Button variant="destructive" onClick={handleDeleteConfirm} disabled={loading}>
                {loading ? t(`${I18N_NAMESPACE}.actions.deleting`) : t(`${I18N_NAMESPACE}.actions.delete`)}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {fileError && <p className='text-sm text-red-500'>{fileError}</p>}
        {error && <p className='text-sm text-red-500'>{error}</p>}
      </div>
    </div>
  )
}

/* ------------------- Skeleton Loader ------------------- */
const AddHomeDesignSkeleton = () => {
  return (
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
  )
}

/* ------------------- Main Form Component Start ------------------- */
interface HomeDesignsFormProps {
  isEditMode?: boolean
  homeDesignId?: string
}

interface DropdownOption {
  id: number
  name: string
  title?: string
}

export function HomeDesignsFormInternal({
  isEditMode = false,
  homeDesignId = '',
}: HomeDesignsFormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })

  const schema = makeSchema(t)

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
      home_design_series_id: '',
      plan_description: '',
      virtual_walkthrough: '',
      video_url: '',
      communities: [],
      no_of_exteriors: '',
      brochure_id: null,
    },
  })

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors, isSubmitting },
  } = form

  const watchedStatus = watch('status_id')
  const watchedStory = watch('home_design_story_id')
  const watchedName = watch('name')
  const watchedBrochureId = watch('brochure_id')

  useEffect(() => {
    if (watchedName != null) {
      const newCode = generateSeoUrl(watchedName.trim())
      const currentCode = watch('design_code')
      if (currentCode !== newCode) {
        setValue('design_code', newCode, { shouldValidate: true })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedName, setValue])

  const [loadingStatic, setLoadingStatic] = useState(true)
  const [isLoadingData, setIsLoadingData] = useState(isEditMode)
  const [status, setStatus] = useState<DropdownOption[]>([])
  const [communities, setCommunities] = useState<DropdownOption[]>([])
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
      } catch {
        toast.error(t(`${I18N_NAMESPACE}.toasts.failed_load_static`), { duration: 3000 })
      } finally {
        setLoadingStatic(false)
      }
    }
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ------------------- Load Edit Mode Data ------------------- */
  useEffect(() => {
    if (!isEditMode || !homeDesignId) return

    const loadHomeDesignData = async () => {
      try {
        setIsLoadingData(true)
        const numericId = parseInt(homeDesignId, 10)
        if (isNaN(numericId)) throw new Error(t(`${I18N_NAMESPACE}.errors.invalid_id`))

        const res = await getHomeDesignById(numericId)
        const data = res.data

        setValue('name', (data.name || '').trim())
        setValue('design_code', (data.design_code || '').trim())
        setValue('status_id', data.status?.id?.toString() || '')
        setValue('square_footage', formatFloatValue(data.square_footage))
        setValue('number_of_bedrooms', formatFloatValue(data.number_of_bedrooms))
        setValue('number_of_bathrooms', formatFloatValue(data.number_of_bathrooms))
        setValue('no_of_exteriors', formatFloatValue(data.no_of_exteriors))
        setValue('brochure_id', data.brochure_id || null)
        setValue('garage_capacity', formatFloatValue(data.garage_capacity))
        setValue('home_design_story_id', data.homeDesignStory?.id?.toString() || '')
        setValue('home_design_series_id', data.homeDesignSeries?.id?.toString() || '')
        setValue('plan_description', (data.plan_description || '').trim())
        setValue('virtual_walkthrough', (data.virtual_walkthrough || '').trim())
        setValue('video_url', (data.video_url || '').trim())

        setValue('communities', ((data.communities as DropdownOption[]) || []).map((c: DropdownOption) => c.id.toString()))

        setExistingBrochure(data.brochure || '')
      } catch (error) {
        toast.error(t(`${I18N_NAMESPACE}.toasts.failed_load_data`), { duration: 3000 })
        console.error(error)
      } finally {
        setIsLoadingData(false)
      }
    }

    loadHomeDesignData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, homeDesignId, setValue])

  /* ------------------- Handlers ------------------- */
  const handleBrochureChange = (file: File | null) => {
    setBrochureFile(file)
    setBrochureError('')
  }

  const onSubmit = async (data: FormValues) => {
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
      toast.error(t(`${I18N_NAMESPACE}.toasts.fix_validation`), { duration: 3000 })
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

      toast.success(t(`${I18N_NAMESPACE}.toasts.saved_successfully`, { action: isEditMode ? t(`${I18N_NAMESPACE}.labels.updated`) : t(`${I18N_NAMESPACE}.labels.created`) }), { duration: 3000 })
      setTimeout(() => resetForm(), 1500)
    } catch (err: any) {
      let msg = t(`${I18N_NAMESPACE}.toasts.failed_save`, { action: isEditMode ? t(`${I18N_NAMESPACE}.labels.update`) : t(`${I18N_NAMESPACE}.labels.create`) })
      if (err.response?.data?.message) msg = err.response.data.message
      toast.error(msg, { duration: 3000 })
      console.error(err)
    }
  }

  if (loadingStatic || isLoadingData) return <AddHomeDesignSkeleton />

  /* ------------------- Options mapping ------------------- */
  const statusOptions = status.map((s) => ({
    label: s.name,
    value: s.id.toString(),
  }))

  const storyOptions = story.map((s) => ({
    label: s.title || s.name,
    value: s.id.toString(),
  }))

  const handleDeleteConfirm = async () => {
    try {
      setLoading(true)
      await deleteVideo(watchedBrochureId as number)
      setValue('brochure_id', null)
      toast.success(t(`${I18N_NAMESPACE}.toasts.video_deleted`), { duration: 3000 })
    } catch (error) {
      console.error("Error deleting video:", error)
      toast.error(t(`${I18N_NAMESPACE}.toasts.video_delete_failed`), { duration: 3000 })
    } finally {
      setLoading(false)
      setOpen(false)
    }
  }
  /* ------------------- Render Form ------------------- */
  return (
    <form onSubmit={handleSubmit(onSubmit)} className='w-full space-y-8'>
      <h3 className='text-md mb-3 font-semibold text-[#111322]'>
        {t(`${I18N_NAMESPACE}.sections.general_information`)}
      </h3>
      <Separator className='mb-5' />

      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
        <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.home_design_name`}
          name='name'
          register={register}
          error={errors.name?.message as string | undefined}
          required
        />

        {/* design_code hidden/read-only - still translated placeholder */}
        {/* <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.slug`}
          name='design_code'
          register={register}
          error={errors.design_code?.message}
          readOnly={true}
        /> */}

        <SelectWithLabel
          label={`${I18N_NAMESPACE}.labels.status`}
          name='status_id'
          options={statusOptions}
          setValue={setValue}
          value={watchedStatus}
          error={errors.status_id?.message as string | undefined}
          required
        />
      </div>

      <h3 className='text-md mb-3 font-semibold text-[#111322]'>
        {t(`${I18N_NAMESPACE}.sections.attributes`)}
      </h3>
      <Separator className='mb-5' />

      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
        <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.square_footage`}
          name='square_footage'
          register={register}
          error={errors.square_footage?.message as string | undefined}
        />
        <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.number_of_bedrooms`}
          name='number_of_bedrooms'
          register={register}
          error={errors.number_of_bedrooms?.message as string | undefined}
        />
        <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.number_of_bathrooms`}
          name='number_of_bathrooms'
          register={register}
          error={errors.number_of_bathrooms?.message as string | undefined}
        />
        <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.garage_capacity`}
          name='garage_capacity'
          register={register}
          error={errors.garage_capacity?.message as string | undefined}
        />
        <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.no_of_exteriors`}
          name='no_of_exteriors'
          register={register}
          error={errors.no_of_exteriors?.message as string | undefined}
        />

        <SelectWithLabel
          label={`${I18N_NAMESPACE}.labels.stories`}
          name='home_design_story_id'
          options={storyOptions}
          setValue={setValue}
          value={watchedStory}
          error={errors.home_design_story_id?.message as string | undefined}
          required
        />
      </div>

      <h3 className='text-md mb-3 font-semibold text-[#111322]'>
        {t(`${I18N_NAMESPACE}.sections.sales_marketing`)}
      </h3>
      <Separator className='mb-5' />

      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
        <Controller
          control={form.control}
          name='communities'
          render={({ field }) => (
            <MultiSelect
              label={t(`${I18N_NAMESPACE}.labels.communities_available_in`)}
              options={communities}
              value={(field.value || []).map(String)}
              onChange={(v) => field.onChange(v)}
              required
              error={errors.communities?.message as string | undefined}
            />
          )}
        />

        <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.video_url`}
          name='video_url'
          register={register}
          error={errors.video_url?.message as string | undefined}
        />
        <InputWithLabel
          label={`${I18N_NAMESPACE}.labels.virtual_walkthrough`}
          name='virtual_walkthrough'
          register={register}
          error={errors.virtual_walkthrough?.message as string | undefined}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 md:col-span-4">
          <FileUploadWithLabel
            label={`${I18N_NAMESPACE}.labels.brochure_upload`}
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

        <div className="col-span-12 md:col-span-8 space-y-2">
          <Label className="mb-2">
            <span>{t(`${I18N_NAMESPACE}.labels.description`)}&nbsp;</span>
            <span className="text-xs text-gray-500">
              {t(`${I18N_NAMESPACE}.labels.description_hint`)}
            </span>
          </Label>
          <Textarea
            {...register("plan_description", {
              onBlur: (e: React.FocusEvent<HTMLTextAreaElement>) => {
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
            placeholder={t(`${I18N_NAMESPACE}.placeholders.plan_description`)}
          />
          {errors.plan_description && (
            <p className="text-sm text-red-500">
              {errors.plan_description.message}
            </p>
          )}
        </div>
      </div>

      <div className='flex justify-end gap-4'>
        <Button type='button' variant='outline' onClick={resetForm}>
          {t(`${I18N_NAMESPACE}.actions.cancel`)}
        </Button>
        <Button type='submit' disabled={isSubmitting}>
          {isSubmitting
            ? isEditMode
              ? t(`${I18N_NAMESPACE}.actions.updating`)
              : t(`${I18N_NAMESPACE}.actions.submitting`)
            : isEditMode
              ? t(`${I18N_NAMESPACE}.actions.update`)
              : t(`${I18N_NAMESPACE}.actions.submit`)}
        </Button>
      </div>
    </form>
  )
}

/* default export wrapper (keeps original default name) */
export default function HomeDesignsForm(props: HomeDesignsFormProps) {
  return <HomeDesignsFormInternal {...props} />
}
