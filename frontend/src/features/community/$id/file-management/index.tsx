import { useState } from 'react'
import { CirclePlus, Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
} from '@/components/ui/dialog'
import { FileItem } from '../../types'
import { useDeleteFile } from '../hooks/useDeleteFile'
import { AddFileForm } from './add-files'
import CommunityListFiles from './list-files'
import { DialogDescription } from '@radix-ui/react-dialog'
import { useAuth } from '@/context/AuthContext'

const permissionMap: Record<string, string> = {
  homes: "community",
  home_design: "home_designs",
};


export default function FileManagement({ type, id }: { type:string; id: string }) {
  const { t } = useTranslation()

  const [selectedFile, setSelectedFile] = useState<Partial<FileItem> | null>(
    null
  )
  
  const [page, setPage] = useState(1);



 
  const { user, company } = useAuth();
  const typePermission = permissionMap[type] ?? type;
  const isHomeBuilder = company?.crm_type === "homeBuilder";
  const hasAddPermission = user?.permissions?.includes(
    `home_builders.${typePermission}.add`
  );

  const { mutateAsync: deleteFile, isPending } = useDeleteFile(type,setPage)

  const [deleteItem, setDeleteItem] = useState<string | null>(null)

  const addFile = () => {
    setSelectedFile({
      title: '',
      category: '',
      is_online: "0",
      file_name: '',
      file_url: '',
      sort_order: 0,
      // @ts-ignore
      id: null,
    })
  }

  return (
    <div className='bg-white pb-4 pt-3 px-0 rounded-md'>
      <div>
        {!selectedFile && isHomeBuilder && hasAddPermission && (
          <div className='flex justify-end pb-5'>
            <Button onClick={addFile}>
              <CirclePlus className='h-4 w-4' />
              {t('community.fileManagement.addNewFile')}
            </Button>
          </div>
        )}
        {selectedFile ? (
          <AddFileForm
            id={selectedFile.id as number}
            mode={selectedFile.id ? 'edit' : 'add'}
            // @ts-ignore
            editData={selectedFile}
            onCancelEdit={() => setSelectedFile(null)}
            onSuccess={() => setSelectedFile(null)}
            type={type}
            formID={id}
          />
        ) : (
          <CommunityListFiles
            onEdit={(row) => setSelectedFile(row)}
            onDelete={(row) => setDeleteItem(row.id?.toString())}
            onStatusChange={(row, status) =>
              console.log('Status Change', row, status)
            }
            type={type}
            formID={id}
            page={page}
            setPage={setPage}
          />
        )}
      </div>

      <Dialog open={!!deleteItem} onOpenChange={() => setDeleteItem(null)}>
        <DialogOverlay className='fixed inset-0 bg-black/50' />
        <DialogContent className='fixed top-1/2 left-1/2 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-lg'>
          <DialogHeader>
            <DialogTitle>{t('common.confirm')}</DialogTitle>
            <DialogDescription>
              {t('community.fileManagement.confirmDeleteFile')}
            </DialogDescription>
          </DialogHeader>
          <div className='flex justify-end space-x-2'>
            <Button variant='outline' onClick={() => setDeleteItem(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant='destructive'
              onClick={() =>
                deleteFile({
                  community_id: id,
                  file_id: deleteItem as string,
                })
                  .then(() => {
                    setDeleteItem(null)
                    toast.success(t('community.fileManagement.fileDeleted'), {
                      duration: 3000,
                    })
                  })
                  .catch((error) => {
                    console.error('Delete failed:', error)
                    toast.error(t('community.fileManagement.deleteFailed'), { duration: 3000 })
                  })
              }
              disabled={isPending}
            >
              {isPending && <Loader2 className='h-4 w-4 animate-spin' />} {t('common.delete')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
