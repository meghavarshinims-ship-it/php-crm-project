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
export const terminateEmployee = async (id: number | string) => {
  const { data } = await axios.put(`/employees/${id}/terminate`);
  return data;
};
