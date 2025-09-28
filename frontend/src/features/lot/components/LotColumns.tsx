import type { ColumnDef } from '@tanstack/react-table';
import EditIcon from '@/assets/Employee/EditIcon.svg';
import { Trash2 } from 'lucide-react';

export interface LotRecord {
  id: number;
  lotNo: string;
  phaseType: string;
  buyerName: string;
  price: string;
  sqft: string;
  lotStatus: 'Sold' | 'Unsold';
}

export const getLotColumns = (): ColumnDef<LotRecord, any>[] => {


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
        const isUnsold = status.toLowerCase() === 'unsold';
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
      cell: () => (
        <div className="flex items-center gap-2">
          <button title="Edit" className="">
            <img src={EditIcon} alt="edit" className="h-5 w-5" />
          </button>

          <button title="Delete" className="">
            <Trash2 className="h-5 w-5 text-red-500" />
          </button>
        </div>
      ),
    },
  ];
};
