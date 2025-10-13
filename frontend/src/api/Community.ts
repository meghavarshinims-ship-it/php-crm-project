import axios from "axios";

export const saveCommunity = async (body: any, key: string) => {
    const headers = { headers: { "Content-Type": "application/json" } }
    const { data } = await axios.post(`/communities`, body, key ? headers : {});
    return data.data;
};

export const updateCommunity = async (id: number, body: any, key: string) => {
    const headers = { headers: { "Content-Type": "application/json" } }
    const { data } = await axios.post(`/communities/${id}`, body, key ? headers : {});
    return data.data;
}



export const getAllCommunity = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/communities`);
    return data.data;
};


export const getAllPropertyTypeCategory = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/product-type-categories`);
    return data.data;
};

export const getAllCommunityStatus = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/statuses`);
    return data.data;
};

export const getAllCommunityModalHome = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/model-homes?limit=all`);
    return data.data;
};

export const getAllCommunityHomeDesigns = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/home-designs?limit=all`);
    return data.data;
};

export const getAllCommunityRegions = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/regions?limit=all`);
    return data.data;
};
export const getCommunitySearchTemplateValues = async (value: any) => {
    const { data } = await axios.get(`/communities?name=${value}`);
    return data.data;
};


export const getIndividualCommunity = async (communityId: number): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/communities/${communityId}`);
    return data.data;
};

export const deleteCommunity = async (id: number) => {
    const { data } = await axios.delete(`/communities/${id}`);
    return data.data;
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

export const getHomeDesignStories = async () => {
  const { data } = await axios.get(`/get-home-designs-stories`);
  return data.data;
};


export const deleteVideo = async (id: number) => {
  const { data } = await axios.delete(`/file-delete/${id}`, {
    data: { fileId: id },
  });
  return data.data;
};
