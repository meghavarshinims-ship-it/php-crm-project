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
import { useTranslation } from "react-i18next"

export const useBills = (page: number, searchQuery: string, lang?: string) => {
  return useQuery<BillingListResponse>({
    queryKey: ["billings", page, searchQuery, lang],
    queryFn: () => getBills(page, searchQuery, lang),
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
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createBill,
    onSuccess: () => {
      const id = toast.success(t('billing.messages.created_successfully'), { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ["billings"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to create billing:", error.response?.data || error)
      toast.error(
        error?.response?.data?.message || t('billing.messages.failed_to_create'), 
        { duration: 3000 }
      )
    },
  })
}

export const useUpdateBill = () => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, bill }: { id: number; bill: Partial<Billing> }) =>
      updateBill(id, bill),
    onSuccess: () => {
      const id = toast.success(t('billing.messages.updated_successfully'), { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ["billings"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to update billing:", error.response?.data || error)
      toast.error(
        error?.response?.data?.message || t('billing.messages.failed_to_update'), 
        { duration: 3000 }
      )
    },
  })
}

export const useDeleteBill = (setPage: (page: number) => void) => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteBill,
    onSuccess: () => { 
      setPage(1)
      const id = toast.success(t('billing.messages.deleted_successfully'), { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ["billings"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: () => toast.error(t('billing.messages.failed_to_delete'), { duration: 3000 }),
  })
}

export const useStopInvoice = (onSuccess?: () => void) => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => stopInvoice(id),
    onSuccess: (response) => {
      // Show toast
      const message = response.data?.message || t('billing.messages.invoice_stopped_successfully')
      const id = toast.success(message, { duration: 3000 })
      setTimeout(() => toast.dismiss(id), 3000)

      // Refresh billing table and single billing
      queryClient.invalidateQueries({ queryKey: ["billings"] })
      queryClient.invalidateQueries({ queryKey: ["billing", response.data?.data?.id] })

      onSuccess?.()
    },
    onError: () => {
      toast.error(t('billing.messages.failed_to_stop_invoice'), { duration: 3000 })
    },
  })
}

export const useResumeInvoice = (onSuccess?: () => void) => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => resumeInvoice(id),
    onSuccess: (response) => {
      const message = response.data?.message || t('billing.messages.invoice_resumed_successfully')
      const id = toast.success(message, { duration: 3000 })
      setTimeout(() => toast.dismiss(id), 3000)

      queryClient.invalidateQueries({ queryKey: ["billings"] })
      queryClient.invalidateQueries({ queryKey: ["billing", response.data?.data?.id] })

      onSuccess?.()
    },
    onError: () => {
      toast.error(t('billing.messages.failed_to_resume_invoice'), { duration: 3000 })
    },
  })
}