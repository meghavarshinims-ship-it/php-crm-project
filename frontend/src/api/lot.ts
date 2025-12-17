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

export interface LotFilters {
  status?: string;
  buyerName?: string;
  agent?: string;
  homeType?: string;
}

export const getLots = async (filters: LotFilters = {},page:number,id:number,lang?: string) => {

    const params: Record<string, any> = {};

  if (filters.status) params.lot_status_id = filters.status;
  if (filters.buyerName) params.lot_number = filters.buyerName;
  if (page) params.page = page;
  if (id) params.community_id = id;
  if (filters.agent) params.agent = filters.agent;
  if (filters.homeType) params.home_type = filters.homeType;
  if (lang) params.lang = lang;
  const { data } = await axios.get(`/lots`,{params});
  return data;
};

export const getLotInfo = async (id:string) => {
  const { data } = await axios.get(`/lots/${id}`);
  return data.data;
};

export const createLot = async (payload: any) => {
  const { data } = await axios.post(`/lots`, payload);
  return data;
};

export const updateLot = async (id: number | string, payload: any) => {
  const { data } = await axios.put(`/lots/${id}`, payload);
  return data;
};

export const deleteLot = async (lotId: number) => {
  const { data } = await axios.delete(`/lots/${lotId}`);
  return data;
};



export const uploadFile= async (lotId: string, payload: any) => {
  const { data } = await axios.post(`/lots/${lotId}/files/upload`, payload);
  return data;
};


export const getFiles= async (lotId: string, category: string) => {
  const { data } = await axios.get(`/lots/${lotId}/files?collection_name=${category}`, );
  return data;
};


export const deleteFiles = async (lotId: string, payload: any) => {
  const { data } = await axios.post(`/lots/${lotId}/files`,payload );
  return data;
};


export const getContacts = async (q:string) => {

   const params: Record<string, any> = {};
  if (q) params.name = q;
  const { data } = await axios.get(`/contacts`,{params});
  return data.data;
};

export const getSalesAgent = async (q:string) => {
   const params: Record<string, any> = {};
  if (q) params.q = q;
  const { data } = await axios.get(`/employees/sales_agents`,{params});
  return data.data;
};

export const getSupervisor = async (q:string) => {
   const params: Record<string, any> = {};
  if (q) params.q = q;
  const { data } = await axios.get(`/employees/supervisors`,{params});
  return data.data;
};