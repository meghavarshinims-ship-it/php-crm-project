import { useState } from 'react'
import {  Video, File, FileAudio, Play, FileImage, MoreVertical, PencilLine, Trash2, RotateCcw, Copy, Download } from "lucide-react"
import { FileItem, fileIcons } from '../types'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export const FileCard = ({
  file,
  onSelect,
  isTrashEnabled
}: {
  file: FileItem
  onSelect?: (file: FileItem) => void
  isTrashEnabled?: boolean
}) => {
  const [isError, setError] = useState(false)

const previewFentryTypes = ["jpg", "jpeg", "png", "gif"];
const previewGdriveTypes = ["jpg", "jpeg", "png", "gif", "csv", "doc"];

const ext = file.format?.toLowerCase();

// Default → icon or placeholder
let imageSrc =
  fileIcons[ext] ||
  "https://via.placeholder.com/400x200/e2e8f0/64748b?text=No+Image";

let isValidImage =false;
if (file.fromType === "FENTRY") {
  if (previewFentryTypes.includes(ext) && file.url) {
    imageSrc = file.url;
    isValidImage = true
  }
}


else if (file.fromType === "GDRIVE") {
  if (previewGdriveTypes.includes(ext) && file.thumbnail) {
    imageSrc = file.thumbnail; 
     isValidImage = true
  }
}



  return (
    <div
      className='cursor-pointer overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md relative'
      onClick={() => onSelect?.(file)}
    >
      <div>
          <div className='relative aspect-video flex items-center justify-center'>
          {isError ? (
            <span><ErrorFallback type={file.type} /></span>
          ) : (
            
          <img
            src={imageSrc}
            alt={file.name}
            onError={() => setError(true)}
            className={`${isValidImage ? "h-full w-full object-cover" : "h-20 w-20 object-cover"}`}
          />

          )}
          {!isError && file.type === 'Video' && (
            <div className='absolute inset-0 flex items-center justify-center'>
              <div className='rounded-full bg-[#F0F1FE] p-2'>
                <Play className='h-6 w-6 text-white' />
              </div>
            </div>
          )}
        </div>
        <div className='p-3 bg-gray-50'>
          <div className='flex flex-col xl:flex-row items-start justify-between w-full'>
            <div className='min-w-0 flex-1 w-full'>
              <p className='truncate text-[14px] lg:text-[15px] xl:text-[16px]'>{file.name}</p>
              <p className='text-xs xl:text-sm text-gray-500'>
                {file.format} • {file.size}
              </p>
            </div>
            <span className='ml-2 rounded-xl bg-gray-100 px-3 py-2 text-xs font-medium text-[#374151] hidden xl:block'>
              {file.type}
            </span>
          </div>
        </div>
      </div>
      

      {/* Dot Menu */}
      <div className="absolute top-2 right-2 bg-white rounded-md">
        <Popover>
          <PopoverTrigger asChild>
            <button
              className="rounded p-1 hover:bg-gray-100"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </PopoverTrigger>

          <PopoverContent className="w-40 p-1" align="end" onClick={(e) => e.stopPropagation()} >
            {!isTrashEnabled ? (
              <>
                <button
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[#64748B] hover:bg-gray-50"
                >
                  <PencilLine className="h-4 w-4" /> Rename
                </button>
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                >
                  <Copy className='h-4 w-4' />
                  Copy URL
                </button>
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                >
                  <Download className='h-4 w-4' />
                  Download
                </button>
                <button
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[#64748B] hover:bg-gray-50"
                >
                    <Trash2 className="h-4 w-4" />
                  Move to trash
                </button>
              </>
            ) : (
              <>
                <button
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
                >
                    <RotateCcw className="h-4 w-4" />
                  Restore
                </button>

                <button
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-gray-50"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}

const ErrorFallback = ({
  type,
}: {
  type: 'Image' | 'Video' | 'Document' | 'Audio'
}) => {
  switch (type) {
    case 'Image':
      return (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='rounded-full p-2'>
            <FileImage className='h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        </div>
      )

    case 'Video':
      return (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='rounded-full  p-2'>
            <Video className='h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        </div>
      )

    case 'Document':
      return (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='rounded-full  p-2'>
            <File className='h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        </div>
      )

    case 'Audio':
      return (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='rounded-full  p-2'>
            <FileAudio className='h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        </div>
      )

    default:
      return null
  }
  // if (type === 'Image') {
  //   return <Image className='h-full w-full object-cover' color='grey' />
  // }
  // return (
  //   <div className='absolute inset-0 flex items-center justify-center'>
  //     <div className='rounded-full bg-black/50 p-2'>
  //       <Video className='h-10 w-10 text-white' />
  //     </div>
  //   </div>
  // )

}
