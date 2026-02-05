import { useRef } from 'react'
import { FolderPlus, LoaderCircle, CirclePlus, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useMediaStorage } from '../context/media-storage-context'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Trash2 } from 'lucide-react'
import { useParams,useNavigate } from '@tanstack/react-router'
import { BreadcrumbItem } from '../types'
import { useTranslation } from "react-i18next"


export const MediaStorageControls = ({
  sortBy,
  onSort,
  onAddFile,
  onAddFolder,
  isLoading,
  isfolderLoading,
    searchQuery,
  onSearch,
  allowedExtensions,
  breadcrumbs
}: {
  sortBy: string
  onSort: (value: string) => void
  onAddFile?: (files: FileList, parentIds: string[]) => void
  onAddFolder?: () => void
  onTrashClick?: () => void
  isLoading?: boolean,
  isfolderLoading?: boolean,
  searchQuery: string
  onSearch: (query: string) => void
   isTrashEnabled?: boolean
   allowedExtensions:string[]
   breadcrumbs:BreadcrumbItem[]
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const { isTrashEnabled, storageProvider,handleDisconnectDrive,disconnecting } = useMediaStorage()

    const navigate = useNavigate()
  const { identifier, storage } = useParams({
    from: "/$identifier/_authenticated/media-storage/$storage/$folderId/",
  })

  const parentIds = breadcrumbs?.map(item => item.name);
 const { t } = useTranslation();
   return (
    <div className='flex flex-col lg:flex-row flex-wrap  items-start lg:item-center lg:justify-between mb-3 gap-3 xl:gap-0'>
      {/* Left side: Search and Sort */}
      <div className='flex flex-col md:flex-row items-start md:items-center gap-2 md:gap-4'>
        <div className='relative flex-1 w-full md:w-60 xl:w-72'>
          <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
          <Input
            placeholder= {t("assets.search")}
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            className='pl-10'
          />
        </div>

        <Select value={sortBy} onValueChange={onSort} >
          <SelectTrigger className='w-full md:w-36'>
            <SelectValue placeholder='Sort by' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='name-asc'> {t("assets.name_asc")}</SelectItem>
            <SelectItem value='name-desc'> {t("assets.name_desc")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Right side: Add File, Add Folder, Trash, etc. */}
      <div className='flex items-center flex-wrap md:flex-nowrap ml-auto ml-0 gap-2 md:gap-0'>
        {/* Add File and Folder Controls */}
        {!isTrashEnabled && (
          <>
            <Input
                type='file'
                className='hidden'
                ref={fileRef}
                multiple
                onChange={(e) => {
                  if (e.target.files) {
                    onAddFile?.(e.target.files,parentIds ?? [])
                    e.target.value = "" // IMPORTANT: allow selecting same file again
                  }
                }}
                  accept={allowedExtensions.join(",")}  
              />
            <Button
              onClick={() => fileRef?.current?.click()}
              className='bg-primary ml-0 md:ml-3'
              disabled={isLoading}
            >
              {isLoading ? (
                <LoaderCircle className='h-4 w-4 animate-spin' />
              ) : (
                <CirclePlus className='h-4 w-4' />
              )}
             {t("assets.add_file")}
            </Button>

            <Button variant='outline' 
            onClick={onAddFolder} className='ml-0 md:ml-3'
              disabled={isfolderLoading}
            >
                {isfolderLoading ? (
                <LoaderCircle className='h-4 w-4 animate-spin' />
              ) : (
                 <FolderPlus className='h-4 w-4' />
              )}
            
               {t("assets.add_folder")}
            </Button>
          </>
        )}

        {/* Trash Button */}
        <Button
          variant='outline'
          className='ml-0 md:ml-3'
          onClick={() => navigate({ to: `/${identifier}/media-storage/${storage}/trash` })}
        >
          <Trash2 className='h-4 w-4' />
           {t("assets.trash")}
        </Button>
        
   

        {/* Disconnect button (Google Drive) */}
        <div className='flex items-center space-x-2'>
          {(storageProvider?.provider === 'GOOGLE_DRIVE' || storageProvider?.provider === 'DROPBOX') && (
            <Button className='ml-0 md:ml-3' onClick={handleDisconnectDrive} variant='outline' disabled={disconnecting}>
              {disconnecting ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
               {t("assets.disconnect")}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
