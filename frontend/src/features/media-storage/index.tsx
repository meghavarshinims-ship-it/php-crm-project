import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { MediaStorageProvider } from './context/media-storage-context'
import MediaStorage from './media-storage'

export default function MediaStorageLayout() {
  const { identifier } = useParams({ strict: false })

  return (
    <MediaStorageProvider>
      <PageHeader showBackButton backTo={`/${identifier}/`}>
        Media Storage
      </PageHeader>
      <Main className='h-screen bg-white pt-3 pl-3'>
        <MediaStorage />
      </Main>
    </MediaStorageProvider>
  )
}
