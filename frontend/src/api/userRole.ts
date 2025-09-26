import axios from "axios";

export const addRoles = async () => {
    const { data } = await axios.get(`/roles-permissions/roles`);
    return data.data;
};

export const addNewRoles = async (id: number) => {
    const { data } = await axios.post(`/roles-permissions/roles/${id}/permissions`);
    return data;
};

export const addRole = async (payload: any,) => {
    const { data } = await axios.post(`/roles-permissions/roles`, payload);
    return data;
};