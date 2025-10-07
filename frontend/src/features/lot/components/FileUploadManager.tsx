import React, { useEffect, useState } from 'react'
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
import { toast } from '@/lib/toast-utils'
import {  useSearch } from "@tanstack/react-router";
import { FileText } from 'lucide-react'



interface DeleteFilesPayload {
  file_ids: number[] | string[]; 
  collection_name: string;
  _method:string
}

interface ApiFile {
  id: number
  name: string
  file_name: string
  mime_type: string
  size: number
  url: string
  collection_name: string
  created_at: string
}
interface UploadedFile extends File {
  preview: string
  id: string
}


type FileCategory = "design_documents" | "lot_images" | "";
import { uploadFile, getFiles, deleteFiles } from '@/api/lot'

const FileUploadManager: React.FC = () => {
  const [category, setCategory] = useState<FileCategory>("design_documents");
  const [filter, setFilter] = useState<FileCategory>("");
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [listFiles, setListFiles] = useState<ApiFile[]>([])
  const [selectedImages, setSelectedImages] = useState<number[]>([])
  const [imgID, setImageID] = useState<number | null>(null)



  const { id }: any = useSearch({ from: '/$identifier/_authenticated/lot/editLot' })

  // Fetch files from API
  const fetchFiles = async () => {
    try {
      const { data } = await getFiles(id, filter);
      setListFiles(data)
    } catch (error) {
      console.error('Error fetching files:', error)
      toast.error("Failed to load files")
    }
  }

  useEffect(() => {
    fetchFiles()
  }, [filter, id])

  // Toggle image selection
  const handleSelect = (id: number) => {
    if (selectedImages.includes(id)) {
      setSelectedImages(selectedImages.filter((i) => i !== id))
    } else {
      setSelectedImages([...selectedImages, id])
    }
  }


const handleSingleDelete = async (ids:number) => {


   const firstFile = listFiles.find(file => file.id === ids);
  if (!firstFile) return toast.error("No valid file found to delete");

  const payload: DeleteFilesPayload = {
    file_ids: [ids],
    collection_name: firstFile.collection_name,
    _method: "DELETE",
  };


    try {
    await deleteFiles(String(id), payload);
    toast.success(`Files deleted successfully!`, { duration: 3000 });
     setListFiles(prevFiles => prevFiles.filter(file => file.id !== ids));
    setSelectedImages([]);
  } catch (error:any) {
    toast.error("Failed to delete files",error);
  }


}

  
const handleBulkDelete = async () => {
  if (selectedImages.length === 0) {
    toast.error("Please select files to delete");
    return;
  }

  const firstFile = listFiles.find(file => selectedImages.includes(file.id));
  if (!firstFile) return toast.error("No valid files selected");

  const payload: DeleteFilesPayload = {
    file_ids: selectedImages, 
    collection_name: firstFile.collection_name,
    _method: "DELETE",
  };

  try {
    await deleteFiles(id, payload);
    toast.success(`${selectedImages.length} files deleted successfully!`, { duration: 3000 });

    // Update local state
    setListFiles(listFiles.filter(file => !selectedImages.includes(file.id)));
    setSelectedImages([]);
  } catch (error) {
    console.error("Error deleting files:", error);
    toast.error("Failed to delete files");
  }
};
  // File upload handling
  const handleFilesChange = (newFiles: UploadedFile[]) => {
    setFiles(newFiles)
  }

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error("Please upload the file", { duration: 3000 })
      return
    }

    const formData = new FormData()
    files.forEach((file) => {
      formData.append('files[]', file as File)
    })
    formData.append('collection_name', category)

    try {
     const {data}= await uploadFile(id, formData)
      setImageID(data[0].id)
      toast.success("File uploaded successfully!", { duration: 3000 })
      await fetchFiles()
    
      
    } catch (error) {
      console.error('Error uploading file:', error)
      toast.error("Failed to upload file")
    }
  }

  function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";

  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  const size = bytes / Math.pow(k, i);
  return `${size.toFixed(2)} ${sizes[i]}`;
}


  return (
    <div className='space-y-4'>
      <div className="col-span-12">
          <h2 className="text-md font-semibold text-[#111322] my-3">File Uploads</h2>
        </div>
      <div className='mt-6 space-y-2 sm:w-full md:w-1/2 lg:w-1/4'>
        <Label htmlFor='category'>Design Document</Label>
        <Select onValueChange={(value) => setCategory(value as FileCategory)} value={category}>
          <SelectTrigger id='category' className='w-full'>
            <SelectValue placeholder='Design Document' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='design_documents'>Design Documents</SelectItem>
            <SelectItem value='lot_images'>Lot Images</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className='my-5'>
        <FileManager files={files} onChange={handleFilesChange} imgID={imgID ?? 0} category={category} />
      </div>
      
      <div>
        <Button onClick={handleUpload}>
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
              onClick={handleBulkDelete}
              className='flex items-center justify-center'
            >
              <Trash2 className='text-fff-500 h-5 w-5' />
              
            </Button>
          )}
        </div>
        
        <div className='space-y-2 sm:w-full md:w-1/2 lg:w-1/4'>
          <Label htmlFor='filter'>Filter File type</Label>
          <Select onValueChange={(value) => setFilter(value as FileCategory)}>
            <SelectTrigger id='filter' className='w-full'>
              <SelectValue placeholder='Select Filter' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>All</SelectItem>
              <SelectItem value='design_documents'>Design Documents</SelectItem>
              <SelectItem value='lot_images'>Lot Images</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <div className='mt-4'>
        <h3 className='mb-2 text-sm font-semibold'>Uploaded Images/Documents:</h3>
        <div className='flex flex-wrap gap-4'>
          {listFiles?.map((file) => (
            <div
              key={file.id}
              className='group relative w-[172px] overflow-hidden rounded-lg border shadow-sm'
            >
              {file.collection_name !=='design_documents' ? <img
                src={file.url}
                alt={file.name}
                className='h-[130px] w-full object-cover'
              /> : <FileText className='text-gray-500 h-[130px] w-full object-cover' /> }

              <div className='truncate bg-[#F9F9FF] p-2'>
                <p className='text-black-800 text-[14px] font-bold'>
                  {file.name}
                </p>
                <p className='text-[#64748B]-400 text-[10px]'>
                  {file.size && formatFileSize(file.size)}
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
                onClick={() => handleSingleDelete(Number(file.id))}
                className='absolute top-[5px] right-[5px] flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
              >
                <Trash2 className='text-fff-500 h-2 w-2' />
              </Button>
            </div>
          ))}
        </div>
        
        {listFiles.length === 0 && (
          <p className='text-center text-gray-500 border rounded-md p-4 mt-2'>No files uploaded yet</p>
        )}
      </div>
    </div>
  )
}

export default FileUploadManager