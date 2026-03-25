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
import { useTranslation } from "react-i18next"

// 🧩 Fetch company list (paginated + search)
export const useCompanies = (
  page: number,
  searchQuery: string,
  resellerId?: number,
  lang?: string,
  sortBy: string = 'created_at',
  sortOrder: 'asc' | 'desc' = 'desc',
  limit: number = 25
) => {
  return useQuery<CompanyListResponse>({
    queryKey: ["companies", page, searchQuery, resellerId, lang, sortBy, sortOrder, limit],
    queryFn: () => getCompanies(page, searchQuery, resellerId, lang, sortBy, sortOrder, limit),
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
  const { t } = useTranslation()

  return useMutation({
    mutationFn: (payload: CompanyCreatePayload | FormData) => createCompany(payload),

    onSuccess: () => {
      const id = toast.success(t("company.createSuccess"), { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ["companies"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },

    onError: (error: any) => {
      const response = error?.response?.data

      if (response?.errors) {
        const message = Object.values(response.errors).flat().join("\n")
        const id = toast.error(message)
        setTimeout(() => toast.dismiss(id), 3000)
        return
      }

      if (response?.error) {
        const id = toast.error(response.error)
        setTimeout(() => toast.dismiss(id), 3000)
        return
      }

      const id = toast.error(response?.message || t("company.createError"))
      setTimeout(() => toast.dismiss(id), 3000)
    },
  })
}

// 🧩 Update company
export const useUpdateCompany = () => {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: ({ id, company }: { id: number; company: Partial<Company> | FormData }) =>
      updateCompany(id, company),
    onSuccess: () => {
      const id = toast.success(t("company.updateSuccess"))
      queryClient.invalidateQueries({ queryKey: ["companies"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to update company:", error.response?.data || error)
      const id = toast.error(
        error?.response?.data?.message || t("company.updateError")
      )
      setTimeout(() => toast.dismiss(id), 3000)
    },
  })
}

// 🧩 Delete company
export const useDeleteCompany = (setPage: (page: number) => void) => {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: deleteCompany,
    onSuccess: () => {
      setPage(1)
      const id = toast.success(t("company.deleteSuccess"))
      queryClient.invalidateQueries({ queryKey: ["companies"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: () => {
      const id = toast.error(t("company.deleteError"))
      setTimeout(() => toast.dismiss(id), 3000)
    },
  })
}

export const useResellers = (lang: string) => {
  return useQuery({
    queryKey: ["resellers", lang],
    queryFn: async () => {
      await new Promise((r) => setTimeout(r, 500))
      return getResellers(lang)
    },
  })
}