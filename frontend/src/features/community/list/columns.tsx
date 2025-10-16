
import { ActionsCommunity } from './actions';
import { ColumnDef } from '@tanstack/react-table';

interface GetColumnsProps {
   setPage?: (page: number) => void
}

type Community = {
  id: string | number
  name: string
  price: string
  status_c: number
  city: string
  salesAgent: string
  phone:string
}

export const getCommunityColumns = ({
  setPage
} :GetColumnsProps): ColumnDef<Community, any>[] => {


  return [
    {
      accessorKey: 'name',
      header: () => <div className="w-[150px] font-semibold">Community Name</div>,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#64748B]">{row.original.name}</span>
        </div>
      ),
    },
    {
      accessorKey: 'cnumber',
      header: () => <div className="w-[100px] font-semibold">Contact Number</div>,
      cell: ({ row }) => <div>{row.original.phone}</div>,
    },
    {
      accessorKey: 'city',
      header: () => <div className="w-[150px] font-semibold">City</div>,
      cell: ({ row }) => <div>{row.original.city}</div>,
    },
    {
      accessorKey: 'price',
      header: () => <div className="w-[100px] font-semibold">Price</div>,
      cell: ({ row }) => <div>{row.original.price
                  ? new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                      minimumFractionDigits: 2,
                    }).format(Number(row.original.price))
                  : ''}</div>,
    },
    {
      accessorKey: 'agent',
      header: () => <div className="w-[150px] font-semibold">Sales Agent</div>,
      cell: ({ row }) => <div>{row.original.salesAgent}</div>,
    },
    {
      accessorKey: "status",
      header: () => <div className="w-[100px] font-semibold">Lot Status</div>,
      cell: ({ row }) => {
        const status = row.original.status_c;

        return (
           <div
                  className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${
                    status == 1
                      ? 'bg-[#E3F8EA] text-[#2AAE6C]'
                      : 'bg-[#FDE9EA] text-[#ED4C5C]'
                  }`}
                >
                  {status == 1 ? 'Active' : 'Inactive'}
                </div>
        );
      },
    },
    {
      id: 'actions',
      header: () => <div className="font-semibold">Actions</div>,
      cell: ({row}) => <ActionsCommunity row={row} setPage={setPage} />
    },
  ];
};
