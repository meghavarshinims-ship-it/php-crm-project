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
    const { data } = await axios.get<{ data: any }>(`/model-homes`);
    return data.data;
};

export const getAllCommunityHomeDesigns = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/home-designs`);
    return data.data;
};

export const getAllCommunityRegions = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/regions`);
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