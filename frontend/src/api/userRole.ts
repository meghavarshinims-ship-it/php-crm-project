import axios from "axios";

export const addRoles = async (lang?: string) => {
    const { data } = await axios.get(`/roles-permissions/roles_list`, {
    params: { lang },
  });
    return data;
};


export const addRolesPermission = async (lang?: string) => {
    const { data } = await axios.get(`/roles-permissions/permissions`, {
    params: { lang },
   });
    console.log("Permissions:", data)
    return data.data;
};

export const addNewRoles = async (id: number, permissionData: any) => {
    const { data } = await axios.post(`/roles-permissions/roles/${id}/permissions`, permissionData);
    return data;
};

export const addRole = async (payload: any,) => {
    const { data } = await axios.post(`/roles-permissions/roles`, payload);
    return data;
};

export const deleteRole = async (id: number, payload: any) => {
    const { data } = await axios.delete(`/roles-permissions/roles/${id}`, payload);
    return data.data;
};

export const getSearchRoleValues = async (value: any) => {
    const { data } = await axios.get(`/roles-permissions/roles?q=${value}`);
    return data.data;
};

export const getRolePermissions = async (id: number) => {
    const { data } = await axios.get(`/roles-permissions/roles/${id}/permissions`);
    return data.data;
};
// export const getRoleValues = async () => {
//     const { data } = await axios.get(`/roles-permissions/roles`);
//     return data;
// };