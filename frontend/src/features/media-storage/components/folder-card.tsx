import { useState } from "react";
import { useParams, useNavigate } from "@tanstack/react-router";
import {
  Folder as FolderIcon,
  LoaderCircle,
  MoreVertical,
  PencilLine,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "@/lib/toast-utils";
import { Card } from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useDeleteFile } from "../hooks/useDeleteFile";
import { useDeletePermanent } from "../hooks/useDeletePermanent";
import { useRenameFile } from "../hooks/useRenameFile";
import { useRestoreFile } from "../hooks/useRestoreFile";
import { Folder } from "../types";
import { DeleteConfirmDialog } from "./delete-confirm-dialog";
import { RenameDialog } from "./rename-dialog";
import { useTranslation } from "react-i18next";

export const FolderCard = ({
  folder,
  isTrashEnabled,
}: {
  folder: Folder;
  onSelect?: (folder: Folder) => void;
  isTrashEnabled?: boolean;
}) => {
  const { t } = useTranslation();
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [confirmDeleteDialog, setConfirmDeleteDialog] = useState(false);

  const navigate = useNavigate();

  const { identifier, storage } = useParams({
    from: "/$identifier/_authenticated/media-storage/$storage/$folderId/",
  });

  const { mutateAsync: rename } = useRenameFile();
  const { mutateAsync: deleteFile } = useDeleteFile("Folder");
  const { mutateAsync: restore, isPending: loadingRestore } = useRestoreFile();
  const { mutateAsync: deletePermanent, isPending: loadingDelete } =
    useDeletePermanent();

  const openRenameDialog = () => setIsRenameOpen(true);

  const handleRename = async (newName: string) => {
    try {
      setLoading(true);
      await rename({ id: folder.id, name: newName });
      toast.success(t('common.folder_renamed_success'), { duration: 3000 });
    } catch {
      toast.error(t('common.folder_rename_failed'), { duration: 3000 });
    } finally {
      setLoading(false);
      setIsRenameOpen(false);
      setActionsOpen(false);
    }
  };

  const handleRemove = async () => {
    try {
      setLoading(true);
      await deleteFile(folder.id);
      toast.success(t('common.folder_move_trash_success'), { duration: 3000 });
    } catch {
      toast.error(t('common.failed_to_move_trash'), { duration: 3000 });
    } finally {
      setLoading(false);
      setActionsOpen(false);
    }
  };

  const handleRestore = async () => {
    try {
      await restore(folder.id);
      toast.success(t('common.folder_restore_success'), { duration: 3000 });
    } catch {
      toast.error(t('common.folder_restore_failed'), { duration: 3000 });
    } finally {
      setActionsOpen(false);
    }
  };

  const handleDeletePermanent = async () => {
    try {
      await deletePermanent(folder.id);
      toast.success(t('common.folder_delete_success'), { duration: 3000 });;
    } catch {
      toast.error(t('common.folder_delete_failed'), { duration: 3000 });
    } finally {
      setActionsOpen(false);
      setConfirmDeleteDialog(false);
    }
  };

  return (
    <div className="flex flex-col items-start w-full">
      {/* Folder Card */}
      <Card
        className="relative w-full h-36 cursor-pointer rounded-xl border border-purple-100/50 
                   bg-gradient-to-br from-purple-50/50 via-blue-50/30 to-indigo-50/40
                   flex items-center justify-center hover:shadow-lg hover:scale-[1.02] 
                   transition-all duration-300 ease-out group h-[120px]"
        onClick={() =>
          navigate({
            to: `/${identifier}/media-storage/${storage}/${folder.id}`,
          })
        }
      >
        {/* Dot Menu */}
        <div className="absolute top-2 right-2">
          <Popover open={actionsOpen} onOpenChange={setActionsOpen}>
            <PopoverTrigger asChild>
              <button
                className="rounded p-1 hover:bg-gray-100"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </PopoverTrigger>

            <PopoverContent className="w-40 p-1" align="end" onClick={(e) => e.stopPropagation()} >
              {!isTrashEnabled ? (
                <>
                  <button
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-[#F3F4F8]"
                    onClick={openRenameDialog}
                  >
                    <PencilLine className="h-4 w-4" /> {t('common.rename')}
                  </button>

                  <button
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-[#F3F4F8]"
                    onClick={handleRemove}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    {t('common.move_to_trash')}
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-[#F3F4F8]"
                    onClick={handleRestore}
                    disabled={loadingRestore}
                  >
                    {loadingRestore ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <RotateCcw className="h-4 w-4" />
                    )}
                    {t('common.restore')}
                  </button>

                  <button
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-[#F3F4F8]"
                    onClick={() => setConfirmDeleteDialog(true)}
                  >
                    <Trash2 className="h-4 w-4" /> {t('common.delete')}
                  </button>
                </>
              )}
            </PopoverContent>
          </Popover>
        </div>

        {/* Folder Icon */}
        <FolderIcon className="w-[54px] h-[49px] text-primary fill-[#444ce7] group-hover:scale-110 group-hover:rotate-3 transition-all duration-300" />
      </Card>

      {/* Title + Info BELOW card */}
      <div className="mt-3 pl-1 w-full">
        <p className="text-[14px] lg:text-[15px] xl:text-[15px] 2xl:text-[16px] font-medium text-gray-700 truncate">{folder.name}</p>

      </div>

      {/* Dialogs */}
      {!isTrashEnabled && (
        <RenameDialog
          open={isRenameOpen}
          currentFileName={folder.name}
          onRename={handleRename}
          onOpenChange={setIsRenameOpen}
          isLoading={isLoading}
          isFolder
        />
      )}

      {isTrashEnabled && (
        <DeleteConfirmDialog
          itemName={folder.name}
          open={confirmDeleteDialog}
          onOpenChange={setConfirmDeleteDialog}
          onConfirm={handleDeletePermanent}
          isLoading={loadingDelete}
        />
      )}
    </div>
  );
};
