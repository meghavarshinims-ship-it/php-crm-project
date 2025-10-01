import axios from 'axios'

/*export const saveCommunity = async (body: any) => {
    const { data } = await axios.post(`/model-homes`, body);
    return data.data;
};*/

type ModelHomeFilters = {
  status?: string;
  search?: string;
  community_id?: string | number;
  design_id?: string | number;
};

 export const getModelHomes = async (filters: ModelHomeFilters) => {
  const params: Record<string, string | number> = {};

if (filters.status && filters.status !== '') {
  params.status = filters.status  ==='active' ? 1:0;
}

if (filters.search && filters.search !== '') {
  params.search = filters.search;
}

if (filters.community_id && filters.community_id !== '') {
  params.community_id = filters.community_id;
}

if (filters.design_id && filters.design_id !== '') {
  params.design_id = filters.design_id;
}

// Now use params in axios
const { data } = await axios.get('/model-homes', { params });
return data;

 };
 export const getModelHomesById = async (id: number) => {
   const { data } = await axios.get(`/model-homes/${id}`);
   return data.data;
 };

export const createModelHome = async (modelHomeData: any) => {
  const { data } = await axios.post(`/model-homes`, modelHomeData);
  return data.data;
}
 export const updateModelHome = async (id: number | string, payload: any) => {
   const { data } = await axios.put(`/model-homes/${id}`, payload);
   return data;
 };

  export const deleteModelHome = async (id: number) => {
   const { data } = await axios.delete(`/model-homes/${id}`);
   return data.data;
 };
 
// export const searchModelHomes = async (params?: { q?: string; is_active?: number }) => {
//   const { data } = await axios.get('/model-homes', { params });
//   return data.data;
// };
