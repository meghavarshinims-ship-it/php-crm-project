import { ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TFunction } from 'i18next'
import { ColumnDef } from '@tanstack/react-table'
import { Reseller } from '../api/resellerApi'
import ResellerActionCell from './ResellerActionCell'

const avatarPalette = [
  { bg: "#FEE2E2", text: "#B91C1C" },
  { bg: "#DCFCE7", text: "#166534" },
  { bg: "#DBEAFE", text: "#1E3A8A" },
  { bg: "#FEF9C3", text: "#92400E" },
  { bg: "#EDE9FE", text: "#5B21B6" },
  { bg: "#FCE7F3", text: "#9D174D" },
  { bg: "#FFEDD5", text: "#C2410C" },
  { bg: "#F3F4F6", text: "#111827" },
  { bg: "#CCFBF1", text: "#0F766E" },
  { bg: "#E0E7FF", text: "#3730A3" },
]


export const getResellerColumns = ({ setPage, t }: { setPage: (page: number) => void; t: TFunction }): ColumnDef<Reseller>[] => [
  // {
  //   id: 'select',
  //   header: ({ table }) => (
  //     <Checkbox
  //       checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
  //       onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
  //       aria-label="Select all"
  //       className="scale-125 border-gray-300"
  //     />
  //   ),
  //   cell: ({ row }) => (
  //     <Checkbox
  //       checked={row.getIsSelected()}
  //       onCheckedChange={(v) => row.toggleSelected(!!v)}
  //       aria-label="Select row"
  //       className="scale-125 border-gray-300"
  //     />
  //   ),
  //   enableSorting: false,
  //   enableHiding: false,
  //   size: 40,
  // },

  {
    accessorKey: 'name',
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        {t("reseller.columns.name", { defaultValue: "Reseller Name" })}
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => {
      const reseller = row.original
      const name = reseller.name || '—'
      const logo = reseller.reseller_logo || null
      const firstLetter = name !== '—' ? name.charAt(0).toUpperCase() : '?'
      const paletteIndex = row.index % avatarPalette.length
      const { bg, text } = avatarPalette[paletteIndex]

      return (
        <div className="flex items-center gap-2">
          {logo ? (
            <img
              src={
                logo.startsWith('http')
                  ? logo
                  : `${import.meta.env.VITE_API_BASE_URL}/storage/${logo}`
              }
              alt={name}
              onError={(e) => {
                e.currentTarget.style.display = 'none'
                e.currentTarget.nextElementSibling?.classList.remove('hidden')
              }}
              className="w-8 h-8 rounded-full object-cover border border-gray-200"
            />
          ) : null}

          {!logo && (
            <div
              className="w-8 h-8 flex items-center justify-center rounded-full font-normal border border-gray-200"
              style={{ backgroundColor: bg, color: text }}
            >
              {firstLetter}
            </div>
          )}

          <span className="text-gray-800 font-medium capitalize">{name}</span>
        </div>
      )
    },
  },

  {
    accessorKey: 'contact_person',
    header: () => <div className="font-semibold">{t("reseller.columns.contact_person", { defaultValue: "Contact Person" })}</div>,
    cell: ({ row }) => <div className="text-gray-600 capitalize">{row.original.contact_person}</div>,
  },

  {
    accessorKey: 'email',
    header: () => <div className="font-semibold">{t("reseller.columns.email", { defaultValue: "Email" })}</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.email}</div>,
  },

  {
    accessorKey: 'phone_number',
    header: () => <div className="font-semibold">{t("reseller.columns.phone", { defaultValue: "Phone" })}</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.phone_number}</div>,
  },

  {
    accessorKey: 'no_of_companies',
    header: () => <div className="font-semibold">{t("reseller.columns.no_of_companies", { defaultValue: "No. of Companies" })}</div>,
    cell: ({ row }) => <div className="text-gray-600 pl-4">{row.original.no_of_companies}</div>,
  },

  {
    accessorKey: 'created_at',
    header: () => <div className="font-semibold">{t("reseller.columns.created_at", { defaultValue: "Created At" })}</div>,
    cell: ({ row }) => {
      const date = new Date(row.original.created_at)
      return <div className="text-gray-600">{date.toLocaleDateString()}</div>
    },
  },

  {
    id: 'action',
    header: () => <div className="font-semibold">{t("reseller.columns.action", { defaultValue: "Action" })}</div>,
    cell: ({ row }) => <ResellerActionCell row={row} setPage={setPage} t={t} />,
  },
]
