import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'
import MediaStorage from '@/features/media-storage/index'

const Protected = withAuth(MediaStorage, 'media_storage.view')

export const Route = createFileRoute(
  '/$identifier/_authenticated/media-storage/$storage/$/'
)({
  component: Protected,
  validateSearch: (search) => {
    return {
      page: Number(search.page ?? 1),
      per_page: Number(search.per_page ?? 10),
      sortBy: search.sort_by as string | undefined,
      sortDirection: (search.sort_direction as 'asc' | 'desc') ?? 'asc',
      pageToken: search.pageToken as string | null | undefined,
      prevPageToken: search.prevPageToken as string | null | undefined,
      trashView: search.trashView as boolean | undefined,
      search: search.search as string | undefined,
    }
  },
})
