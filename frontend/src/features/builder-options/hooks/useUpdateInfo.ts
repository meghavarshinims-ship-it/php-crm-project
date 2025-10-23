import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateInfo } from "../api/api";
import { toast } from '@/lib/toast-utils'

interface UpdatePayload {
  id: number;
  name?: string;
  status?: string;
  title?: string;
}

export default function useUpdateInfo(tab: string, label: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdatePayload) => updateInfo(tab, payload),
    onSuccess: () => {
      toast.success(`${label} updated successfully`, { duration: 3000 });
      queryClient.invalidateQueries({ queryKey: ["list-builders-settings", tab] });
    },
    onError: (err: any) => {
      
      
             if (err?.response?.data?.errors) {
          const messages = Object.values(err.response.data.errors)
            .flat()
            .join(", "); // combine all messages into a string
          toast.error(messages, { duration: 3000 });
        } else if (err?.response?.data?.message) {
          // fallback for a general Laravel error message
          toast.error(err.response.data.message, { duration: 3000 });
        } else {
          toast.error("Creation failed",{ duration: 3000 });
        }


    },
  });
}
