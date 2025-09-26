'use client'

import { useState } from 'react'
import { AlertCircle, CirclePlus } from 'lucide-react'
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

type Errors = {
  title?: string
  sortOrder?: string
  category?: string
  agree?: string
  files?: string
}

export function FileManagementForm() {
  const [formData, setFormData] = useState({
    title: '',
    sortOrder: '',
    category: '',
    agree: false,
    files: [] as UploadedFile[],
  })
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)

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
    if (!formData.sortOrder) newErrors.sortOrder = 'Sort order is required'
    if (!formData.category) newErrors.category = 'Category is required'
    if (!formData.agree) newErrors.agree = 'You must be online'
    if (formData.files.length === 0)
      newErrors.files = 'Please upload at least one file'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return

    setLoading(true)
    try {
      // Create FormData to handle files
      const payload = new FormData()
      payload.append('title', formData.title)
      payload.append('sortOrder', formData.sortOrder)
      payload.append('category', formData.category)
      payload.append('agree', String(formData.agree))
      formData.files.forEach((file) => payload.append('files', file))

      const res = await fetch('/api/files', {
        method: 'POST',
        body: payload,
      })

      if (!res.ok) {
        const errorData = await res.json()
        alert(`Failed to save: ${errorData.message || 'Unknown error'}`)
      } else {
        alert('Form saved successfully!')
        // Optionally reset form
        setFormData({
          title: '',
          sortOrder: '',
          category: '',
          agree: false,
          files: [],
        })
      }
    } catch (error) {
      console.error(error)
      alert('An error occurred while saving the form.')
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
          <Label htmlFor='title'>Title <span className="text-destructive">*</span></Label>
          <Input
            id='title'
            placeholder='Enter title'
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
          />
          {renderError('title')}
        </div>
        <div className='space-y-2'>
          <Label htmlFor='category'>Category <span className="text-destructive">*</span></Label>
          <Select
            value={formData.category}
            onValueChange={(value) => handleChange('category', value)}
          >
            <SelectTrigger id='category' className='w-full'>
              <SelectValue placeholder='Select Category' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='light'>Light</SelectItem>
              <SelectItem value='dark'>Dark</SelectItem>
              <SelectItem value='system'>System</SelectItem>
            </SelectContent>
          </Select>
          {renderError('category')}
        </div>
        <div className='space-y-2'>
          <Label htmlFor='sortOrder'>Sort Order <span className="text-destructive">*</span></Label>
          <Input
            id='sortOrder'
            type='number'
            placeholder='Enter sort order'
            value={formData.sortOrder}
            onChange={(e) => handleChange('sortOrder', e.target.value)}
          />
          {renderError('sortOrder')}
        </div>
      </div>

      {/* Checkbox */}
      <div className='flex items-center space-x-2'>
        <Checkbox
          id='agree'
          className='scale-125 border-[1.5px] border-gray-300 bg-white shadow-none'
          checked={formData.agree}
          onCheckedChange={(checked) => handleChange('agree', Boolean(checked))}
        />
        <Label htmlFor='agree'>Online</Label>
      </div>
      {renderError('agree')}

      {/* File Upload */}
      <div className='space-y-2'>
        <FileUpload
          files={formData.files.map((f) => f as UploadedFile)}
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
