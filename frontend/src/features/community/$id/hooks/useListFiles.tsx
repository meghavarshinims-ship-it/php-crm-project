import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { listFiles } from '../../api/list-files'

export default function useListFiles() {
  const { id } = useParams({
    from: '/$identifier/_authenticated/community/$id/',
  })
  return useQuery({
    queryKey: ['list-community-files'],
    queryFn: () => listFiles({ community_id: id }),
  })
}
