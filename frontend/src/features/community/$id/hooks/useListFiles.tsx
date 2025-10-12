import { useQuery } from '@tanstack/react-query'
import { listFiles } from '../../api/list-files'

export default function useListFiles(page:number,type:string,formID:string) {
 

  return useQuery({
    queryKey: ['list-community-files',type,formID,page],
    queryFn: () => listFiles({ type:type, community_id: formID || '',page }),
  })
}


