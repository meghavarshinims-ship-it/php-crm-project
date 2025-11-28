import { useState } from 'react'
import {  Video, File, FileAudio, Play, FileImage } from "lucide-react"
import { FileItem } from '../types'
import aviFilesentryIcon from "@/assets/filesentry/avi.svg"
import bmpFilesentryIcon from "@/assets/filesentry/bmp.svg"
import docFilesentryIcon from "@/assets/filesentry/doc.svg"
import flvFilesentryIcon from "@/assets/filesentry/flv.svg"
import gifFilesentryIcon from "@/assets/filesentry/gif.svg"
import jpegFilesentryIcon from "@/assets/filesentry/jpeg.svg"
import jpgFilesentryIcon from "@/assets/filesentry/jpg.svg"
import movFilesentryIcon from "@/assets/filesentry/mov.svg"
import mp3FilesentryIcon from "@/assets/filesentry/mp3.svg"
import mp4FilesentryIcon from "@/assets/filesentry/mp4.svg"
import pdfFilesentryIcon from "@/assets/filesentry/pdf.svg"
import pngFilesentryIcon from "@/assets/filesentry/png.svg"
import pptFilesentryIcon from "@/assets/filesentry/ppt.svg"
import pptxFilesentryIcon from "@/assets/filesentry/pptx.svg"
import rarFilesentryIcon from "@/assets/filesentry/rar.svg"
import txtFilesentryIcon from "@/assets/filesentry/txt.svg"
import wavFilesentryIcon from "@/assets/filesentry/wav.svg"
import xlsFilesentryIcon from "@/assets/filesentry/xls.svg"
import zipFilesentryIcon from "@/assets/filesentry/zip.svg"

const fileIcons: Record<string, string> = {
  avi: aviFilesentryIcon,
  bmp: bmpFilesentryIcon,
  doc: docFilesentryIcon,
  flv: flvFilesentryIcon,
  gif: gifFilesentryIcon,
  jpeg: jpegFilesentryIcon,
  jpg: jpgFilesentryIcon,
  mov: movFilesentryIcon,
  mp3: mp3FilesentryIcon,
  mp4: mp4FilesentryIcon,
  pdf: pdfFilesentryIcon,
  png: pngFilesentryIcon,
  ppt: pptFilesentryIcon,
  pptx: pptxFilesentryIcon,
  rar: rarFilesentryIcon,
  txt: txtFilesentryIcon,
  wav: wavFilesentryIcon,
  xls: xlsFilesentryIcon,
  zip: zipFilesentryIcon,
}

export const FileCard = ({
  file,
  onSelect,
}: {
  file: FileItem
  onSelect?: (file: FileItem) => void
}) => {
  const [isError, setError] = useState(false)

const previewFentryTypes = ["jpg", "jpeg", "png", "gif"];
const previewGdriveTypes = ["jpg", "jpeg", "png", "gif", "csv", "doc"];

const ext = file.format?.toLowerCase();

// Default → icon or placeholder
let imageSrc =
  fileIcons[ext] ||
  "https://via.placeholder.com/400x200/e2e8f0/64748b?text=No+Image";


if (file.fromType === "FENTRY") {
  if (previewFentryTypes.includes(ext) && file.url) {
    imageSrc = file.url;
  }
}


else if (file.fromType === "GDRIVE") {
  if (previewGdriveTypes.includes(ext) && file.thumbnail) {
    imageSrc = file.thumbnail; // Only allowed types
  }
}



  return (
    <div
      className='cursor-pointer overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md'
      onClick={() => onSelect?.(file)}
    >
      
      <div className='relative aspect-video'>
        {isError ? (
          <span><ErrorFallback type={file.type} /></span>
        ) : (
          
        <img
          src={imageSrc}
          alt={file.name}
          onError={() => setError(true)}
          className="h-full w-full object-cover"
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
      <div className='p-3'>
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
            <FileImage className='h-16 w-16 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        </div>
      )

    case 'Video':
      return (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='rounded-full  p-2'>
            <Video className='h-16 w-16 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        </div>
      )

    case 'Document':
      return (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='rounded-full  p-2'>
            <File className='h-16 w-16 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        </div>
      )

    case 'Audio':
      return (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='rounded-full  p-2'>
            <FileAudio className='h-16 w-16 text-[var(--crm-btn-color)] stroke-[1]' />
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
