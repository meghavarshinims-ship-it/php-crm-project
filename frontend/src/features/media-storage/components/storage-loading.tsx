import { Loader2 } from 'lucide-react'
import { useTranslation } from "react-i18next"


export function StorageLoading() {
    const { t } = useTranslation();

  return (
    <div className='bg-background/80 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm h-full'>
      <div className='bg-card mx-4 w-full max-w-sm rounded-lg border p-8 shadow-lg'>
        <div className='flex flex-col items-center space-y-4'>
          <div className='relative'>
            <Loader2 className='text-primary h-8 w-8 animate-spin' />
          </div>
          <div className='space-y-2 text-center'>
            <h3 className='text-foreground text-lg font-semibold'>
             {t("assets.update_message")}
            </h3>
            <p className='text-muted-foreground text-sm'>
             {t("assets.update_desc")}
            </p>
          </div>
          <div className='bg-muted h-2 w-full rounded-full'>
            <div className='bg-primary h-2 w-3/4 animate-pulse rounded-full'></div>
          </div>
        </div>
      </div>
    </div>
  )
}
