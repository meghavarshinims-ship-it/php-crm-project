import axios from 'axios';

export const getWhatsappOpen = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/integrations/whatsapp/status`);

    return data.data;
};

export const getAllWhatsappTemplates = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/whatsapp-templates`);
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