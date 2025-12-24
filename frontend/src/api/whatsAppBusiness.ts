import axios from 'axios';

export const getWhatsappOpen = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/integrations/whatsapp/status`);

    return data.data;
};

export const getAllWhatsappTemplates = async (lang?: string): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/whatsapp-templates`, {params: { lang }});
    return data.data;
};

export const getAllWhatsappTemplatesPost = async (body: any, key: string) => {
    const headers = { headers: { "Content-Type": "multipart/form-data" } }
    const { data } = await axios.post(`/whatsapp-templates`, body, key ? headers : {});
    return data.data;
};

export const deleteWhatsppTemplate = async (id: number) => {
    const { data } = await axios.delete(`/whatsapp-templates/${id}`);
    return data.data;
};

export const getEditTemplateById = async (id: number) => {
    const { data } = await axios.get(`/whatsapp-templates/${id}`);
    return data.data;
};

export const getSearchTemplateValues = async (value: any) => {
    const { data } = await axios.get(`/whatsapp-templates?search=${value}`);
    return data.data;
};

export const getViewTemplateById = async (id: number,lang?: string) => {
    const { data } = await axios.get(`/whatsapp-templates/${id}/report?lang=${lang}`);
    return data.data;
};

export const updateTemplateById = async (id: number, body: any, key: string) => {
    const headers = { headers: { "Content-Type": "multipart/form-data" } }
    const { data } = await axios.post(`/whatsapp-templates/${id}`, body, key ? headers : {});
    return data.data;
}

export const getMetaBusinessStatus = async (lang?: string): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/whatsapp/meta-business-status`, {params: { lang }});
    return data.data;
};

export const getBusinessAnalticsSummary = async (start_date: any, end_date: any, id: any,lang?: string): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/whatsapp-templates/${id}/report?start_date=${start_date}&end_date=${end_date}&lang=${lang}`);
    return data.data;
};

