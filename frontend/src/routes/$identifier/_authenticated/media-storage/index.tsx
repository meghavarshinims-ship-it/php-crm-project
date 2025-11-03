import { createFileRoute, redirect } from '@tanstack/react-router'
import { STORAGE_PROVIDERS } from '@/features/media-storage/types'

export const Route = createFileRoute(
  '/$identifier/_authenticated/media-storage/'
)({
  loader(ctx) {
    redirect({
      to: '/$identifier/media-storage/$storage/$',
      params: {
        identifier: ctx.params.identifier,
        storage: STORAGE_PROVIDERS.FILESENTRY,
        _splat: '',
      },
      search: {
        page: 1,
        per_page: 10,
        sortBy: undefined,
        sortDirection: 'asc',
        pageToken: undefined,
        prevPageToken: undefined,
        trashView: undefined,
        search: undefined,
      },
    })
  },
})
