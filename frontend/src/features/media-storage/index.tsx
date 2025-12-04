import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { MediaStorageProvider } from './context/media-storage-context'
import MediaStorage from './media-storage'

export default function MediaStorageLayout() {
  const { identifier,folderId } = useParams({ strict: false })

  const backUrl = !folderId || folderId === "home"
  ? `/${identifier}/`
  : undefined;
  return (
    <MediaStorageProvider>
     <PageHeader
      showBackButton
      backTo={backUrl}
      >
       Assets
      </PageHeader>
      <Main className=' bg-white pt-3 pl-3'>
        <MediaStorage />
      </Main>
    </MediaStorageProvider>
  )
}
