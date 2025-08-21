import axios from 'axios';
import { calender, language, profile } from '@/types/profile';

const API_URL = `${import.meta.env.VITE_API_BASE_URL}/v1`;

export const getProfilePage = async (
    params?: number | URLSearchParams
): Promise<profile> => {
    const query =
        typeof params === 'number'
            ? `?id=${params}`
            : params instanceof URLSearchParams
                ? `?${params.toString()}`
                : '';

    const { data } = await axios.get<{ data: profile }>(`${API_URL}/employees${query}`);
    return data.data;
};

export const getAllLanguages = async (): Promise<language[]> => {
    const { data } = await axios.get<{ data: language[] }>(`${API_URL}/languages`);
    return data.data;
};

export const updateProfile = async (body: any) => {
    const { data } = await axios.post(`${API_URL}/employee-profile`, body);
    return data.data;
};

export const getAllCalendars = async (): Promise<calender[]> => {
    const { data } = await axios.get<{ data: calender[] }>(`${API_URL}/calendars`);
    return data.data;
};

export const getLoginEmployee = async (loginId: any): Promise<profile> => {
    console.log("Fetching login employee data for ID:", loginId);

    const { data } = await axios.get<{ data: profile }>(`${API_URL}/employees/${loginId}`);
    console.log("Login Employee Data:======>", data);

    return data.data;
};

