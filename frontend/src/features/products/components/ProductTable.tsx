import { useMemo, useState } from 'react'
import { Product } from '../types/product'
import { getProductColumns } from '@/components/common-table/columns/productColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ProductTable/TableToolbar'
import { DataTableNewPagination, MetaShape } from '@/components/common-table/pagination/DataTableNewPagination'
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { useTranslation } from "react-i18next"

export default function ProductTable() {
  const { t } = useTranslation(); 

  // Move ALL mock data INSIDE the component
  const mockProducts = useMemo(() => [
     { id: 1,  product_name: t("product_list.product_name_1"), product_code: t("product_list.product_code_1"), product_active: true,  product_owner: t("product_list.product_owner_1") },
    { id: 2,  product_name: t("product_list.product_name_2"), product_code: t("product_list.product_code_2"), product_active: true,  product_owner: t("product_list.product_owner_2") },
    { id: 3,  product_name: t("product_list.product_name_3"), product_code: t("product_list.product_code_3"), product_active: true,  product_owner: t("product_list.product_owner_3") },

    { id: 4,  product_name: t("product_list.product_name_4"), product_code: t("product_list.product_code_4"), product_active: true,  product_owner: t("product_list.product_owner_4") },
    { id: 5,  product_name: t("product_list.product_name_5"), product_code: t("product_list.product_code_5"), product_active: true,  product_owner: t("product_list.product_owner_5") },
    { id: 6,  product_name: t("product_list.product_name_6"), product_code: t("product_list.product_code_6"), product_active: true,  product_owner: t("product_list.product_owner_6") },

    { id: 7,  product_name: t("product_list.product_name_7"), product_code: t("product_list.product_code_7"), product_active: true,  product_owner: t("product_list.product_owner_7") },
    { id: 8,  product_name: t("product_list.product_name_8"), product_code: t("product_list.product_code_8"), product_active: true,  product_owner: t("product_list.product_owner_8") },
    { id: 9,  product_name: t("product_list.product_name_9"), product_code: t("product_list.product_code_9"), product_active: true,  product_owner: t("product_list.product_owner_9") },

    { id: 10, product_name: t("product_list.product_name_10"), product_code: t("product_list.product_code_10"), product_active: true,  product_owner: t("product_list.product_owner_10") },
    { id: 11, product_name: t("product_list.product_name_11"), product_code: t("product_list.product_code_11"), product_active: true,  product_owner: t("product_list.product_owner_11") },
    { id: 12, product_name: t("product_list.product_name_12"), product_code: t("product_list.product_code_12"), product_active: true,  product_owner: t("product_list.product_owner_12") },

    { id: 13, product_name: t("product_list.product_name_13"), product_code: t("product_list.product_code_13"), product_active: true,  product_owner: t("product_list.product_owner_13") },
    { id: 14, product_name: t("product_list.product_name_14"), product_code: t("product_list.product_code_14"), product_active: true,  product_owner: t("product_list.product_owner_14") },
    { id: 15, product_name: t("product_list.product_name_15"), product_code: t("product_list.product_code_15"), product_active: true,  product_owner: t("product_list.product_owner_15") },

    { id: 16, product_name: t("product_list.product_name_16"), product_code: t("product_list.product_code_16"), product_active: true,  product_owner: t("product_list.product_owner_16") },
    { id: 17, product_name: t("product_list.product_name_17"), product_code: t("product_list.product_code_17"), product_active: true,  product_owner: t("product_list.product_owner_17") },
    { id: 18, product_name: t("product_list.product_name_18"), product_code: t("product_list.product_code_18"), product_active: true,  product_owner: t("product_list.product_owner_18") },

    { id: 19, product_name: t("product_list.product_name_19"), product_code: t("product_list.product_code_19"), product_active: true,  product_owner: t("product_list.product_owner_19") },
    { id: 20, product_name: t("product_list.product_name_20"), product_code: t("product_list.product_code_20"), product_active: true,  product_owner: t("product_list.product_owner_20") },
    { id: 21, product_name: t("product_list.product_name_21"), product_code: t("product_list.product_code_21"), product_active: true,  product_owner: t("product_list.product_owner_21") },

    { id: 22, product_name: t("product_list.product_name_22"), product_code: t("product_list.product_code_22"), product_active: true,  product_owner: t("product_list.product_owner_22") },
    { id: 23, product_name: t("product_list.product_name_23"), product_code: t("product_list.product_code_23"), product_active: true,  product_owner: t("product_list.product_owner_23") },
    { id: 24, product_name: t("product_list.product_name_24"), product_code: t("product_list.product_code_24"), product_active: true,  product_owner: t("product_list.product_owner_24") },

    { id: 25, product_name: t("product_list.product_name_25"), product_code: t("product_list.product_code_25"), product_active: true,  product_owner: t("product_list.product_owner_25") },
    { id: 26, product_name: t("product_list.product_name_26"), product_code: t("product_list.product_code_26"), product_active: true,  product_owner: t("product_list.product_owner_26") },
    { id: 27, product_name: t("product_list.product_name_27"), product_code: t("product_list.product_code_27"), product_active: true,  product_owner: t("product_list.product_owner_27") },
    
    { id: 28, product_name: t("product_list.product_name_28"), product_code: t("product_list.product_code_28"), product_active: true,  product_owner: t("product_list.product_owner_28") },
    { id: 29, product_name: t("product_list.product_name_29"), product_code: t("product_list.product_code_29"), product_active: true,  product_owner: t("product_list.product_owner_29") },
    { id: 30, product_name: t("product_list.product_name_30"), product_code: t("product_list.product_code_30"), product_active: true,  product_owner: t("product_list.product_owner_30") },
  ] as Product[], [t]);

  const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
  const [sorting, setSorting] = useState({
    sortBy: 'product_name',
    sortOrder: 'asc' as 'asc' | 'desc',
  })

  const allSelected = mockProducts.length > 0 && mockProducts.every(d => selectedRows[d.id])

  const toggleSelectAll = () => {
    const newState = allSelected
      ? {}
      : Object.fromEntries(mockProducts.map(d => [d.id, true])) as Record<number, boolean>
    setSelectedRows(newState)
  }

  const toggleRow = (row: Product) => {
    setSelectedRows((prev) => {
      const newRows = { ...prev }
      if (newRows[row.id]) delete newRows[row.id]
      else newRows[row.id] = true
      return newRows
    })
  }

  const handleSort = (
    field: string,
    currentOrder: 'asc' | 'desc',
    setSorting: (value: { sortBy: string; sortOrder: 'asc' | 'desc' }) => void,
  ) => {
    const newOrder = currentOrder === 'asc' ? 'desc' : 'asc'
    setSorting({ sortBy: field, sortOrder: newOrder })
    // Static data - no API call needed
  }

  const columns = useMemo(
    () =>
      getProductColumns({
        selectedRows,
        toggleRow,
        toggleSelectAll,
        allSelected,
        handleSort,
        sorting,
        setSorting,
        t,
      }),
    [sorting, selectedRows, allSelected,t]
  )

  const table = useReactTable({
    data: mockProducts,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  })

  // Mock metadata for pagination
  const mockMeta: MetaShape = {
    meta: {
      last_page: 1,
      per_page: 10,
      total: 3,
    },
    links: [],
  }

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none py-[-1px]">
        <CardContent className="pl-3 pr-0">
          <TableToolbar selectedRowsData={selectedRows} setSelectedRows={setSelectedRows} />
          <div className='pr-3'>
            <CommonTable<Product> columns={columns} data={mockProducts} toggleRow={toggleRow} />
          </div>
        </CardContent>
      </Card>

      <DataTableNewPagination
        table={table}
        page={1}
        setPage={() => {}}
        fetchMeta={async () => mockMeta}
        fetchPage={async () => mockProducts}
        moduleKey="products"
        filters={{}}
      />
    </>
  )
}