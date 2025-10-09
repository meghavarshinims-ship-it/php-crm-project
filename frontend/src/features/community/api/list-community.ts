import axios from 'axios'
import { CommunityResponse } from '../types'

type Params = {
  page: number
  q?: string
  status?: string
  statusAI?:string
  region?:string,
  agent?:string
}
export const listCommunity = async (params: Params) => {
  const queryParams: Record<string, any> = {
    page: params.page,
    limit: 10,
  };

  if (params?.status && params.status.trim().toLowerCase() !== 'all') {
    queryParams.status_id = params.status;
  }


  if (params?.statusAI !== undefined && params.statusAI !== null && params.statusAI !== '') {
    queryParams.status_c = Number(params.statusAI);
  }

  if (params?.region !== undefined && params.region !== null && params.region !== '') {
    queryParams.region_id = Number(params.region);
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
