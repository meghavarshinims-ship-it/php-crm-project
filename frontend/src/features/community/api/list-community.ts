import axios from 'axios'
import { CommunityResponse } from '../types'

type Params = {
  page: number
  q?: string
  statusAI?:string
  agent?:string
}
export const listCommunity = async (params: Params) => {
  const queryParams: Record<string, any> = {
    page: params.page,
    limit: 10,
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



export const deleteCommunity = async (id: number) => {
  const { data } = await axios.delete(`/communities/${id}`)
  return data
}
