import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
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
      const id = toast.success("Reseller created successfully")
      queryClient.invalidateQueries({ queryKey: ["resellers"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to create reseller:", error.response?.data || error)
      toast.error(
        error?.response?.data?.message || "Failed to create reseller. Please try again."
      )
    },
  })
}

/**
 * Update an existing reseller
 */
export const useUpdateReseller = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reseller }: { id: number; reseller: Partial<Reseller> }) =>
      updateReseller(id, reseller),
    onSuccess: () => {
      const id = toast.success("Reseller updated successfully")
      queryClient.invalidateQueries({ queryKey: ["resellers"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to update reseller:", error.response?.data || error)
      toast.error(
        error?.response?.data?.message || "Failed to update reseller. Please try again."
      )
    },
  })
}

/**
 * Delete a reseller
 */
export const useDeleteReseller = (setPage: (page: number) => void) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: number) => {
      if (!id) throw new Error("Missing reseller ID")
      return await deleteReseller(id)
    },
    onSuccess: () => {
      setPage(1)
      queryClient.invalidateQueries({ queryKey: ["resellers"] })
      toast.success("Reseller deleted successfully")
    },
    onError: (error: any) => {
      console.error("Delete reseller error:", error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to delete reseller. Please try again."
      )
    },
  })
}
