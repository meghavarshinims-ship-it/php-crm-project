// components/FileManagementForm.tsx
'use client'

import { useState, useEffect } from 'react'
import { AlertCircle, CirclePlus } from 'lucide-react'
import { toast } from 'sonner'
import { getHomedesignImagesCategory } from '@/api/Dropdown'
import { uploadHomeDesignFiles } from '@/api/HomeDesign'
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

// components/FileManagementForm.tsx

type Errors = {
  title?: string
  category?: string
  is_online?: string
  files?: string
}

type Category = {
  id: number
  name: string
  image_size: string
}

type FileManagementFormProps = {
  homeDesignId: number
  onSuccess?: () => void // Add onSuccess callback
}

export function FileManagementForm({
  homeDesignId,
  onSuccess,
}: FileManagementFormProps) {
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    is_online: false,
    files: [] as UploadedFile[],
  })
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])

  // Fetch categories on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await getHomedesignImagesCategory()
        console.log('API response:', response)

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

  const handleChange = <K extends keyof typeof formData>(
    key: K,
    value: (typeof formData)[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const validate = () => {
    const newErrors: Errors = {}
    if (!formData.title) newErrors.title = 'Title is required'
    if (!formData.category) newErrors.category = 'Category is required'
    if (formData.files.length === 0)
      newErrors.files = 'Please upload at least one file'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return

    setLoading(true)
    try {
      const payload = new FormData()
      payload.append('title', formData.title)
      payload.append('category', formData.category)
      payload.append('is_online', formData.is_online ? '1' : '0')
      formData.files.forEach((file) => {
        payload.append(
          'files[]',
          file instanceof File ? file : (file as any).file
        )
      })

      const response = await uploadHomeDesignFiles(homeDesignId, payload)

      toast.success('Files saved successfully!', { duration: 3000 })
      console.log('Upload success:', response)

      // Call the success callback to refresh the table
      if (onSuccess) {
        onSuccess()
      }

      // Reset form - properly clear files
      setFormData({
        title: '',
        category: '',
        is_online: false,
        files: [],
      })
    } catch (error: any) {
      console.error('Upload failed:', error)
      toast.error(
        error.response?.data?.message ||
          'An error occurred while saving the form.',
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

  return (
    <div className='space-y-4'>
      {/* Inputs */}
      <div className='grid grid-cols-1 gap-4 space-y-2 md:grid-cols-3'>
        <div className='space-y-2'>
          <Label htmlFor='title'>
            Title <span className='text-destructive'>*</span>
          </Label>
          <Input
            id='title'
            placeholder='Enter title'
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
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
              <SelectValue placeholder='Select Category' />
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

        <div className='space-y-2'>
          <Label htmlFor='sortOrder'>Sort Order</Label>
          <Input id='sortOrder' type='number' value='' readOnly />
        </div>
      </div>

      {/* Checkbox for is_online */}
      <div className='flex items-center space-x-2'>
        <Checkbox
          id='is_online'
          className='scale-125 border-[1.5px] border-gray-300 bg-white shadow-none'
          checked={formData.is_online}
          onCheckedChange={(checked) =>
            handleChange('is_online', Boolean(checked))
          }
        />
        <Label htmlFor='is_online'>Online</Label>
      </div>
      {renderError('is_online')}

      {/* File Upload */}
      <div className='space-y-2'>
        <FileUpload
          files={formData.files}
          onChange={(files: UploadedFile[]) => handleChange('files', files)}
        />
        {renderError('files')}
      </div>

      {/* Save Button */}
      <div>
        <Button onClick={handleSave} disabled={loading}>
          <CirclePlus className='h-4 w-4' />{' '}
          {loading ? 'Saving...' : 'Add File'}
        </Button>
      </div>
    </div>
  )
}
