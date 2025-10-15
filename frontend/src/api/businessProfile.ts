import axios from 'axios';

export const getSuperAdmindetils = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/business-profile`);
    return data.data;
};

export const getBusinessLogo = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/business-logo`);
    return data.data;
};


export const updateBusiness = async (body: any) => {
    const { data } = await axios.post(`/business-profile`, body);
    return data.data;
};

export const updateBusinessLogo = async (body: any) => {
    const { data } = await axios.post(`/business-logo`, body);
    return data.data;
};

export const getAllCountries = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/countries`);
    return data.data;
};

export const getAllState = async (countryId: number): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/states/${countryId}`);
    return data.data;
};

export const getAllCity = async (stateId: number): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/cities/${stateId}`);
    return data.data;
};

export const getAllTime = async (limit: number | "all" = "all"): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/timezones?limit=${limit}`);
    return data.data;
};

export const getAllBusinessType = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/business-types`);
    return data.data;
};

export const getAllBusinessIndustry = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/business-industries`);
    return data.data;
};

export const getAllBusinessRegIdTypes = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/business-registration-types`);
    return data.data;
};

export const getAllBusinessRegions = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/business-regions`);
    return data.data;
};

export const getFaviconLogo = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/business-favicon`, { responseType: 'arraybuffer' });
    return data;
};