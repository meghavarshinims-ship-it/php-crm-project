import { useMutation, useQuery, useQueryClient, } from "@tanstack/react-query"
import {
  getCompanies,
  CompanyListResponse,
} from "../api/companyApi"
import { toast } from "@/lib/toast-utils"

export const useCompanies = (page: number, searchQuery: string) => {
  return useQuery<CompanyListResponse>({
    queryKey: ["companies", page, searchQuery],
    queryFn: () => getCompanies(page, searchQuery),
  })
}

export const useDeleteCompanies = (setPage: (page: number) => void) => {
  const queryClient = useQueryClient()
  return useMutation<void, Error, number>({
    mutationFn: async (id: number) => {
      // await deleteCompany(id)
    },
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
