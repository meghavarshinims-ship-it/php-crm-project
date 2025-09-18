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
export const createLinqhiveAccount = async (): Promise<any> => {
  const { data } = await axios.post<{ data: any }>(`/linkhive/create-account`)
  return data.data
}

export const getLinqhiveStatus = async (): Promise<any> => {
  const { data } = await axios.get<{ data: any }>(`/linkhive/status`);
  return data.data;
};

export const disconnectLinqhiveAccount = async (): Promise<any> => {
  const { data } = await axios.post<{ data: any }>(`/linkhive/disconnect`);
  return data.data;
};

export const syncLinqhiveProfile = async (): Promise<any> => {
  const { data } = await axios.post<{ data: any }>(`/linkhive/sync-profile`);
  return data.data;
};
