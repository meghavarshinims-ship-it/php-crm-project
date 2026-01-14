import axios from 'axios';

export const getSuperAdmindetils = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/business-profile-list`);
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

export const getAllCountries = async (lang: string): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/countries`, {
        params: { lang }
    });
    return data.data;
};

export const getAllState = async (countryId: number, lang: string): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/states/${countryId}`, {
        params: { lang }
    });
    return data.data;
};

export const getAllCity = async (stateId: number, lang: string): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/cities/${stateId}`, {
        params: { lang }
    });
    return data.data;
};

export const getAllTime = async (limit: number | "all" = "all"): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/timezones?limit=${limit}`);
    return data.data;
};

export const getAllBusinessType = async (lang:string): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/business-types?lang=${lang}`);
    return data.data;
};

export const getAllBusinessIndustry = async (lang:string): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/business-industries?lang=${lang}`);
    return data.data;
};

export const getAllBusinessRegIdTypes = async (lang:string): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/business-registration-types?lang=${lang}`);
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