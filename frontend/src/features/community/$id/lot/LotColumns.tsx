import type { ColumnDef } from '@tanstack/react-table';
import EditIcon from '@/assets/Employee/EditIcon.svg';
import { Trash2,Loader2 } from 'lucide-react';
import { useNavigate, useParams } from '@tanstack/react-router'
import { deleteLot } from '@/api/lot';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from '@/lib/toast-utils'
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

interface LotRecord {
  id: number;
  lotNo: string;
  homeDesign: string | null;
  salesAgent: string;
  price: string;
  sqft: string;
  lotStatus?: string | number;
}

interface DeleteDialogProps {
  id: number;
  setAddOption: React.Dispatch<React.SetStateAction<number | undefined>>;
   children?: React.ReactNode;
}

interface GetLotColumnsProps {
  setAddOption: React.Dispatch<React.SetStateAction<number | undefined>>;
}


export const DeleteDialog: React.FC<DeleteDialogProps> = ({
  id,
  setAddOption,
  children
}) => {



   const [loading, setLoading] = useState(false)
    const [open, setOpen] = useState(false); 
   


  const handleDelete = async () => {
  
    try {
       setLoading(true)
      await deleteLot(id);
      setAddOption(id)
     
      toast.success("Lot deleted successfully", {duration:3000});
      setOpen(false);
    } catch (error) {
                                    
      toast.error("Failed to delete file",{duration:3000});
    } finally{
      setLoading(false)
      setOpen(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {children ?? <button className="btn btn-red">Delete</button>}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure ?</AlertDialogTitle>
          <AlertDialogDescription>
            You want to delete this lot. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button
    variant="destructive"
    disabled={loading}
    onClick={handleDelete}
    className="flex items-center gap-2"
  >
    {loading ? (
      <>

      <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  Deleting...
                </>
       
      </>
    ) : (
      "Delete"
    )}
  </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export const getLotColumns = ({
  setAddOption,
}: GetLotColumnsProps): ColumnDef<LotRecord, any>[] => {

  const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
        const { id:communityId } = useParams({
        from: '/$identifier/_authenticated/community/$id/',
      })


      const { user, company } = useAuth();
      const requiredPermissionEdit ='home_builders.community.edit';
      const requiredPermissionDelete ='home_builders.community.delete';
      const isHomeBuilder = company?.crm_type == "homeBuilder";
  
      const isPermissionEdit =  user?.permissions?.includes(requiredPermissionEdit);
      const isPermissionDelete =  user?.permissions?.includes(requiredPermissionDelete);


  return [
    {
      accessorKey: 'lotNo',
      header: () => <div className="w-[80px] font-semibold">Lot No</div>,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#64748B]">{row.original.lotNo}</span>
        </div>
      ),
    },
    {
      accessorKey: 'Home Design',
      header: () => <div className="w-[100px] font-semibold">Home Designs</div>,
      cell: ({ row }) => <div>{row.original.homeDesign}</div>,
    },
    {
      accessorKey: 'Sales Agent',
      header: () => <div className="w-[150px] font-semibold">Sales Agent</div>,
      cell: ({ row }) => <div>{row.original.salesAgent}</div>,
    },
    {
      accessorKey: 'price',
      header: () => <div className="w-[100px] font-semibold">Price</div>,
      cell: ({ row }) => <div>{row.original.price}</div>
    },
    {
      accessorKey: "lotStatus",
      header: () => <div className="w-[100px] font-semibold">Lot Status</div>,
      cell: ({ row }) => {
        const rawStatus = row.original.lotStatus;
        const status = rawStatus ? String(rawStatus) : undefined;

        const statusColors: Record<string, string> = {
          Available: "bg-green-100 text-green-700",
          Reserved: "bg-yellow-100 text-yellow-700",
          "Under Contract": "bg-blue-100 text-blue-700",
          Sold: "bg-red-100 text-red-700",
          Hold: "bg-gray-200 text-black",
          "Construction Started": "bg-purple-100 text-purple-700",
        };

        const colorClass =
          statusColors[status ?? ""] || "bg-gray-100 text-black";

        return (
          <div
            className={`inline-block rounded-sm px-2 py-1 text-xs text-center font-semibold w-[138px] mx-w-[140px] ${colorClass}`}
          >
            {status || "Unknown"}
          </div>
        );
      },
    },
    {
      accessorKey: 'sqft',
      header: () => <div className="w-[100px] font-semibold">Sq Feet</div>,
      cell: ({ row }) => <div>{row.original.sqft}</div>,
    },
    {
      id: 'actions',
      header: () => <div className="font-semibold">Actions</div>,
      cell: ({row}) => (
       
       <TooltipProvider>
            <div className="flex items-center gap-2">
              {/* Edit Button */}
              <Tooltip>
                <TooltipTrigger asChild>
                 { isHomeBuilder && isPermissionEdit && ( <button
                    className=""
                    onClick={() =>
                      navigate({
                        to: `/${identifier}/lot/editLot?id=${row.original.id}&community_id=${communityId}`,
                      })
                    }
                  >
                    <img src={EditIcon} alt="edit" className="h-5 w-5" />
                  </button> )}
                </TooltipTrigger>
                <TooltipContent>
                  <p>Edit</p>
                </TooltipContent>
              </Tooltip>

  
              { isHomeBuilder && isPermissionDelete && (
               <DeleteDialog
                id={row.original.id}
                setAddOption={setAddOption}
              >

                    <button title="Delete" className="">
                      <Trash2 className="h-5 w-5 text-red-500" />
                    </button>
                    </DeleteDialog>
              )}
        
            </div>
          </TooltipProvider> 
      ),
    },
  ];
};
