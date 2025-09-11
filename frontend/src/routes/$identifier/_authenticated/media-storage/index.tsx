import { createFileRoute } from '@tanstack/react-router'
import MediaStorage from '@/features/media-storage'

export const Route = createFileRoute(
  '/$identifier/_authenticated/media-storage/'
)({
  validateSearch: (search) => ({
    page: Number(search.page ?? 1),
    per_page: Number(search.per_page ?? 10),
    folder: search.folder as string | undefined,
    search: search.search as string | undefined,
    sort: search.sort as string | undefined,
    order: (search.order as 'asc' | 'desc') ?? 'asc',
    pageToken: search.pageToken as string | null | undefined,
    prevPageToken: search.prevPageToken as string | null | undefined,
    trashView: search.trashView as boolean | undefined,
  }),
  component: MediaStorage,
})
