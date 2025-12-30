import { useParams,useNavigate } from "@tanstack/react-router";
import { useState,useEffect } from "react";
import useDeleteCommunity from "../hooks/useDeleteCommunity";
import { useTranslation } from 'react-i18next'
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DialogClose } from "@radix-ui/react-dialog"
import { toast } from '@/lib/toast-utils'
import { Button } from "@/components/ui/button";
import { Trash2,EllipsisVertical,Loader2, PencilLine } from 'lucide-react';
// import EditIcon from '@/assets/Employee/EditIcon.svg';
import { useAuth } from '@/context/AuthContext';

interface ActionsCellProps {
  row: any;
  setPage?: (page: number) => void;
}

export function ActionsCommunity({ row, setPage }: ActionsCellProps) {
  const { t } = useTranslation()
  const model = row.original;
  const { identifier } = useParams({ strict: false });
  const navigate = useNavigate();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);


  const { user, company } = useAuth();
  const isHomeBuilder = company?.crm_type == "homeBuilder";
  const isPermissionEdit =  user?.permissions?.includes('home_builders.community.edit');
  const isPermissionDelete =  user?.permissions?.includes('home_builders.community.delete');


  const onEdit = () => {
    setPopoverOpen(false);
    navigate({ to: `/${identifier}/community/${row.original.id}` });
  };

  const deleteMutation = useDeleteCommunity();

  const handleDelete = async () => {
    try {
      setLoading(true);
      if (setPage) setPage(1);
      await deleteMutation.mutateAsync(model.id);
      toast.success(t('community.fileManagement.fileDeleted'), { duration: 3000 });
    } catch (error) {
      toast.error(t('community.fileManagement.deleteFailed'), { duration: 3000 });
    } finally {
      setLoading(false);
      setDialogOpen(false);
    }
  };

  useEffect(() => {
    setPopoverOpen(dialogOpen);
  }, [dialogOpen]);

  return (
     isHomeBuilder && (isPermissionEdit || isPermissionDelete) ?  ( <div className='relative flex w-full items-center'>
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <Button size='icon' variant='ghost' aria-label='Open action menu'>
            <EllipsisVertical className='h-4 w-4' />
          </Button>
        </PopoverTrigger>
        <PopoverContent className='absolute right-0 w-[140px] p-0' align='end'>
          <div className='flex w-full flex-col '>
           { isHomeBuilder && isPermissionEdit && ( <button
              className='flex h-full cursor-pointer items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-[#F3F4F8]'
              onClick={onEdit}
            >
              <PencilLine className="w-5 h-5 text-muted-foreground" />
              {t('common.edit')}
            </button> )}
            { isHomeBuilder && isPermissionDelete && ( <button
              className='flex cursor-pointer items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-[#F3F4F8]'
              onClick={() => setDialogOpen(true)}
            >
              <Trash2 className='h-5 w-5 text-muted-foreground' />
              {t('common.delete')}
            </button> ) }
          </div>
        </PopoverContent>
      </Popover>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className='sm:max-w-[425px]'>
          <DialogHeader>
            <DialogTitle>{t('common.confirm')}</DialogTitle>
            <DialogDescription>
              {t('contact.details.delete_confirmation.msg')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant='outline' disabled={loading}>
                {t('common.cancel')}
              </Button>
            </DialogClose>
            <Button onClick={handleDelete} variant='destructive' disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {t('common.deleting')}
                </>
              ) : (
                t('common.delete')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div> ) :"-" 
  );
}