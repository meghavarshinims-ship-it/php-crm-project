import { useQuery } from '@tanstack/react-query';
import axios from 'axios'

interface Employee {
  employee_id: number;
  username: string;
  first_name: string;
  last_name: string;
  work_email: string;
  personal_email: string;
  mobile_no: string;
  work_phone_no: string;
  country_id: number | null;
  state_id: number | null;
  city_id: number | null;
  address: string;
  timezone_id: string;
  role_id: number | null;
  date_of_birth: string | null;
  job_title: string;
  employee_role: string;
  salary_type: string;
  current_pay: string;
  salary_effective_date: string | null;
  emergency_first_name: string;
  emergency_last_name: string;
  emergency_email: string;
  emergency_mobile_no: string;
  emergency_relationship: string;
  profile_picture: string;
  language_id: string;
  signature_description: string;
  is_sales_agent: number;
  phone_no: string;
}

export const getEmployees = async (lang?: string) => {
  const { data } = await axios.get(`/employees`, { params: { lang } });
  return data.data;
};
export const getActiveEmployees = async (lang?: string) => {
  const { data } = await axios.get(`/employees?is_active=1`, { params: { lang } });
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
export const getAllRoleId = async (lang: string): Promise<any[]> => {
  const { data } = await axios.get<{ data: any[] }>(
    `/roles-permissions/roles`,
    {
      params: { lang },
    }
  );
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

export const getEmployeesByPage = async (
  page: number,
  params?: { q?: string; is_active?: number; lang?: string; limit?: number }
): Promise<any[]> => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', page.toString());

  if (params?.q) {
    queryParams.append('q', params.q);
  }

  if (params?.is_active !== undefined) {
    queryParams.append('is_active', params.is_active.toString());
  }
  if (params?.lang) {
    queryParams.append('lang', params.lang);
  }
  if (params?.limit) {
    queryParams.append('limit', params.limit.toString());
  }
  const { data } = await axios.get(`/employees?${queryParams.toString()}`);
  return data.data;
};

export const getEmployeesMetaData = async (
  params?: { q?: string; is_active?: number, lang?: string, limit?: number }
) => {
  const queryParams = new URLSearchParams();

  if (params?.q) {
    queryParams.append('q', params.q);
  }

  if (params?.is_active !== undefined) {
    queryParams.append('is_active', params.is_active.toString());
  }
  if (params?.limit) {
    queryParams.append('limit', params.limit.toString());
  }

  const url = params && (params.q || params.is_active !== undefined || params.limit)
    ? `/employees?${queryParams.toString()}`
    : '/employees';

  const { data } = await axios.get<{ meta: any; links: any }>(url);
  return {
    meta: data.meta,
    links: data.links,
  };
};

// React Query hook
export const useEmployee = (id: number) => {
  return useQuery<Employee>({
    queryKey: ["employees", id],
    queryFn: () => getEmployeeById(id),
    enabled: !!id,
  });
};