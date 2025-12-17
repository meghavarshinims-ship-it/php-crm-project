import axios from 'axios'

export const listInfo = async (tab: string, page: number = 1, lang?: string) => {
  const { data } = await axios.get(`/${tab}`, {
    params: { page, lang }, // send page and lang as query parameters
  });
  return data;
};

interface UpdatePayload {
  id: number;
  name?: string;
  status?: string;
  title?: string;
}

export async function updateInfo(tab: string, payload: UpdatePayload) {
  const res = await axios.put(`/${tab}/${payload.id}`, payload);
  return res.data;
}

export async function deleteInfo(tab: string, id: number) {
  const res = await axios.delete(`/${tab}/${id}`);
  return res.data;
}

export interface CreatePayload {
  name?: string;
  status?: string;
  title?: string;
}

export const createInfo = async (tab: string, payload: CreatePayload) => {
  const res = await axios.post(`/${tab}`, payload);
  return res.data;
};