import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { GoogleDriveIcon } from '@/components/icons/custom-icons'
import { useConnectStorage } from '../hooks/useConnectStorage'
import { usePermissionStore } from '@/stores/permissionStore'

export function ConnectionView() {
  const { mutateAsync: connect, isPending } = useConnectStorage()
  // const { mutateAsync: connectFilesentry } = useConnectFilesentry()

  const handleConnectGoogleDrive = async () => {
    console.log('Connecting to Google Drive...')
    // Add Google Drive connection logic here
    await connect()
  }

  // const handleConnectFilesEntry = async () => {
  //   // console.log('Files-entry coming soon...')
  //   // Placeholder for future files-entry connection
  //   await connectFilesentry()
  // }
const permission = usePermissionStore((state) => state.permissions);
  return (
    <div className='flex min-h-screen items-center justify-center bg-gray-50'>
      <Card className='mx-4 w-full max-w-md'>
        <CardContent className='space-y-6 p-8 text-center'>
          <div className='space-y-2'>
            <h1 className='text-2xl font-semibold text-gray-900'>
              Connect Your Storage
            </h1>
            <p className='text-gray-600'>
              Choose a storage provider to get started with file management
            </p>
          </div>

          <div className='space-y-3'>
             {permission.includes('media_storage.add') && 
            <Button
              onClick={handleConnectGoogleDrive}
              className='w-full'
              size='lg'
            >
              {isPending ? (
                <LoaderCircle className='h-4 w-4 animate-spin' />
              ) : (
                <GoogleDriveIcon size={30} />
              )}
              Connect Google Drive
            </Button>
}

            {/* <Button
              onClick={handleConnectFilesEntry}
              variant='outline'
              className='w-full bg-transparent'
              size='lg'
            >
              Connect Filesentry */}
              {/* <span className='ml-2 rounded bg-gray-100 px-2 py-1 text-xs text-gray-600'>
                Coming Soon
              </span> */}
            {/* </Button> */}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
