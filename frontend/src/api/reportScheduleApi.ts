import axios from "axios";

export const getReportSchedules = async (params?: any) => {
    try {
        const response = await axios.get('/report-schedules', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const getReportScheduleById = async (id: string | number) => {
    try {
        const response = await axios.get(`/report-schedules/${id}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const createReportSchedule = async (data: any) => {
    try {
        const response = await axios.post('/report-schedules', data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const updateReportSchedule = async (id: string | number, data: any) => {
    try {
        const response = await axios.put(`/report-schedules/${id}`, data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const deleteReportSchedule = async (id: string | number) => {
    try {
        const response = await axios.delete(`/report-schedules/${id}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const toggleReportScheduleStatus = async (id: string | number) => {
    try {
        const response = await axios.patch(`/report-schedules/${id}/toggle-status`);
        return response.data;
    } catch (error) {
        throw error;
    }
};
