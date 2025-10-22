import axios from 'axios'

export const getEmployees = async () => {
  const { data } = await axios.get(`/employees`);
  return data.data;
};
export const getEmployeeById = async (id: number) => {
  const { data } = await axios.get(`/employees/${id}`);
  return data.data;
};
export const createEmployee = async (employeeData: any) => {
  const { data } = await axios.post(`/employees`, employeeData);
  return data.data;
}
export const updateEmployee = async (id: number | string, payload: any) => {
  const { data } = await axios.put(`/employees/${id}`, payload);
  return data;
};
export const updateEmployeeProfile = async (payload: any) => {
  const { data } = await axios.post(`/employee-profile`, payload);
  return data;
};

export const terminateEmployee = async (id: number | string) => {
  const { data } = await axios.put(`/employees/${id}/terminate`);
  return data;
};
export const exportEmployees = async (payload: any) => {
  const response = await axios.post(`/export-employees`, payload,
    { responseType: "blob" }
  );
  return response;
};
// export const searchEmployees = async (query: string) => {
//   const { data } = await axios.get(`/employees-search`, {
//     params: { q: query }
//   });
//   return data.data;
// };
export const searchEmployees = async (params?: { q?: string; is_active?: number }) => {
  const { data } = await axios.get('/employees', { params });
  return data.data;
};

export const getAllTime = async (limit: number | "all" = "all"): Promise<any[]> => {
  const { data } = await axios.get<{ data: any[] }>(`/timezones?limit=${limit}`);
  return data.data;
};
export const getAllRoleId = async (): Promise<any[]> => {
  const { data } = await axios.get<{ data: any[] }>(`/roles-permissions/roles`);
  return data.data;
};

export const getUserLocation = async () => {
  const { data } = await axios.get(`/user/location`);
  return data.data;
};

export const uploadEmployees = async (payload: any) => {
  const { data } = await axios.post(`/import-employees`, payload);
  return data;
};

export const getEmployeesDefaultCalendar = async (id: any) => {
  const { data } = await axios.get(`/employees/${id}/default-calendar`);
  return data.data;
};

export const getEmployeesByPage = async (page: number): Promise<any[]> => {
  const { data } = await axios.get(`/employees?page=${page}`);
  return data.data;
};

export const getEmployeesMetaData = async () => {
  const { data } = await axios.get<{ meta: any; links: any }>(`/employees`);
  return {
    meta: data.meta,
    links: data.links,
  };
};