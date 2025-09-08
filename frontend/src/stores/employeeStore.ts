import { create } from 'zustand';
interface Employee {
  id: number;
  employeeId: string;
  first_name: string;
  last_name: string;
  personal_email: string;
  job_title: string;
  city: string;
  profile_picture?: string;
  status?: string;
}
interface EmployeeStore {
  employees: Employee[];
  setEmployees: (data: Employee[]) => void;
  searchedValue: string;
  setSearchedValue: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
}
export const useEmployeeStore = create<EmployeeStore>((set) => ({
  employees: [],
  setEmployees: (data) => set({ employees: data }),
  searchedValue: "",
  setSearchedValue: (val) => set({ searchedValue: val }),
  statusFilter: "All",
  setStatusFilter: (status) => set({ statusFilter: status }),
}));
