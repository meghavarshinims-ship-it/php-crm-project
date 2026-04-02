import axios from "axios";

export const getNotificationTriggers = async (params?: any) => {
    try {
        const response = await axios.get('/notification-triggers', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const getNotificationTriggerById = async (id: string | number) => {
    try {
        const response = await axios.get(`/notification-triggers/${id}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const createNotificationTrigger = async (data: any) => {
    try {
        const response = await axios.post('/notification-triggers', data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const updateNotificationTrigger = async (id: string | number, data: any) => {
    try {
        const response = await axios.put(`/notification-triggers/${id}`, data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const deleteNotificationTrigger = async (id: string | number) => {
    try {
        const response = await axios.delete(`/notification-triggers/${id}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const getMatrixFields = async () => {
    try {
        const response = await axios.post('/it-matrix/get-fields');
        return response.data;
    } catch (error) {
        throw error;
    }
};
