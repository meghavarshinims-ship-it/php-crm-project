import { useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { GoogleDriveIcon } from '@/components/icons/custom-icons'
import { useConnectStorage } from '../hooks/useConnectStorage'
import { usePermissionStore } from '@/stores/permissionStore'
import { useTranslation } from "react-i18next"
import { STORAGE_PROVIDERS } from '../types'


import { useMediaStorage } from '../context/media-storage-context'

export function ConnectionView() {

  const { mutateAsync: connect, isPending } = useConnectStorage()
  const { storageProvider, handleChangeDrive, updatingStorageProvider } = useMediaStorage()
  const [loadingProvider, setLoadingProvider] = useState<STORAGE_PROVIDERS | null>(null)

  const rawProvider = storageProvider?.provider
  const isConnected = storageProvider?.connected

  const parsedStorage = (!rawProvider || rawProvider.toLowerCase() === 'none' || !isConnected)
    ? STORAGE_PROVIDERS.NONE
    : rawProvider.toUpperCase().replace(/-/g, '_') as STORAGE_PROVIDERS

  const handleConnect = async (provider: STORAGE_PROVIDERS) => {
    try {
      setLoadingProvider(provider)
      console.log(`Connecting to ${provider}...`)
      await connect(provider)
    } finally {
      setLoadingProvider(null)
    }
  }

  const handleSwitch = async (provider: STORAGE_PROVIDERS) => {
    try {
      setLoadingProvider(provider)
      await handleChangeDrive(provider)
    } finally {
      setLoadingProvider(null)
    }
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
                {(parsedStorage === STORAGE_PROVIDERS.GOOGLE_DRIVE || parsedStorage === STORAGE_PROVIDERS.NONE || !parsedStorage) && (
                  <Button
                    onClick={() => storageProvider?.is_google_connected
                      ? handleSwitch(STORAGE_PROVIDERS.GOOGLE_DRIVE)
                      : handleConnect(STORAGE_PROVIDERS.GOOGLE_DRIVE)
                    }
                    className='w-full'
                    size='lg'
                    disabled={(isPending || updatingStorageProvider) && loadingProvider === STORAGE_PROVIDERS.GOOGLE_DRIVE}
                  >
                    {(isPending || updatingStorageProvider) && loadingProvider === STORAGE_PROVIDERS.GOOGLE_DRIVE ? (
                      <LoaderCircle className='h-4 w-4 animate-spin' />
                    ) : (
                      <GoogleDriveIcon size={20} />
                    )}
                    {storageProvider?.is_google_connected ? t("assets.switch_to_google_drive", "Switch to Google Drive") : t("assets.connect_google_drive")}
                  </Button>
                )}

                {(parsedStorage === STORAGE_PROVIDERS.DROPBOX || parsedStorage === STORAGE_PROVIDERS.NONE || !parsedStorage) && (
                  <Button
                    onClick={() => storageProvider?.is_dropbox_connected
                      ? handleSwitch(STORAGE_PROVIDERS.DROPBOX)
                      : handleConnect(STORAGE_PROVIDERS.DROPBOX)
                    }
                    className='w-full'
                    size='lg'
                    variant="outline"
                    disabled={(isPending || updatingStorageProvider) && loadingProvider === STORAGE_PROVIDERS.DROPBOX}
                  >
                    {(isPending || updatingStorageProvider) && loadingProvider === STORAGE_PROVIDERS.DROPBOX ? (
                      <LoaderCircle className='h-4 w-4 animate-spin' />
                    ) : (
                      <svg
                        className="mr-2 h-6 w-6 text-[#0061FE]"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        role="img"
                        aria-label="Dropbox"
                      >
                        <path d="M6 1.5l-6 4.5 6 4.5 6-4.5-6-4.5zm6 13.5l-6 4.5-6-4.5 6-4.5 6 4.5zm-6 6l6-4.5 6 4.5-6 4.5-6-4.5zm12-18l-6 4.5 6 4.5 6-4.5-6-4.5zm0 9l-6 4.5 6 4.5 6-4.5-6-4.5z" />
                      </svg>
                    )}
                    {storageProvider?.is_dropbox_connected ? t("assets.switch_to_dropbox", "Switch to Dropbox") : t("assets.connect_dropbox", "Connect Dropbox")}
                  </Button>
                )}
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

