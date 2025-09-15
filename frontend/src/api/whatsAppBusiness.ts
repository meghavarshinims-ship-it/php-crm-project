import axios from 'axios';

export const getWhatsappOpen = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/integrations/whatsapp/status`);
    console.log("dataaaaa-------->", data);

    return data.data;
};

export const getAllWhatsappTemplates = async (): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/whatsapp-templates`);
    return data.data;
};

export const getAllWhatsappTemplatesPost = async (body: any) => {
    const { data } = await axios.post(`/whatsapp-templates`, body);
    return data.data;
};

export const deleteWhatsppTemplate = async (id: number) => {
    const { data } = await axios.delete(`/whatsapp-templates/${id}`);
    return data.data;
};

export const updateWhatsppTemplate = async (id: number, body: any) => {
    const { data } = await axios.put(`/whatsapp-templates/${id}`, body);
    return data.data;
};