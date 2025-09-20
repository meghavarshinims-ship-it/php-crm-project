import axios from 'axios';

export const getWhatsappOpen = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/integrations/whatsapp/status`);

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

export const getViewTemplateById = async (id: number) => {
    const { data } = await axios.get(`/whatsapp-templates/${id}/report`);
    return data.data;
};

export const updateTemplateById = async (id: number, body: any, key: string) => {
    const headers = { headers: { "Content-Type": "multipart/form-data" } }
    const { data } = await axios.post(`/whatsapp-templates/${id}`, body, key ? headers : {});
    return data.data;
}

export const getMetaBusinessStatus = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/whatsapp/meta-business-status`);
    return data.data;
};

// export const getBusinessAnalticsSummary = async (): Promise<any> => {
//     const { data } = await axios.get<{ data: any }>(`/whatsapp-templates/analytics/summary?start_date=2025-08-12`);
//     return data.data;
// };

