import axios from 'axios'
import { FileItem,Meta } from '../types'

type Params = {
  community_id: string
}
/*
export const listFiles = async (params: Params) => {
  const { data } = await axios.get<{ data: FileItem[] }>(
    `/community-file-management/${params.community_id}/files`
  )

  return data
}
  */

export const listFiles = async (params: Params & { page?: number }) => {
  const response = await axios.get<{
    code: number;
    message: string;
    data: {
      data: FileItem[];
      meta: Meta;
    };
  }>(`/community-file-management/${params.community_id}/files`, {
    params: {
      page: params.page ?? 1, // default to page 1 if not provided
    },
  });

  const payload = response.data.data;

  return {
    files: payload.data,
    meta: payload.meta,
  };
};



