import type { ColumnDef } from '@tanstack/react-table';
import EditIcon from '@/assets/Employee/EditIcon.svg';
import { Trash2 } from 'lucide-react';
import { useNavigate, useParams } from '@tanstack/react-router'
import { deleteLot } from '@/api/lot';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from 'sonner'

interface LotRecord {
  id: number;
  lotNo: string;
  phaseType: string | null;
  buyerName: string;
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




  const handleDelete = async () => {
  
    try {
      await deleteLot(id);
      setAddOption(id)
      toast.success("Lot deleted successfully!");
      
    } catch (error) {
                                    
      toast.error("Failed to delete file");
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {children ?? <button className="btn btn-red">Delete</button>}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete this Lot.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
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
      accessorKey: 'phaseType',
      header: () => <div className="w-[100px] font-semibold">Phase Type</div>,
      cell: ({ row }) => <div>{row.original.phaseType}</div>,
    },
    {
      accessorKey: 'buyerName',
      header: () => <div className="w-[150px] font-semibold">Buyer Name</div>,
      cell: ({ row }) => <div>{row.original.buyerName}</div>,
    },
    {
      accessorKey: 'price',
      header: () => <div className="w-[100px] font-semibold">Price</div>,
      cell: ({ row }) => <div>{row.original.price}</div>,
    },
    {
      accessorKey: 'lotStatus',
      header: () => <div className="w-[100px] font-semibold">Lot Status</div>,
      cell: ({ row }) => {
        const status = row.original.lotStatus;
       // const isUnsold = status.toLowerCase() === 'unsold';
       const isUnsold ='';
        return (
          <div
            className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${
              isUnsold ? 'bg-[#FDE9EA] text-[#ED4C5C]' : 'bg-[#FFF7E8] text-[#F5A524]'
            }`}
          >
            {status}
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
        <div className="flex items-center gap-2">
          <button title="Edit" className="" onClick={ () =>  navigate({ to: `/${identifier}/lot/editLot?id=${row.original.id}&community_id=${communityId}` })  }>
            <img src={EditIcon} alt="edit" className="h-5 w-5" />
          </button>

             <DeleteDialog
      id={row.original.id}
      setAddOption={setAddOption}
    >

          <button title="Delete" className="">
            <Trash2 className="h-5 w-5 text-red-500" />
          </button>
          </DeleteDialog>
        </div>

        
      ),
    },
  ];
};
