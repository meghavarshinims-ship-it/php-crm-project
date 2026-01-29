import { useTranslation } from 'react-i18next';
import { toast } from '@/lib/toast-utils';
import { useMutation } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';
import { downloadFile } from '../api/download-file';
import { STORAGE_PROVIDERS } from '../types';

export function useDownloadFile() {
  const { t } = useTranslation()
  const { storage } = useParams({
    from: '/$identifier/_authenticated/media-storage/$storage/$folderId/',
  });

  const parsedStorage = storage
    ?.toUpperCase()
    .replace(/-/g, '_') as STORAGE_PROVIDERS;

  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      // ⭐ Show the loading toast before download begins
      toast.loading(`${t("assets.downloading")} "${name}"...`, { id: "download-toast" });

      const blob = await downloadFile(parsedStorage, id);
      return { blob, name };
    },

    onSuccess: ({ blob, name }) => {
      triggerDownload(blob, name);

      // ⭐ Update same toast → success
     toast.success(`${t("assets.download_completed")}: ${name}`, { 
        id: "download-toast",
        duration: 3000,
      });
    },

    onError: () => {
      // ⭐ Update same toast → error
      toast.error(t("assets.download_failed"), { id: "download-toast" ,  duration: 3000,});
    },
  });
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
