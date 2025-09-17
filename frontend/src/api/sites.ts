import axios from 'axios';


export const createEdificeAccount = async (): Promise<any> => {
  const { data } = await axios.post<{ data: any }>(`/edifice/create-account`)
  return data.data
}

export const getEdificeStatus = async (): Promise<any> => {
  const { data } = await axios.get<{ data: any }>(`/edifice/status`);
  return data.data;
};

export const ssoLoginEdifice = async (): Promise<any> => {
  const { data } = await axios.post<{ data: any }>(`/edifice/sso-login`, );
  return data.data;
};