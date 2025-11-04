import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
  Company,
  CompanyListResponse,
  CompanyCreatePayload,
  getResellers,
} from "../api/companyApi"
import { toast } from "@/lib/toast-utils"

// 🧩 Fetch company list (paginated + search)
export const useCompanies = (page: number, searchQuery: string,  resellerId?: number) => {
  return useQuery<CompanyListResponse>({
    queryKey: ["companies", page, searchQuery , resellerId],
    queryFn: () => getCompanies(page, searchQuery, resellerId),
  })
}

export const useCompany = (id: number) => {
  return useQuery<Company>({
    queryKey: ["company", id],
    queryFn: () => getCompanyById(id),
    enabled: !!id,
  })
}
// 🧩 Create new company
export const useCreateCompany = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CompanyCreatePayload) => createCompany(payload),
    onSuccess: () => {
      const id = toast.success("Company created successfully")
      queryClient.invalidateQueries({ queryKey: ["companies"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to create company:", error.response?.data || error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to create company. Please try again."
      )
    },
  })
}

// 🧩 Update company
export const useUpdateCompany = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, company }: { id: number; company: Partial<Company> }) =>
      updateCompany(id, company),
    onSuccess: () => {
      const id = toast.success("Company updated successfully")
      queryClient.invalidateQueries({ queryKey: ["companies"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to update company:", error.response?.data || error)
      toast.error(
        error?.response?.data?.message || "Failed to update company. Please try again."
      )
    },
  })
}

// 🧩 Delete company
export const useDeleteCompany = (setPage: (page: number) => void) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteCompany,
    onSuccess: () => {
      setPage(1)
      const id = toast.success("Company deleted successfully")
      queryClient.invalidateQueries({ queryKey: ["companies"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: () => {
      toast.error("Failed to delete company. Please try again.")
    },
  })
}



export const useResellers = () => {
  return useQuery({
    queryKey: ["resellers"],
    queryFn: async () => {
      await new Promise((r) => setTimeout(r, 500))
      return getResellers()
    },
  })
}