import { create } from 'zustand';
interface Employee {
    id: number;
    profile_picture: string | null;
    personal_email: string;
    job_title: string;
    first_name: string;
    last_name: string;
    employeeId: string;
    city: string;
    state: string;
    country: string;
    status: string;
}
interface EmployeeStore {
  employees: Employee[];
  setEmployees: (data: Employee[]) => void;
  searchedValue: string;
  setSearchedValue: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
page: number;
  setPage: (page: number) => void;
  metaData: {
    meta: {
      current_page: number;
      last_page: number;
      per_page: number;
      total: number;
    };
    links: {
      first: string | null;
      last: string | null;
      prev: string | null;
      next: string | null;
    };
  };
  setMetaData: (metaData: any) => void;
}
export const useEmployeeStore = create<EmployeeStore>((set) => ({
  employees: [],
  setEmployees: (data) => set({ employees: data }),
  searchedValue: "",
  setSearchedValue: (val) => set({ searchedValue: val }),
  statusFilter: "",
  setStatusFilter: (status) => set({ statusFilter: status }),
  page: 1,
  setPage: (page) => set({ page }),
  metaData: {
    meta: {
      current_page: 1,
      last_page: 1,
      per_page: 10,
      total: 0,
    },
    links: {
      first: null,
      last: null,
      prev: null,
      next: null,
    },
  },
  setMetaData: (metaData) => set({ metaData }),
}))
