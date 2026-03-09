import { useEffect, useState } from 'react'
import { AlertCircle, } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { FileUpload, UploadedFile } from '@/components/ui/FileUpload'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FileItem } from '../../types'
import { useAddFile } from '../hooks/useAddFile'
import useListCategories from '../hooks/useListCategory'
import { useTranslation } from 'react-i18next'

type Errors = {
  title?: string
  category?: string
  files?: string
  sort_order?: string
}

type FileManagementFormProps = {
  id: number
  onSuccess?: () => void
  editData?: FileItem | null
  onCancelEdit?: () => void
  mode: 'add' | 'edit'
  type: string
  formID: string
}

export function AddFileForm({
  editData = null,
  onCancelEdit,
  mode,
  onSuccess,
  type,
  formID
}: FileManagementFormProps) {

  const [formData, setFormData] = useState({
    id: null as number | null,
    title: '',
    category: '',
    is_online: false,
    files: [] as UploadedFile[],
    sort_order: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)
  const [fileUploadError, setFileUploadError] = useState('') // NEW
  const { t } = useTranslation()


  useEffect(() => {
    if (mode === 'edit' && editData) {
      // @ts-ignore
      setFormData({
        ...formData,
        ...editData,
        sort_order: editData.sort_order ? String(editData.sort_order) : '',
        is_online: editData.is_online === '1' ? true : false,
        category: String(editData.category_id),
      })
    } else if (mode === 'add') {
      setFormData({
        id: null,
        title: '',
        category: '',
        is_online: false,
        files: [],
        sort_order: '',
      });
    }
  }, [mode, editData])

  const { mutateAsync: addFile } = useAddFile(type)

  const { data: categories } = useListCategories(type)

  const handleChange = <K extends keyof typeof formData>(
    key: K,
    value: (typeof formData)[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  // Enhanced validation with trim and empty checks
  const validate = () => {
    const newErrors: Errors = {}

    // Title validation - trim and check for empty
    const trimmedTitle = formData.title.trim()
    if (!trimmedTitle) {
      newErrors.title = 'Title is required'
    } else if (trimmedTitle.length < 2) {
      newErrors.title = 'Title must be at least 2 characters long'
    } else if (trimmedTitle.length > 50) {
      newErrors.title = 'Maximum 50 characters allowed for title'
    }

    // Category validation
    if (!formData.category) {
      newErrors.category = 'Category is required'
    }

    if (!fileUploadError && mode === 'add' && formData.files.length === 0) {
      newErrors.files = 'Please upload at least one file'
    }


    // Sort order validation for edit mode
    if (mode === 'edit' && formData.sort_order) {
      const sortOrder = formData.sort_order.trim()
      if (sortOrder && !/^\d+$/.test(sortOrder)) {
        newErrors.sort_order = 'Sort order must be a whole number'
      } else if (sortOrder && parseInt(sortOrder) < 1) {
        newErrors.sort_order = 'Sort order must be at least 1'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle sort order input to prevent decimal and scientific notation
  const handleSortOrderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value

    // Allow only numbers, and prevent decimal points and scientific notation
    if (value === '' || /^\d+$/.test(value)) {
      handleChange('sort_order', value)
    }
  }

  const handleSave = async () => {
    if (!validate()) return

    setLoading(true)
    try {
      const payload = new FormData()

      // Use trimmed title
      payload.append('title', formData.title.trim())
      payload.append('category', formData.category)
      payload.append('is_online', formData.is_online ? '1' : '0')
      for (const file of formData.files) {
        payload.append('files[]', file)
      }

      if (mode === 'edit') {
        payload.append('sort_order', formData.sort_order.trim() || '0')
        payload.append('file_id', String(editData?.id))
        payload.append('_method', 'PUT')
      }

      await addFile({
        id: formID,
        data: payload,
        fileId: mode === 'edit' && editData ? String(editData.id) : undefined,
      })

      if (mode === 'edit') {
        toast.success('File updated successfully', { duration: 3000 })
        onSuccess?.()
      } else {
        toast.success('File(s) uploaded successfully', { duration: 3000 })
        onSuccess?.()
      }
    } catch (error: any) {
      console.error(`${mode === 'edit' ? 'Update' : 'Upload'} failed:`, error)
      toast.error(
        error.response?.data?.message ||
        `Error ${mode === 'edit' ? 'updating' : 'saving'} file`,
        { duration: 3000 }
      )
    } finally {
      setLoading(false)
    }
  }

  const renderError = (field: keyof Errors) =>
    errors[field] ? (
      <p className='flex items-center space-x-1 text-xs text-red-500'>
        <AlertCircle className='h-4 w-4' />
        <span>{errors[field]}</span>
      </p>
    ) : null

  const getDisplayCategoryName = () => {
    if (!formData.category) return 'Select Category'
    const category = categories?.find(
      (cat) => cat.id.toString() === formData.category
    )
    return category ? category.name : 'Select Category'
  }

  return (
    <div className='w-full space-y-4'>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
        <div className='space-y-2'>
          <Label htmlFor='title' className='gap-1'>
            {t('community.fileManagement.title')} <span className='text-destructive'>*</span>
          </Label>
          <Input
            id='title'
            placeholder='Enter Title'
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            onBlur={(e) => {
              // Trim title on blur
              const trimmed = e.target.value.trim()
              if (trimmed !== formData.title) {
                handleChange('title', trimmed)
              }
            }}
            className={` w-full outline-none ${errors.title ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''
              }`}
          />
          {renderError('title')}
        </div>

        <div className='space-y-2'>
          <Label htmlFor='category' className='gap-1'>
            {t('community.fileManagement.category')} <span className='text-destructive'>*</span>
          </Label>
          <Select
            value={formData.category}
            onValueChange={(value) => handleChange('category', value)}
          >
            <SelectTrigger id='category'
              className={`w-full [&>svg]:!text-black [&>svg]:opacity-100 ${errors.title ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''
                }`}>
              <SelectValue placeholder={getDisplayCategoryName()} />
            </SelectTrigger>
            <SelectContent>
              {categories?.map((cat) => (
                <SelectItem key={cat.id} value={cat.id.toString()}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {renderError('category')}
        </div>

        {mode === 'edit' && (
          <div className='space-y-2'>
            <Label htmlFor='sortOrder'>{t('community.fileManagement.sortOrder')}</Label>
            <Input
              id='sortOrder'
              type='text' // Use text to prevent decimal input
              inputMode='numeric' // Show numeric keyboard on mobile
              pattern='[0-9]*' // Pattern for numeric input
              value={formData.sort_order}
              onChange={handleSortOrderChange}
              placeholder='Enter sort order'
              onBlur={(e) => {
                // Trim on blur
                const trimmed = e.target.value.trim()
                if (trimmed !== formData.sort_order) {
                  handleChange('sort_order', trimmed)
                }
              }}
            />
            {renderError('sort_order')}
          </div>
        )}
      </div>

      <div className='flex items-center space-x-2'>
        <Checkbox
          id='is_online'
          checked={formData.is_online}
          onCheckedChange={(checked) =>
            handleChange('is_online', Boolean(checked))
          }
        />
        <Label htmlFor='is_online' className='cursor-pointer'>{t('community.fileManagement.online')}</Label>
      </div>

      <div className='space-y-2'>
        <FileUpload
          files={formData.files}
          onChange={(files: UploadedFile[]) => handleChange('files', files)}
          hideUploadedHeader={mode === 'edit'}
          multiple={mode === 'add'} // Multiple files only in add mode
          maxFiles={mode === 'add' ? 10 : 1}
          onError={(msg) => setFileUploadError(msg)}
        />
        {fileUploadError ? (
          <p className='flex items-center space-x-1 text-sm text-red-500'>
            <AlertCircle className='h-4 w-4' /> <span>{fileUploadError}</span></p>
        ) : (
          renderError('files') // Only show form validation errors if no file error
        )}


      </div>

      {mode === 'edit' && editData && (
        <div className='rounded border bg-gray-50 p-3 w-fit'>
          <Label className='text-sm font-medium'>{t('community.fileManagement.currentFile')}</Label>
          <div className='mt-2 flex items-center gap-3'>
            <img
              src={editData.file_url}
              alt={editData.file_name}
              className='h-12 w-12 rounded object-cover'
            />
            <div>
              <p className='text-sm font-medium'>{editData.file_name}</p>
              <p className='text-xs text-gray-500'>
                {t('community.fileManagement.uploadNewFile')}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className='flex gap-2'>
        <Button onClick={handleSave} disabled={loading}>
          {/* {mode === 'edit' ? (
            <Save className='h-4 w-4' />
          ) : (
            <CirclePlus className='h-4 w-4' />
          )} */}
          {loading ? 'Saving...' : mode === 'edit' ? t('community.fileManagement.updateFile') : t('community.fileManagement.saveFile')}
        </Button>

        <Button variant='outline' onClick={onCancelEdit} disabled={loading}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>
  )
}
