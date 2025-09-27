import axios from 'axios'


export const getHomeDesign = async () => {
  const { data } = await axios.get(`/get-home-designs`);
  return data.data;
};


export const getHomeDesignStories = async () => {
  const { data } = await axios.get(`/get-home-designs-stories`);
  return data.data;
};


export const getLotStatus = async () => {
  const { data } = await axios.get(`/lot-statuses`);
  return data.data;
};


export const getLotInfo = async (id:string) => {
  const { data } = await axios.get(`/lots/${id}`);
  return data.data;
};

export const updateLot = async (id: number | string, payload: any) => {
  const { data } = await axios.put(`/lots/${id}`, payload);
  return data;
};