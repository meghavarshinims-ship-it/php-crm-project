import { useMutation } from "@tanstack/react-query";
import { disconnectDriveProvider } from "../api/set-storage-provider";
import { STORAGE_PROVIDERS } from "../types";

export const useDisconnectProvider = (handleChangeDrive: (p: STORAGE_PROVIDERS) => void) => {
  return useMutation({
    mutationFn: disconnectDriveProvider,
    onSuccess: () => {
      handleChangeDrive(STORAGE_PROVIDERS.FILESENTRY)
    },
  });
};
