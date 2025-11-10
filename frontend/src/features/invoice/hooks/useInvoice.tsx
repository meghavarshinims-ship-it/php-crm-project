import { useQuery,useMutation, useQueryClient} from "@tanstack/react-query"
import { getInvioces,InvoiceListResponse,createPayment } from "../api/invoice"
import { toast } from "@/lib/toast-utils"



export const useInvoice = (page: number , searchQuery: string,tab:string) => {
  return useQuery<InvoiceListResponse>({
    queryKey: ["invoices", page , searchQuery,tab],
    queryFn: () => getInvioces(page, searchQuery,tab),
  })
}


export const useCreatePayment= () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, any>) => createPayment(payload),

    onSuccess: () => {
      // ✅ Refresh invoice list after creating
      queryClient.invalidateQueries({ queryKey: ["invoices"] });

       toast.success("Payment created successfully!",{duration:3000});
     
    },

    onError: (error: any) => {
       toast.error(error?.response?.data?.message ?? "Failed to create invoice",{duration:3000});
     
    },
  });
};