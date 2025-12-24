import axios from 'axios';

export const getWhatsappPhoneNumbers = async (lang?: string): Promise<any> => {
  const { data } = await axios.get<{ code: number; message: string; data: any[] }>(
    `/whatsapp-phone-numbers`, {params: { lang }}
  );
  return data.data;
};

export const addWhatsappPhoneNumber = async (body: any): Promise<any> => {
  const { data } = await axios.post<{ code: number; message: string; data: any }>(
    `/whatsapp-phone-numbers`,
    body
  );
  return data.data;
};

export const deleteWhatsappPhoneNumber = async (id: number): Promise<any> => {
  const { data } = await axios.delete<{ code: number; message: string; data: any }>(
    `/whatsapp-phone-numbers/${id}`
  );
  return data.data;
};

export const searchWhatsappPhoneNumbers = async (searchTerm: string = ""): Promise<any> => {
  const url = searchTerm
    ? `/whatsapp-phone-numbers?search=${encodeURIComponent(searchTerm)}`
    : `/whatsapp-phone-numbers`;

  const { data } = await axios.get<{ code: number; message: string; data: any[] }>(url);
  return data.data;
};

// Add the new function for updating phone number status
export const updatePhoneNumberStatus = async (id: number, isActive: number): Promise<any> => {
  const { data } = await axios.put<{ code: number; message: string; data: any }>(
    `/whatsapp-phone-numbers/${id}/status`,
    { is_active: isActive }
  );
  return data.data;
};
export const syncTemplateFromFacebook = async (body: any): Promise<any> => {
  const { data } = await axios.post<{ data: any }>(
    `/fetch-templates-from-whatsapp`,
    body
  );
  return data;
};

export const getWhatsappPhoneNumbersByPage = async (
  page: number,
  params?: { q?: string, lang?: string }
): Promise<any[]> => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', page.toString());

  if (params?.q) {
    queryParams.append('search', params.q);
  }

  const { data } = await axios.get(`/whatsapp-phone-numbers?${queryParams.toString()}`);
  return data.data;
};

export const getWhatsappPhoneNumbersMetaData = async (
  params?: { q?: string }
) => {
  const queryParams = new URLSearchParams();

  if (params?.q) {
    queryParams.append('q', params.q);
  }

  const url = params?.q
    ? `/whatsapp-phone-numbers?${queryParams.toString()}`
    : '/whatsapp-phone-numbers';

  const { data } = await axios.get<{ meta: any; links: any }>(url);
  return {
    meta: data.meta,
    links: data.links,
  };
};