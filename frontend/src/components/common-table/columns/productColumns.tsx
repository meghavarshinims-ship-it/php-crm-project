import { ColumnDef } from '@tanstack/react-table'
import { Product } from '@/features/products/types/product'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Check, ArrowUp, ArrowDown, ArrowDownUpIcon } from 'lucide-react'
import { avatarPalette } from './contactColumns'

interface ProductColumnOptions {
  selectedRows: Record<number, boolean>
  toggleRow: (row: Product) => void
  allSelected: boolean
  toggleSelectAll: () => void
  setSorting: (fn: (prev: any) => any) => void
  sorting: any
  handleSort: (field: string, currentOrder: 'asc' | 'desc', setSorting: any) => void
  t: (key: string) => string     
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
  handleSort,
  sorting,
  setSorting,
  t,
}: ProductColumnOptions): ColumnDef<Product>[] => {

  return [
    {
      accessorKey: 'product_name',
      header: () => (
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
          <div
            className="pl-4 text-black font-bold cursor-pointer flex items-center gap-1 mb-1"
            onClick={() => handleSort('product_name', sorting.sortOrder, setSorting)}
          >
            {t("product_list.label_product_name")}
            {getSortIcon(
              sorting.sortBy === 'product_name' ? sorting.sortOrder : undefined
            )}
          </div>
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
              <AvatarFallback style={{ color: color.text, backgroundColor: color.bg }}>
                {product.product_name?.[0]?.toUpperCase() || 'P'}
              </AvatarFallback>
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
      header: () => (
        <div className="font-bold text-black cursor-pointer flex items-center gap-1">
          {t("product_list.label_product_code")}
          {getSortIcon(
            sorting.sortBy === 'product_code' ? sorting.sortOrder : undefined
          )}
        </div>
      ),
      cell: ({ row }) => (
        <div className="font-medium text-xs text-[#64676E]">
          {row.original.product_code || '-'}
        </div>
      ),
    },

    // 🔹 ACTIVE STATUS
    {
      accessorKey: 'product_active',
      header: () => (
        <div className="font-bold text-black cursor-pointer flex items-center gap-1">
          {t("product_list.label_product_active")}
          {getSortIcon(
            sorting.sortBy === 'product_active' ? sorting.sortOrder : undefined
          )}
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center">
          {row.original.product_active ? (
            <Check className="w-5 h-5 text-green-600" />
          ) : (
            <div className="w-5 h-5" />
          )}
        </div>
      ),
    },

    // 🔹 PRODUCT OWNER
    {
      accessorKey: 'product_owner',
      header: () => (
        <div className="font-bold text-black cursor-pointer flex items-center gap-1">
          {t("product_list.label_product_owner")}
          {getSortIcon(
            sorting.sortBy === 'product_owner' ? sorting.sortOrder : undefined
          )}
        </div>
      ),
      cell: ({ row }) => (
        <div className="font-medium text-xs text-[#64676E]">
          {row.original.product_owner}
        </div>
      ),
    },
  ]
}
