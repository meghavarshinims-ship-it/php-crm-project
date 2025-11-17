import { useQuery,useMutation, useQueryClient} from "@tanstack/react-query"
import { InvoiceListResponse,createPayment, downloadInvoicePDFApi, getInvoiceDetails, getInvoices } from "../api/invoice"
import { toast } from "@/lib/toast-utils"



export const useInvoice = (
  page: number,
  searchQuery: string,
  tab: string,
  company_id?: number // <-- new optional param
) => {
  return useQuery<InvoiceListResponse>({
    queryKey: ["invoices", page, searchQuery, tab, company_id],
    queryFn: () => getInvoices(page, searchQuery, tab, company_id),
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
export const useInvoiceDetails = (company_id?: number) => {
  return useQuery({
    queryKey: ['invoice-details', company_id],
    queryFn: () => getInvoiceDetails(company_id),
    enabled: !!company_id, 
  })
}
// export const useDownloadInvoicePDF = () => {
//   return useMutation({
//     mutationFn: async (id: number) => {
//       const response = await downloadInvoicePDFApi(id);
//       const url = window.URL.createObjectURL(response.data);
//       const link = document.createElement("a");
//       link.href = url;
//       link.setAttribute("download", `invoice_${id}.pdf`);
//       document.body.appendChild(link);
//       link.click();
//       link.remove();
//     },
//   });
// };

export const useDownloadInvoicePDF = () => {
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await downloadInvoicePDFApi(id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    },
  });
};