import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteInfo } from "../api/api";
import { toast } from '@/lib/toast-utils'
import { useTranslation } from 'react-i18next'

export default function useDeleteInfo(tab: string, label: string) {
  const { t } = useTranslation()
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteInfo(tab, id),
    onSuccess: () => {
      toast.success(t('builderOptions.deleteSuccess', { label }), { duration: 3000 });
      queryClient.invalidateQueries({ queryKey: ["list-builders-settings", tab] });
    },
    onError: (err: any) => {
      console.error(err);
      toast.error(t('builderOptions.deleteFailed'), { duration: 3000 });
    },
  });
}
