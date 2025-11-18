import { useMutation } from "@tanstack/react-query";
import { disconnectDriveProvider } from "../api/set-storage-provider";
import { useMediaStorage } from "../context/media-storage-context";
import { STORAGE_PROVIDERS } from "../types";

export const useDisconnectProvider = () => {
  const { handleChangeDrive } = useMediaStorage()
  return useMutation({
    mutationFn: disconnectDriveProvider,
    onSuccess: () => {
        handleChangeDrive(STORAGE_PROVIDERS.FILESENTRY)
    },
  });
};
