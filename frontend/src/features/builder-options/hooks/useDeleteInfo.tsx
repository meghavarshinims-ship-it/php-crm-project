import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteInfo } from "../api/api";
import { toast } from '@/lib/toast-utils'

export default function useDeleteInfo(tab: string, label: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteInfo(tab, id),
    onSuccess: () => {
      toast.success(`${label} deleted successfully`, { duration: 3000 });
      queryClient.invalidateQueries({ queryKey: ["list-builders-settings", tab] });
    },
    onError: (err: any) => {
      console.error(err);
      toast.error("Delete failed", { duration: 3000 });
    },
  });
}
