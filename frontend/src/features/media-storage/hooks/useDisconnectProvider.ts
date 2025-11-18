import { useMutation, useQueryClient } from "@tanstack/react-query";
import { disconnectDriveProvider } from "../api/set-storage-provider";

export const useDisconnectProvider = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: disconnectDriveProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drive-status"] });
    },
  });
};
