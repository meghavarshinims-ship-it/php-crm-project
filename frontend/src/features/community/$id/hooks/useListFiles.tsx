import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { listFiles } from '../../api/list-files'

export default function useListFiles(page:number) {
  const { id } = useParams({
    from: '/$identifier/_authenticated/community/$id/',
  })

  console.log(page+"11111")
  return useQuery({
    queryKey: ['list-community-files',id,page],
    queryFn: () => listFiles({ community_id: id || '',page }),
  })
}


