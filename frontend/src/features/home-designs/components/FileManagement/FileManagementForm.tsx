// components/FileManagement/FileManagementForm.tsx
'use client'

import { useState, useEffect } from 'react'
import { AlertCircle, CirclePlus, Save } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { getHomedesignImagesCategory } from '@/api/Dropdown'
import { uploadHomeDesignFiles, updateFileManagement } from '@/api/HomeDesign'
import { FileUpload, UploadedFile } from '@/components/ui/FileUpload'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'

// components/FileManagement/FileManagementForm.tsx

type Errors = {
  title?: string
  category?: string
  files?: string
  sort_order?: string
}

type Category = {
  id: number
  name: string
  image_size: string
}

type FileRecord = {
  id: number
  title: string
  category: string
  is_online: string
  file_name: string
  file_url: string
  sort_order: number
}

type FileManagementFormProps = {
  homeDesignId: number
  onSuccess?: () => void
  editData?: FileRecord | null
  onCancelEdit?: () => void
  mode: 'add' | 'edit'
}

export function FileManagementForm({
  homeDesignId,
  onSuccess,
  editData = null,
  onCancelEdit,
  mode,
}: FileManagementFormProps) {
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    is_online: false,
    files: [] as UploadedFile[],
    sort_order: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])

  // Initialize form when mode or editData changes
  useEffect(() => {
    if (mode === 'edit' && editData && categories.length > 0) {
      const categoryId = findCategoryIdByName(editData.category)

      setFormData({
        title: editData.title || '',
        category: categoryId,
        is_online: editData.is_online === '1',
        files: [],
        sort_order: editData.sort_order?.toString() || '',
      })
    } else if (mode === 'add') {
      setFormData({
        title: '',
        category: '',
        is_online: false,
        files: [],
        sort_order: '',
      })
    }
  }, [editData, mode, categories])

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await getHomedesignImagesCategory()
        if (Array.isArray(response)) {
          setCategories(response)
        } else {
          toast.error('Failed to fetch categories', { duration: 3000 })
        }
      } catch (err) {
        console.error(err)
        toast.error('An error occurred while fetching categories', {
          duration: 3000,
        })
      }
    }
    fetchCategories()
  }, [])

  const findCategoryIdByName = (categoryName: string): string => {
    const category = categories.find((cat) => cat.name === categoryName)
    return category ? category.id.toString() : ''
  }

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
    }

    // Category validation
    if (!formData.category) {
      newErrors.category = 'Category is required'
    }

    // Files validation - different rules for add vs edit
    if (mode === 'add' && formData.files.length === 0) {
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

      if (mode === 'edit' && editData) {
        payload.append('file_id', editData.id.toString())
        if (formData.sort_order.trim()) {
          payload.append('sort_order', formData.sort_order.trim())
        }

        formData.files.forEach((file) => {
          if (file instanceof File) {
            payload.append('files[]', file)
          }
        })

        await updateFileManagement(homeDesignId, editData.id, payload)
        toast.success('File updated successfully!', { duration: 3000 })
      } else {
        formData.files.forEach((file) => {
          if (file instanceof File) {
            payload.append('files[]', file)
          }
        })

        await uploadHomeDesignFiles(homeDesignId, payload)
        toast.success('File saved successfully!', { duration: 3000 })
      }

      if (onSuccess) onSuccess()

      if (mode === 'add') {
        setFormData({
          title: '',
          category: '',
          is_online: false,
          files: [],
          sort_order: '',
        })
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
      <p className='flex items-center space-x-1 text-sm text-red-500'>
        <AlertCircle className='h-4 w-4' />
        <span>{errors[field]}</span>
      </p>
    ) : null

  const getDisplayCategoryName = () => {
    if (!formData.category) return 'Select Category'
    const category = categories.find(
      (cat) => cat.id.toString() === formData.category
    )
    return category ? category.name : 'Select Category'
  }

  return (
    <div className='space-y-4'>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        <div className='space-y-2'>
          <Label htmlFor='title'>
            Title <span className='text-destructive'>*</span>
          </Label>
          <Input
            id='title'
            placeholder='Enter title'
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            onBlur={(e) => {
              // Trim title on blur
              const trimmed = e.target.value.trim()
              if (trimmed !== formData.title) {
                handleChange('title', trimmed)
              }
            }}
          />
          {renderError('title')}
        </div>

        <div className='space-y-2'>
          <Label htmlFor='category'>
            Category <span className='text-destructive'>*</span>
          </Label>
          <Select
            value={formData.category}
            onValueChange={(value) => handleChange('category', value)}
          >
            <SelectTrigger id='category' className='w-full'>
              <SelectValue placeholder={getDisplayCategoryName()} />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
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
            <Label htmlFor='sortOrder'>Sort Order</Label>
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
        <Label htmlFor='is_online'>Online</Label>
      </div>

      <div className='space-y-2'>
        <FileUpload
          files={formData.files}
          onChange={(files: UploadedFile[]) => handleChange('files', files)}
          hideUploadedHeader={mode === 'edit'}
          multiple={mode === 'add'} // Multiple files only in add mode
          maxFiles={mode === 'add' ? 10 : 1} // Limit to 1 file in edit mode
        />
        {renderError('files')}
      </div>

      {mode === 'edit' && editData && (
        <div className='rounded border bg-gray-50 p-3 w-fit'>
          <Label className='text-sm font-medium'>Current File:</Label>
          <div className='mt-2 flex items-center gap-3'>
            <img
              src={editData.file_url}
              alt={editData.file_name}
              className='h-12 w-12 rounded object-cover'
            />
            <div>
              <p className='text-sm font-medium'>{editData.file_name}</p>
              <p className='text-xs text-gray-500'>
                Upload new file to replace this
              </p>
            </div>
          </div>
        </div>
      )}

      <div className='flex gap-2'>
        <Button onClick={handleSave} disabled={loading}>
          {mode === 'edit' ? (
            <Save className='h-4 w-4' />
          ) : (
            <CirclePlus className='h-4 w-4' />
          )}
          {loading ? 'Saving...' : mode === 'edit' ? 'Update File' : 'Add File'}
        </Button>

        <Button variant='outline' onClick={onCancelEdit} disabled={loading}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
