import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'
import MediaStorage from '@/features/media-storage/index'

const Protected = withAuth(MediaStorage, 'media_storage.view')

export const Route = createFileRoute(
  '/$identifier/_authenticated/media-storage/$storage/$folderId/'
)({
  component: Protected,
})
