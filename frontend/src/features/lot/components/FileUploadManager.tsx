import React, { useState } from 'react'
import { CirclePlus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { FileManager } from './FileManager'

export interface UploadedFile {
  id: number
  name: string
  size?: string
  preview: string
}

const FileUploadManager: React.FC = () => {
  // Dummy uploaded files
  const [uploadedFiles, setUploadedFiles] = useState([
    {
      id: 1,
      name: 'Image1.jpg',
      size: '200KB',
      preview:
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRrCvX-m7uJVsbWnNzF3ClFVBj0BdmJq05yIA&s',
    },
    {
      id: 2,
      name: 'Image2.png',
      size: '200KB',
      preview:
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRxoxwEx7uoyhWLzJvkqBfgzm1QTn5ELdkRMw&shttps://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRxoxwEx7uoyhWLzJvkqBfgzm1QTn5ELdkRMw&s',
    },
    {
      id: 3,
      name: 'Image3.jpeg',
      size: '200KB',
      preview:
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRrCvX-m7uJVsbWnNzF3ClFVBj0BdmJq05yIA&s',
    },
    {
      id: 4,
      name: 'Image4.jpg',
      size: '200KB',
      preview:
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRxoxwEx7uoyhWLzJvkqBfgzm1QTn5ELdkRMw&s',
    },
  ])
  const [selectedImages, setSelectedImages] = useState<number[]>([])
  // Toggle image selection
  const handleSelect = (id: number) => {
    if (selectedImages.includes(id)) {
      setSelectedImages(selectedImages.filter((i) => i !== id))
    } else {
      setSelectedImages([...selectedImages, id])
    }
  }

  // Delete selected images
  const handleDelete = () => {
    if (selectedImages.length === 0) return
    setUploadedFiles(
      uploadedFiles.filter((file) => !selectedImages.includes(file.id))
    )
    setSelectedImages([])
  }
  const handleSingleDelete = (id: number) => {
    setUploadedFiles(uploadedFiles.filter((file) => file.id !== id))
    // Also remove from selectedImages if it was selected
    setSelectedImages(selectedImages.filter((i) => i !== id))
  }

  return (
    <div className='space-y-4'>
      <h3 className='mt-0 mb-3 text-[16px] font-bold'>File Uploads</h3>
      <div className='mt-2 space-y-2 sm:w-full md:w-1/2 lg:w-1/4'>
        <Label htmlFor='category'>Design Document</Label>
        <Select>
          <SelectTrigger id='category' className='w-full'>
            <SelectValue placeholder='Design Document' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='light'>Light</SelectItem>
            <SelectItem value='dark'>Dark</SelectItem>
            <SelectItem value='system'>System</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className='my-5'>
        <FileManager />
      </div>
      <div>
        <Button>
          <CirclePlus className='h-4 w-4' />
          Add Files
        </Button>
      </div>
      <div className='flex items-end justify-end gap-3'>
        <div>
          {selectedImages.length > 0 && (
            <Button
              variant='destructive'
              size='icon'
              onClick={handleDelete}
              className='flex items-center justify-center'
            >
              <Trash2 className='text-fff-500 h-5 w-5' />
            </Button>
          )}
        </div>
        <div className='space-y-2 sm:w-full md:w-1/2 lg:w-1/4'>
          <Label htmlFor='category'>Filter File type</Label>
          <Select>
            <SelectTrigger id='category' className='w-full'>
              <SelectValue placeholder='Select Filter' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='light'>Light</SelectItem>
              <SelectItem value='dark'>Dark</SelectItem>
              <SelectItem value='system'>System</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className='mt-4'>
        <h3 className='mb-2 text-sm font-semibold'>Uploaded Images:</h3>
        <div className='flex flex-wrap gap-4'>
          {uploadedFiles.map((file) => (
            <div
              key={file.id}
              className='group relative w-[172px] overflow-hidden rounded-lg border shadow-sm'
            >
              <img
                src={file.preview}
                alt={file.name}
                className='h-[130px] w-full object-cover'
              />
              <div className='truncate bg-[#F9F9FF] p-2'>
                <p className='text-black-800 text-[14px] font-bold'>
                  {file.name}
                </p>
                <p className='text-[#64748B]-400 text-[10px]'>
                  {file.size && `(${file.size})`}
                </p>
              </div>
              <Checkbox
                checked={selectedImages.includes(file.id)}
                onCheckedChange={() => handleSelect(file.id)}
                className='absolute top-2 left-2 flex h-[18px] w-[18px] scale-125 items-center justify-center border-[1.5px] border-gray-300 bg-white p-0 shadow-none'
              />
              <Button
                variant='destructive'
                size='icon'
                onClick={() => handleSingleDelete(file.id)}
                className='absolute top-[5px] right-[5px] flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
              >
                <Trash2 className='text-fff-500 h-2 w-2' />
              </Button>
            </div>
          ))}
        </div>
        {/* <DataTableNewPagination>
          <CustomFooter />
        </DataTableNewPagination> */}
      </div>
    </div>
  )
}

export default FileUploadManager
