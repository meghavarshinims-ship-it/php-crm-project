import axios from 'axios'

export const saveCommunity = async (body: any) => {
    const { data } = await axios.post(`/model-homes`, body);
    return data.data;
};

// export const getModelHomes = async () => {
//   const { data } = await axios.get(`/model-homes`);
//   return data.data;
// };
// export const getModelHomesById = async (id: number) => {
//   const { data } = await axios.get(`/model-homes/${id}`);
//   return data.data;
// };
export const createModelHome = async (modelHomeData: any) => {
  const { data } = await axios.post(`/model-homes`, modelHomeData);
  return data.data;
}
// export const updateModelHome = async (id: number | string, payload: any) => {
//   const { data } = await axios.put(`/model-homes/${id}`, payload);
//   return data;
// };
// export const searchModelHomes = async (params?: { q?: string; is_active?: number }) => {
//   const { data } = await axios.get('/model-homes', { params });
//   return data.data;
// };
