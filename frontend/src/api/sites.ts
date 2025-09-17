import axios from 'axios';


export const createEdificeAccount = async (): Promise<any> => {
  const { data } = await axios.post<{ data: any }>(`/edifice/create-account`)
  return data.data
}

export const getEdificeStatus = async (): Promise<any> => {
  const { data } = await axios.get<{ data: any }>(`/edifice/status`);
  return data.data;
};

export const disconnectEdificeAccount = async (): Promise<any> => {
  const { data } = await axios.post<{ data: any }>(`/edifice/disconnect`);
  return data.data;
};