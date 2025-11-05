import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query"
import {
  getResellers,
  getResellerById,
  createReseller,
  updateReseller,
  deleteReseller,
  Reseller,
  ResellerListResponse,
} from "../api/resellerApi"
import { toast } from "@/lib/toast-utils"

/**
 * Fetch all resellers (with pagination and search)
 */
export const useResellers = (page: number, searchQuery: string) => {
  return useQuery<ResellerListResponse>({
    queryKey: ["resellers", page, searchQuery],
    queryFn: () => getResellers(page, searchQuery),
    placeholderData: keepPreviousData,
  })
}

/**
 * Fetch a single reseller by ID
 */
export const useReseller = (id: number) => {
  return useQuery<Reseller>({
    queryKey: ["reseller", id],
    queryFn: () => getResellerById(id),
    enabled: !!id,
  })
}

/**
 * Create a new reseller
 */
export const useCreateReseller = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createReseller,
    onSuccess: () => {
      toast.success("Reseller created successfully", { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ["resellers"] })
    },
    onError: (error: any) => {
      console.error("Failed to create reseller:", error.response?.data || error)
      toast.error(error?.response?.data?.message || "Failed to create reseller.", { duration: 3000 })
    },
  })
}

/**
 * Update an existing reseller
 */
export const useUpdateReseller = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reseller }: { id: number; reseller: Partial<Reseller> | FormData }) =>
      updateReseller(id, reseller),
    onSuccess: () => {
      toast.success("Reseller updated successfully", { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ["resellers"] })
    },
    onError: (error: any) => {
      console.error("Failed to update reseller:", error.response?.data || error)
      toast.error(error?.response?.data?.message || "Failed to update reseller.", { duration: 3000 })
    },
  })
}

/**
 * Delete a reseller
 */
export const useDeleteReseller = (setPage: (page: number) => void) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteReseller(id),
    onSuccess: () => {
      setPage(1)
      queryClient.invalidateQueries({ queryKey: ["resellers"] })
      toast.success("Reseller deleted successfully", { duration: 3000 })
    },
    onError: (error: any) => {
      console.error("Delete reseller error:", error)
      toast.error(error?.response?.data?.message || "Failed to delete reseller.", { duration: 3000 })
    },
  })
}
