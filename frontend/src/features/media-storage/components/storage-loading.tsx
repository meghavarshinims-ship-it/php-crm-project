import { Loader2 } from 'lucide-react'
import { useTranslation } from "react-i18next"


export function StorageLoading({ targetProvider }: { targetProvider?: string | null }) {
  const { t } = useTranslation();

  // Format provider name (e.g. google_drive -> Google Drive)
  const providerName = targetProvider
    ? targetProvider.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
    : '';

  return (
    <div className='bg-background/80 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm h-full'>
      <div className='bg-card mx-4 w-full max-w-sm rounded-lg border p-8 shadow-lg'>
        <div className='flex flex-col items-center space-y-4'>
          <div className='relative'>
            <Loader2 className='text-primary h-8 w-8 animate-spin' />
          </div>
          <div className='space-y-2 text-center'>
            <h3 className='text-foreground text-lg font-semibold'>
              {targetProvider ? `${t("assets.switching_to", "Switching to")} ${providerName}` : t("assets.update_message")}
            </h3>
            <p className='text-muted-foreground text-sm'>
              {targetProvider ? t("assets.please_wait", "Please wait while we connect your storage.") : t("assets.update_desc")}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
