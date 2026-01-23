import { LoaderCircle, Cloud } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { GoogleDriveIcon } from '@/components/icons/custom-icons'
import { useConnectStorage } from '../hooks/useConnectStorage'
import { usePermissionStore } from '@/stores/permissionStore'
import { useTranslation } from "react-i18next"
import { STORAGE_PROVIDERS } from '../types'


export function ConnectionView() {
  const { mutateAsync: connect, isPending } = useConnectStorage()
  const handleConnect = async (provider: STORAGE_PROVIDERS) => {
    console.log(`Connecting to ${provider}...`)
    await connect(provider)
  }

  const { t } = useTranslation();

  const permission = usePermissionStore((state) => state.permissions);
  return (
    <div className='flex min-h-screen items-center justify-center bg-gray-50'>
      <Card className='mx-4 w-full max-w-md'>
        <CardContent className='space-y-6 p-8 text-center'>
          <div className='space-y-2'>
            <h1 className='text-2xl font-semibold text-gray-900'>
              {t("assets.connect_storage")}
            </h1>
            <p className='text-gray-600'>
              {t("assets.storage_desc")}
            </p>
          </div>

          <div className='space-y-3'>
            {permission.includes('media_storage.add') && (
              <>
                <Button
                  onClick={() => handleConnect(STORAGE_PROVIDERS.GOOGLE_DRIVE)}
                  className='w-full'
                  size='lg'
                >
                  {isPending ? (
                    <LoaderCircle className='h-4 w-4 animate-spin' />
                  ) : (
                    <GoogleDriveIcon size={30} />
                  )}
                  {t("assets.connect_google_drive")}
                </Button>

                <Button
                  onClick={() => handleConnect(STORAGE_PROVIDERS.DROPBOX)}
                  className='w-full'
                  size='lg'
                  variant="outline"
                >
                  {isPending ? (
                    <LoaderCircle className='h-4 w-4 animate-spin' />
                  ) : (
                    <Cloud className="mr-2 h-6 w-6 text-blue-600" />
                  )}
                  {t("assets.connect_dropbox", "Connect Dropbox")}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

