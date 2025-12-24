import { useQuery } from '@tanstack/react-query'
import { listFiles } from '../../api/list-files'

export default function useListFiles(page:number,type:string,formID:string, lang: string) {
 

  return useQuery({
    queryKey: ['list-community-files',type,formID,page, lang],
    queryFn: () => listFiles({ type:type, community_id: formID || '',page, lang }),
  })
}


