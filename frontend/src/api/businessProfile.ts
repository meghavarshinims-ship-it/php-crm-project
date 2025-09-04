import axios from 'axios';

const API_URL = `${import.meta.env.VITE_API_BASE_URL}/v1`;

export const getSuperAdmindetils = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`${API_URL}/business-profile`);
    return data.data;
};

export const updateBusiness = async (body: any) => {
    const { data } = await axios.post(`${API_URL}/business-profile`, body);
    return data.data;
};

export const updateBusinessLogo = async (body: any) => {
    const { data } = await axios.post(`${API_URL}/business-logo`, body);
    return data.data;
};

export const getAllCountries = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`${API_URL}/countries`);
    return data.data;
};

export const getAllState = async (countryId: number): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`${API_URL}/states/${countryId}`);
    return data.data;
};

export const getAllCity = async (stateId: number): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`${API_URL}/cities/${stateId}`);
    return data.data;
};

export const getAllTime = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`${API_URL}/timezones`);
    return data.data;
};

export const getAllBusinessType = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`${API_URL}/business-types`);
    return data.data;
};

export const getAllBusinessIndustry = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`${API_URL}/business-industries`);
    return data.data;
};

export const getAllBusinessRegIdTypes = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`${API_URL}/business-registration-types`);
    return data.data;
};

export const getAllBusinessRegions = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`${API_URL}/business-regions`);
    return data.data;
};