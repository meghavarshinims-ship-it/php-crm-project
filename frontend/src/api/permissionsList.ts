import axios from 'axios';

export const getPermissionsList = async () => {
    const { data } = await axios.get(`/roles-permissions/auth-user-roles-permissions`);
    return data.data.permissions;
};