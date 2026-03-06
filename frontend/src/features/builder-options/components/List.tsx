import { useState } from "react";
import useListInfo from "../hooks/useList";
import useCreateInfo from "../hooks/useCreateInfo";
import useUpdateInfo from "../hooks/useUpdateInfo";
import useDeleteInfo from "../hooks/useDeleteInfo";
import { useTranslation } from 'react-i18next';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox"; // ✅ for gallery types
import EditIcon from "@/assets/Employee/EditIcon.svg";
import Pagination from "@/components/pagination/pagination";
import { AlertCircle, CirclePlus, Trash2 } from "lucide-react";
// import { toast } from '@/lib/toast-utils'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

interface ListProps {
  tab: string;
  label: string;
}

interface UpdatePayload {
  id: number;
  name?: string;
  status?: string;
  title?: string;
  type?: string[];

}

interface CreatePayload {
  name?: string;
  status?: string;
  title?: string;
  type?: string[];

}

const TableSkeleton: React.FC = () => (
  <Card className="w-full rounded-xl bg-white shadow-sm">
    <CardContent className="p-0">
      <div className="flex items-center justify-between border-b p-4">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-4 border-b px-6 py-3">
        {[...Array(7)].map((_, i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </div>

      <div className="divide-y">
        {[...Array(6)].map((_, row) => (
          <div key={row} className="grid grid-cols-7 gap-4 px-6 py-4">
            {[...Array(7)].map((_, col) => (
              <Skeleton key={col} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

export default function List({ tab, label }: ListProps) {
  const { t, i18n } = useTranslation()

  const { user, company } = useAuth();

  const isHomeBuilder = company?.crm_type == "homeBuilder";
  const isPermissionAdd = user?.permissions?.includes('home_builders.settings.add');
  const isPermissionEdit = user?.permissions?.includes('home_builders.settings.edit');
  const isPermissionDelete = user?.permissions?.includes('home_builders.settings.delete');

  const createMutation = useCreateInfo(tab, label);
  const updateMutation = useUpdateInfo(tab, label);
  const deleteMutation = useDeleteInfo(tab, label);

  const [selected, setSelected] = useState<any>(null);
  const [openEdit, setOpenEdit] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [openCreate, setOpenCreate] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

  const { data, isLoading } = useListInfo(tab, page, i18n.language);

  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [typeError, setTypeError] = useState("");
  const [editName, setEditName] = useState("");
  const [editNameError, setEditNameError] = useState("");

  const apiToInternalTypeMap: Record<string, string> = {
    "community": "community",
    "home design": "home_design",
    "model home": "model_home"
  };

  const handleEdit = (item: any) => {
    setSelected(item);

    const initialName =
      tab === "statuses"
        ? item.status
        : tab === "home-design-stories" || tab === "home-design-series"
          ? item.title
          : item.name;

    setEditName(initialName || "");
    setEditNameError("");

    if (tab === "gallery-categories" && item?.type) {
      // Map API types to internal values
      setSelectedTypes(item.type.map((t: string) => apiToInternalTypeMap[t]));
    } else {
      setSelectedTypes([]);
    }

    setOpenEdit(true);
  };


  const handleDelete = (item: any) => {
    setSelected(item);
    setOpenDelete(true);
  };

  const handleDeleteConfirm = () => {
    if (!selected) return;
    deleteMutation.mutate(selected.id, {
      onSuccess: () => {
        setOpenDelete(false);
        setPage(1);
      },
    });
  };

  // --- Handle Edit Submit ---
  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selected) return;

    const error = validateName(editName);
    setEditNameError(error);

    if (error) return;

    if (tab === "gallery-categories" && !selectedTypes.length) {
      setTypeError(t('builderOptions.errors.selectAtLeastOneType'));
      return;
    }

    const payload: UpdatePayload = { id: selected.id };

    if (tab === "statuses") {
      payload.status = editName.trim();
    } else if (tab === "home-design-stories" || tab === "home-design-series") {
      payload.title = editName.trim();
    } else {
      payload.name = editName.trim();
    }

    if (tab === "gallery-categories") {
      payload.type = selectedTypes;
    }

    updateMutation.mutate(payload, {
      onSuccess: () => {
        setOpenEdit(false);
        setEditName("");
        setEditNameError("");
      },
    });
  };


  const validateName = (value: string) => {
    if (!value.trim()) {
      return "The name field is required.";
    }

    if (value.length < 3) {
      return "The name must be at least 3 characters.";
    }

    if (value.length > 50) {
      return "The name must not exceed 50 characters.";
    }

    return "";
  };

  // --- Handle Create Submit ---
  const handleCreateSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const error = validateName(name);
    setNameError(error);

    if (error) return;

    if (tab === "gallery-categories" && !selectedTypes.length) {
      setTypeError(t('builderOptions.errors.selectAtLeastOneType'));
      return;
    }

    const payload: CreatePayload = {};

    if (tab === "statuses") {
      payload.status = name.trim();
    } else if (
      tab === "home-design-stories" ||
      tab === "home-design-series"
    ) {
      payload.title = name.trim();
    } else {
      payload.name = name.trim();
    }

    if (tab === "gallery-categories") {
      payload.type = selectedTypes;
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        setOpenCreate(false);
        setSelectedTypes([]);
        setName("");
        setNameError("");
        setTypeError("");
      },
    });
  };

  const galleryTypes = ["community", "model_home", "home_design"];

  const typeNameMap: Record<string, string> = {
    community: t('builderOptions.galleryTypes.community'),
    home_design: t('builderOptions.galleryTypes.homeDesign'),
    model_home: t('builderOptions.galleryTypes.modelHome'),
  };


  const toggleType = (type: string) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };


  if (isLoading) {

    return <TableSkeleton />
  }


  return (
    <div className=" bg-white">
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm mt-3 px-3 pb-3">

        {isHomeBuilder && isPermissionAdd && (<div className="flex justify-between items-center py-4 px-1">
          <h2 className="font-semibold">{t('builderOptions.listTitle', { label })}</h2>
          <Dialog open={openCreate} onOpenChange={setOpenCreate}>
            <DialogTrigger asChild>
              <Button><CirclePlus className='h-4 w-4' />{label}</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-white">
              <DialogHeader>
                <DialogTitle>{t('builderOptions.addDialogTitle', { label })}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateSubmit} className="grid gap-4">
                <div className="grid gap-3">
                  <Label htmlFor="name">{t('common.name')} <span className='text-destructive'>*</span></Label>
                  <Input
                    id="name"
                    name="name"
                    value={name}
                    placeholder={`${t('common.enter')} ${label}`}
                    aria-invalid={!!nameError}
                    autoComplete="off"
                    onChange={(e) => {
                      const value = e.target.value;
                      setName(value);

                      const error = validateName(value);
                      setNameError(error);
                    }}
                    className={nameError ? "border-red-500 focus-visible:ring-red-500" : ""}
                  />
                  {nameError && (
                    <p className='text-destructive flex items-center gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />{' '}
                      {nameError}
                    </p>
                  )}
                </div>

                {tab === "gallery-categories" && (
                  <>


                    <div className="grid gap-2">
                      <Label>{t('builderOptions.typeSelectAtLeastOne')}</Label>
                      {galleryTypes.map((type) => (
                        <div key={type} className="flex items-center space-x-2">
                          <Checkbox
                            id={type}
                            checked={selectedTypes.includes(type)}
                            onCheckedChange={() => {
                              toggleType(type);
                              setTypeError(""); // clear error on change
                            }}
                          />
                          <Label className="cursor-pointer" htmlFor={type}>{typeNameMap[type]}</Label>
                        </div>
                      ))}
                      {typeError && (
                        <p className="text-sm text-red-500">{typeError}</p>
                      )}
                    </div>
                  </>
                )}

                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">{t('common.cancel')}</Button>
                  </DialogClose>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? t('common.saving') : t('common.save')}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>)}

        {/* --- TABLE --- */}
        <div className='rounded-lg border border-gray-200 bg-white shadow-sm overflow-auto'>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-6 py-4 text-left font-semibold whitespace-nowrap w-1/3">{t('common.name')}</th>
                {tab === "gallery-categories" && (
                  <th className="px-6 py-4 text-center font-semibold whitespace-nowrap w-1/3">{t('builderOptions.tableHeaders.modules')}</th>
                )}
                <th className="px-6 py-4 text-right font-semibold whitespace-nowrap w-1/3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {data?.data && data.data.length > 0 ? (
                data?.data?.map((c: any) => {
                  const name: string =
                    tab === "statuses"
                      ? c.status
                      : tab === "home-design-stories" || tab === "home-design-series"
                        ? c.title
                        : c.name;

                  const isDefault = tab === "gallery-categories" && !c.is_default || tab !== "gallery-categories" && true;


                  return (
                    <tr key={c.id || c.name} className="group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150">
                      <td className="px-6 py-4 text-left text-md">{name}</td>
                      {tab === "gallery-categories" && (
                        <td className="px-6 py-4 text-center text-md">
                          {c.type
                            ?.map((t: string) => typeNameMap[t] || t)
                            .join(", ")}
                        </td>
                      )}
                      <td className="flex items-center justify-end gap-3 px-6 py-4 text-right">
                        {isDefault && isHomeBuilder && (isPermissionEdit || isPermissionDelete) ? (
                          <>
                            <TooltipProvider>
                              {/* Edit Icon */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  {isHomeBuilder && isPermissionEdit && (<img
                                    src={EditIcon}
                                    alt="edit"
                                    className="h-5 w-5 cursor-pointer"
                                    onClick={() => handleEdit(c)}
                                  />)}
                                </TooltipTrigger>
                                <TooltipContent>{t('common.edit')}</TooltipContent>
                              </Tooltip>

                              {/* Delete Icon */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  {isHomeBuilder && isPermissionDelete && (<button onClick={() => handleDelete(c)}>
                                    <Trash2 className="h-5 w-5 text-red-500" />
                                  </button>)}
                                </TooltipTrigger>
                                <TooltipContent>{t('common.delete')}</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </>) : '-'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={2} className="text-center py-4 text-gray-500">
                    {t('common.no_data_found')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* --- PAGINATION --- */}
      {data?.meta && data?.data?.length > 0 && (
        <div className="my-5">
          <Pagination
            page={page}
            total={data?.meta?.total ?? 0}
            pageSize={data?.meta?.per_page ?? 10}
            lastSize={data?.meta?.last_page}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* --- EDIT DIALOG --- */}
      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent className="sm:max-w-[425px] bg-white">
          <DialogHeader>
            <DialogTitle>{t('builderOptions.editDialogTitle', { label })}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="grid gap-4">
            <div className="grid gap-3">
              <Label htmlFor="name">{t('common.name')}</Label>
              <Input
                id="name"
                name="name"
                value={editName}
                placeholder={`${t('common.enter')} ${label}`}
                aria-invalid={!!editNameError}
                autoComplete="off"
                onChange={(e) => {
                  const value = e.target.value;
                  setEditName(value);
                  setEditNameError(validateName(value));
                }}
                className={editNameError ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              {editNameError && (
                <p className='text-destructive flex items-center gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />{' '}
                  {editNameError}
                </p>
              )}
            </div>

            {tab === "gallery-categories" && (
              <>


                <div className="grid gap-2">
                  <Label>{t('builderOptions.typeSelectAtLeastOne')}</Label>
                  {galleryTypes.map((type) => (
                    <div key={type} className="flex items-center space-x-2">
                      <Checkbox
                        id={type}
                        checked={selectedTypes.includes(type)}
                        onCheckedChange={() => {
                          toggleType(type);
                          setTypeError(""); // clear error immediately when user toggles
                        }}
                      />

                      <Label className="cursor-pointer" htmlFor={type}>{typeNameMap[type]}</Label>
                    </div>
                  ))}
                  {typeError && (
                    <p className="text-sm text-red-500">{typeError}</p>
                  )}
                </div>
              </>
            )}

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">{t('common.cancel')}</Button>
              </DialogClose>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? t('common.saving') : t('builderOptions.saveChanges')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* --- DELETE DIALOG --- */}
      <Dialog open={openDelete} onOpenChange={setOpenDelete}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t('builderOptions.deleteDialogTitle', { label })}</DialogTitle>
          </DialogHeader>
          <p>
            {t('builderOptions.deleteConfirmation', { name: selected?.name || selected?.status || selected?.title })}
          </p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('common.cancel')}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t('common.deleting') : t('common.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
