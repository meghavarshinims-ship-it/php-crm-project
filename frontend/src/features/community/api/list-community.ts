import axios, {AxiosResponse} from 'axios'
import { CommunityResponse } from '../types'

type Params = {
  page: number
  q?: string
  statusAI?:string
  agent?:string
  lang?: string
}
export const listCommunity = async (params: Params) => {
  const queryParams: Record<string, any> = {
    page: params.page,
    limit: 10,
    lang: params.lang,
  };


  if (params?.statusAI !== undefined && params.statusAI !== null && params.statusAI !== '') {
    queryParams.status_c = Number(params.statusAI);
  }


  if (params?.agent !== undefined && params.agent !== null && params.agent !== '') {
    queryParams.sales_agent_id = Number(params.agent);
  }

  if (params?.q?.trim().length) {
    queryParams.name = params.q.trim();
  }

  const { data } = await axios.get<CommunityResponse>('/communities', {
    params: queryParams,
  });

  return data;
};

interface ExportParams {
  type: 'PDF' | 'CSV'
  limit?: string
  filters?: {
    page?: number
    statusAI?: string | number
    agent?: string | number
    q?: string
  }
}

export const exportCommunity = async ({
  type,
  limit = 'all',
  filters = {},
}: ExportParams): Promise<AxiosResponse<Blob>> => {
  const queryParams: Record<string, any> = {
    type,
    limit,
  }


  if (filters.page) queryParams.page = filters.page
  if (filters.statusAI !== undefined && filters.statusAI !== null && filters.statusAI !== '')
    queryParams.status_c = Number(filters.statusAI)
  if (filters.agent !== undefined && filters.agent !== null && filters.agent !== '')
    queryParams.sales_agent_id = Number(filters.agent)
  if (filters.q?.trim().length) queryParams.name = filters.q.trim()

  // 📨 Send request
  return await axios.post('/export-communities', {}, {
    params: queryParams,
    responseType: 'blob', // important for binary file data
  })
}


export const deleteCommunity = async (id: number) => {
  const { data } = await axios.delete(`/communities/${id}`)
  return data
}
