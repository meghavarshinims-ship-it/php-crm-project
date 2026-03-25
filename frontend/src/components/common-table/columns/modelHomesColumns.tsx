import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { DialogClose } from "@radix-ui/react-dialog";
import { EllipsisVertical, Loader2, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import EditIcon from "@/assets/Employee/EditIcon.svg";
import { deleteModelHome } from "@/api/modelHomes";

type HomeModel = {
  id: string;
  modelName: string;
  community: string;
  homeDesign: string;
  status: string;
};

export const getHomeColumns = ({
  t,
  setAddOption
}: {
  t: any;
  setAddOption: React.Dispatch<React.SetStateAction<number | undefined>>;
}): ColumnDef<HomeModel, any>[] => [
    {
      accessorKey: "modelName",
      header: () => (
        <div className="font-semibold w-[160px] ml-2 pl-4">
          {t("modelHomes.model_name")}
        </div>
      ),
      cell: ({ row }) => (
        <div className="font-medium ml-2 pl-4">{row.original.modelName}</div>
      )
    },

    {
      accessorKey: "community",
      header: () => (
        <div className="font-semibold w-[140px]">
          {t("modelHomes.community")}
        </div>
      ),
      cell: ({ row }) => <div>{row.original.community}</div>
    },

    {
      accessorKey: "homeDesign",
      header: () => (
        <div className="font-semibold w-[160px]">
          {t("modelHomes.home_design")}
        </div>
      ),
      cell: ({ row }) => <div>{row.original.homeDesign}</div>
    },

    {
      accessorKey: "status",
      header: () => (
        <div className="font-semibold w-[100px]">
          {t("modelHomes.status")}
        </div>
      ),
      cell: ({ row }) => {
        const status = row.original.status ?? "inactive";
        const isActive = status.toLowerCase() === "active";

        return (
          <div
            className={`inline-block px-2 py-1 rounded-sm text-xs font-semibold ${isActive
              ? "bg-[#E3F8EA] text-[#2AAE6C]"
              : "bg-[#FDE9EA] text-[#ED4C5C]"
              }`}
          >
            {t(`status.${status.toLowerCase()}`)}
          </div>
        );
      }
    },

    {
      id: "action",
      header: () => (
        <div className="font-semibold">{t("modelHomes.action")}</div>
      ),
      cell: ({ row }) => {
        const model = row.original;

        const { identifier } = useParams({ strict: false });
        const navigate = useNavigate();

        const [popoverOpen, setPopoverOpen] = useState(false);
        const [dialogOpen, setDialogOpen] = useState(false);
        const [loading, setLoading] = useState(false);

        const onEdit = () => {
          setPopoverOpen(false);
          navigate({
            to: `/${identifier}/model-homes/edit/${model.id}`
          });
        };

        const handleDelete = async () => {
          setLoading(true);
          try {
            await deleteModelHome(Number(model.id));
            setAddOption(Number(model.id));

            toast.success(t("modelHomes.delete_success"), { duration: 3000 });
          } catch (error) {
            toast.error(t("modelHomes.delete_failed"), { duration: 3000 });
          } finally {
            setLoading(false);
            setDialogOpen(false);
            setPopoverOpen(false);
          }
        };

        useEffect(() => {
          setPopoverOpen(dialogOpen);
        }, [dialogOpen]);

        return (
          <div className="relative flex items-center w-full">
            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
              <PopoverTrigger asChild>
                <Button size="icon" variant="ghost">
                  <EllipsisVertical className="w-4 h-4" />
                </Button>
              </PopoverTrigger>

              <PopoverContent
                className="w-[155px] p-0 right-0 absolute"
                align="end"
              >
                <div className="flex flex-col gap-2 w-full">
                  {/* Edit button */}
                  <button
                    className="flex items-center gap-2 hover:bg-[#F3F4F8] py-2 px-4 text-sm font-semibold text-[#64748B]"
                    onClick={onEdit}
                  >
                    <img src={EditIcon} alt="editIcon" />
                    {t("modelHomes.edit")}
                  </button>

                  {/* Delete button */}
                  <button
                    className="flex items-center gap-2 hover:bg-[#F3F4F8] py-2 px-4 text-sm font-semibold text-[#64748B]"
                    onClick={() => setDialogOpen(true)}
                  >
                    <Trash2 className="w-5 h-5" />
                    {t("modelHomes.delete")}
                  </button>

                  {/* Delete Confirmation Dialog */}
                  <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>{t("modelHomes.delete_model")}</DialogTitle>

                        <DialogDescription>
                          {t("modelHomes.delete_confirm", {
                            name: model.modelName
                          })}
                        </DialogDescription>
                      </DialogHeader>

                      <DialogFooter>
                        <DialogClose asChild>
                          <Button variant="outline" disabled={loading}>
                            {t("modelHomes.cancel")}
                          </Button>
                        </DialogClose>

                        <Button
                          onClick={handleDelete}
                          variant="destructive"
                          disabled={loading}
                        >
                          {loading ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              {t("modelHomes.deleting")}
                            </>
                          ) : (
                            t("modelHomes.delete")
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        );
      }
    }
  ];
