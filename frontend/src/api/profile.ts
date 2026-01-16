import axios from 'axios';
import { calender, language } from '@/types/profile';
// const API_URL = `${import.meta.env.VITE_API_BASE_URL}/v1`;
export const getAllLanguages = async (): Promise<language[]> => {
    const { data } = await axios.get<{ data: language[] }>(`/languages`);
    return data.data;
};
export const updateProfile = async (body: any) => {
    const { data } = await axios.post(`/employee-profile`, body);
    return data.data;
};
export const getAllCalendars = async (params?: any): Promise<calender[]> => {
    const { data } = await axios.get<{ data: calender[] }>(`/calendars`, {params});
    return data.data;
};
export const getLoginEmployee = async () => {
    const { data } = await axios.get(`/employee-profile`);
    return data.data;
};
export const getAllTime = async (limit: number | "all" = "all"): Promise<any[]> => {
    const { data } = await axios.get<{ data: any[] }>(`/timezones?limit=${limit}`);
    return data.data;
};
export const getEmployeeProfile = async () => {
    const { data } = await axios.get(`/employee-profile-picture`);
    return data.data;
};


export const deleteProfilePictureApi = async (employeeId?: number) => {
  const res = await axios.post("/employee/remove-profile-picture", {
    employee_id: employeeId ?? undefined,
  });
  return res.data.data;
};

export const getCompanyName = async (lang: string) => {
    debugger;
    const { data } = await axios.get<{ data: any }>(`/get-company-name/${lang}`);

    return data.data;
};
