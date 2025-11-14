import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getBills,
  getBillById,
  createBill,
  updateBill,
  deleteBill,
  Billing,
  BillingListResponse,
  stopInvoice,
  resumeInvoice,
} from "../api/billingApi"
import { toast } from "@/lib/toast-utils"



export const useBills = (page: number , searchQuery: string) => {
  return useQuery<BillingListResponse>({
    queryKey: ["billings", page , searchQuery],
    queryFn: () => getBills(page, searchQuery),
  })
}

export const useBill = (id: number) => {
  return useQuery<Billing>({
    queryKey: ["billing", id],
    queryFn: () => getBillById(id),
    enabled: !!id,
  })
}

export const useCreateBill = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createBill,
    onSuccess: () => {
      const id = toast.success("Billing created successfully", { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ["billings"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to create billing:", error.response?.data || error)
      toast.error(
        error?.response?.data?.message || "Failed to create billing. Please try again.", { duration: 3000 }
      )
    },
  })
}

export const useUpdateBill = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, bill }: { id: number; bill: Partial<Billing> }) =>
      updateBill(id, bill),
    onSuccess: () => {
      const id = toast.success("Billing updated successfully")
      queryClient.invalidateQueries({ queryKey: ["billings"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to update billing:", error.response?.data || error)
      toast.error(
        error?.response?.data?.message || "Failed to update billing. Please try again.", { duration: 3000 }
      )
    },
  })
}

export const useDeleteBill = (setPage : (page: number) => void) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteBill,
    onSuccess: () => { 
      setPage(1)
      const id = toast.success("Billing deleted successfully", { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ["billings"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: () => toast.error("Failed to delete billing. Please try again.", { duration: 3000 }),
  })
}

export const useStopInvoice = (onSuccess?: () => void) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => stopInvoice(id),
    onSuccess: (response) => {
      // Show toast
      const message = response.data?.message || "Invoice generation stopped successfully";
      const id = toast.success(message, { duration: 3000 });
      setTimeout(() => toast.dismiss(id), 3000);

      // Refresh billing table and single billing
      queryClient.invalidateQueries({ queryKey: ["billings"] });
      queryClient.invalidateQueries({ queryKey: ["billing", response.data?.data?.id] });

      onSuccess?.();
    },
    onError: () => {
      toast.error("Failed to stop invoice generation. Please try again.", { duration: 3000 });
    },
  });
};

export const useResumeInvoice = (onSuccess?: () => void) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => resumeInvoice(id),
    onSuccess: (response) => {
      const message = response.data?.message || "Invoice generation started successfully";
      const id = toast.success(message, { duration: 3000 });
      setTimeout(() => toast.dismiss(id), 3000);
      queryClient.invalidateQueries({ queryKey: ["billings"] });
      queryClient.invalidateQueries({ queryKey: ["billing", response.data?.data?.id] });
      onSuccess?.();
    },
    onError: () => {
      toast.error("Failed to resume invoice generation. Please try again.", { duration: 3000 });
    },
  });
};

