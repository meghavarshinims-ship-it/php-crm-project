import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { listFiles } from '../api/list-files'

export default function useListFiles(page:number) {

   const { id } = useParams({ strict: false })
   

  return useQuery({
    queryKey: ['list-homes-files',id,page],
     queryFn: () => listFiles({ homes_id: id || '',page }),
  })
}
