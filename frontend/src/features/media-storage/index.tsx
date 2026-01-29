import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { MediaStorageProvider } from './context/media-storage-context'
import MediaStorage from './media-storage'
import { useTranslation } from "react-i18next"


export default function MediaStorageLayout() {
  const { identifier,folderId } = useParams({ strict: false })
                const { t } = useTranslation();

  const backUrl = !folderId || folderId === "home"
  ? `/${identifier}/`
  : undefined;
  return (
    <MediaStorageProvider>
     <PageHeader
      className='border-b'
      showBackButton
      backTo={backUrl}
      >
      {t("assets.header_assets")}
      </PageHeader>
      <Main className=' bg-white pt-3 pl-1 sm:pl-3'>
        <div className='pl-2 pr-4 pb-2 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t("assets.header_assets")} </h1>
        </div>
        <MediaStorage />
      </Main>
    </MediaStorageProvider>
  )
}
