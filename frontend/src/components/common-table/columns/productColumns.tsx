import { ColumnDef } from '@tanstack/react-table'
import { Product } from '@/features/products/types/product'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { ArrowUp, ArrowDown, ArrowDownUpIcon, ArrowUpDown } from 'lucide-react'
import { avatarPalette } from './contactColumns'

import { MoreVertical, PencilLine, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

interface ProductColumnOptions {
  selectedRows: Record<number, boolean>
  toggleRow: (row: Product) => void
  allSelected: boolean
  toggleSelectAll: () => void
  // setSorting: (fn: (prev: any) => any) => void
  // sorting: any
  // handleSort: (field: string, currentOrder: 'asc' | 'desc', setSorting: any) => void
  t: (key: string) => string
  setOpenDelete: (open: boolean) => void
  setProductToDelete: (id: number | null) => void
  identifier: string
  navigate: (to: any) => void
}

// 🔹 Sorting icons
export const getSortIcon = (
  sort: false | 'asc' | 'desc' | undefined
): React.ReactNode => {
  if (sort === 'asc') return <ArrowUp className="ml-2 w-4 h-4" />
  if (sort === 'desc') return <ArrowDown className="ml-2 w-4 h-4" />
  return <ArrowDownUpIcon className="ml-2 w-4 h-4" />
}

// 🔹 MAIN EXPORT — NOW HOOK IS INSIDE FUNCTION (VALID)
export const getProductColumns = ({
  selectedRows,
  toggleRow,
  allSelected,
  toggleSelectAll,
  // handleSort,
  // sorting,
  // setSorting,
  t,
  setOpenDelete,
  setProductToDelete,
  identifier,
  navigate
}: ProductColumnOptions): ColumnDef<Product>[] => {

  return [
    {
      accessorKey: 'product_name',
      header: ({ column }) => (
        <div className="flex items-center mt-1 ml-2 w-[250px] gap-3">
          <Checkbox
            checked={allSelected}
            onClick={(e) => e.stopPropagation()}
            onCheckedChange={toggleSelectAll}
            className="mb-1 scale-125 bg-white border-[1.5px] border-gray-300 shadow-none 
            data-[state=checked]:bg-[#EEF0FE] 
            data-[state=checked]:text-[var(--crm-btn-color)] 
            data-[state=checked]:border-[var(--crm-btn-color)]"
          />
          {/* <div
            className="pl-4 text-black font-bold cursor-pointer flex items-center gap-1 mb-1"
            onClick={() => handleSort('product_name', sorting.sortOrder, setSorting)}
          >
            {t("product_list.label_product_name")}
            {getSortIcon(
              sorting.sortBy === 'product_name' ? sorting.sortOrder : undefined
            )}
          </div> */}
          <Button
            variant="ghost"
            className="pl-4 font-bold text-black flex items-center gap-1 hover:bg-transparent !p-0"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t("product_list.label_product_name")}
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
          </Button>
        </div>
      ),
      cell: ({ row }) => {
        const product = row.original
        const paletteIndex = product.id % avatarPalette.length
        const color = avatarPalette[paletteIndex]

        return (
          <div className="flex items-center gap-3 ml-2 min-w-[250px] w-max pr-2">
            <Checkbox
              checked={!!selectedRows[product.id]}
              onClick={(e) => e.stopPropagation()}
              onCheckedChange={() => toggleRow(product)}
              className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none 
              data-[state=checked]:bg-[#EEF0FE] 
              data-[state=checked]:text-[var(--crm-btn-color)] 
              data-[state=checked]:border-[var(--crm-btn-color)]"
            />
            <Avatar>
              {typeof product.image_url === "string" && product.image_url.trim() !== "" ? ( <AvatarImage src={product.image_url} className="object-cover" />
                ) : ( <AvatarFallback style={{ color: color.text, backgroundColor: color.bg }}>
               {product.product_name?.[0]?.toUpperCase() || 'P'}
                </AvatarFallback> )}
            </Avatar>
            <div className="w-full text-wrap">
              {product.product_name}
            </div>
          </div>
        )
      },
    },

    // 🔹 PRODUCT CODE
    {
      accessorKey: 'product_code',
      header: ({ column }) => (
        // <div className="font-bold text-black cursor-pointer flex items-center gap-1">
        //   {t("product_list.label_product_code")}
        //   {getSortIcon(
        //     sorting.sortBy === 'product_code' ? sorting.sortOrder : undefined
        //   )}
        // </div>
        <Button
            variant="ghost"
            className="pl-4 font-bold text-black flex items-center gap-1 hover:bg-transparent !p-0"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t("product_list.label_product_code")}
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="font-medium text-xs text-[#64676E]">
          {row.original.product_code || '-'}
        </div>
      ),
    },

    // 🔹 ACTIVE STATUS
    {
      accessorKey: 'is_active',
      header: () => (
        <div className="font-bold text-black cursor-pointer flex items-center gap-1">
          {t("product_list.label_product_active")}
          {/* {getSortIcon(
            sorting.sortBy === 'is_active' ? sorting.sortOrder : undefined
          )} */}
        </div>
      ),
      cell: ({ row }) => {
        const status = row.original.is_active ? "active" : "inactive"

        const color =
          status === "active"
            ? "text-green-600 bg-green-100"
            : "text-red-600 bg-red-100"

        const dotColor =
          status === "active"
            ? "bg-green-600"
            : "bg-red-600"

        return (
          <div
            className={`flex items-center justify-center gap-2 max-w-[100px] font-medium capitalize p-1 px-2 rounded-sm ${color}`}
          >
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${dotColor}`}
            ></span>
            <div className="truncate">
              {t(`common.${status}`)}
            </div>
          </div>
        )
      },
    },
    // 🔹 PRODUCT OWNER
    {
      accessorKey: 'owner', // Changed to owner object
      header: ({ column }) => (
        // <div className="font-bold text-black cursor-pointer flex items-center gap-1">
        //   {t("product_list.label_product_owner")}
        //   {getSortIcon(
        //     sorting.sortBy === 'owner_id' ? sorting.sortOrder : undefined
        //   )}
        // </div>
        <Button
            variant="ghost"
            className="pl-4 font-bold text-black flex items-center gap-1 hover:bg-transparent !p-0"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t("product_list.label_product_owner")}
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
        </Button>
      ),
      cell: ({ row }) => {
        const owner = row.original.owner
        return (
          <div className="font-medium text-xs text-[#64676E]">
            {owner ? `${owner.first_name} ${owner.last_name}` : '-'}
          </div>
        )
      },
    },

    // 🔹 ACTIONS
    {
      accessorKey: 'actions',
      header: () => (
        <div className="font-bold text-black">{t("contact.action")}</div> // Reusing contact translation or add new
      ),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const product = row.original;

        return (
          <div className="relative flex items-center">
            <Popover>
              <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button size="icon" variant="ghost">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[150px] h-auto p-0 right-0 absolute">
                <div className="flex flex-col">
                  <div
                    className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                    onClick={() => {
                      toggleRow(product);
                      navigate({ to: `/${identifier}/products/edit/${product.id}` });
                    }}
                  >
                    <PencilLine className="w-5 h-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground font-medium text-start">{t("common.edit")}</span>
                  </div>

                  <div
                    className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                    onClick={(event) => {
                      event.stopPropagation();
                      setProductToDelete(product.id);
                      setOpenDelete(true);
                      toggleRow(product);
                    }}
                  >
                    <Trash2 className="w-5 h-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground font-medium text-start">{t("common.delete")}</span>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        );
      },
    }
  ]
}
