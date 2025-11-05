import axios from "axios";

export interface GmailAuthUrlResponse {
    url: string;
    employee_id: number;
    employee_name: string;
}



export const getFacebookIntegration = async (): Promise<GmailAuthUrlResponse> => {
   const { data } = await axios.get<{ data: GmailAuthUrlResponse }>(`facebookconnect/integration`);
    return data.data;
};

export const getFacebookAuthUrl = async (): Promise<string> => {
  const { data } = await axios.get<{ url: string }>(`facebookconnect/auth`);
  return data.url;
};