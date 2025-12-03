import { useMemo, useState } from 'react'
import { Product } from '../types/product'
import { getProductColumns } from '@/components/common-table/columns/productColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ProductTable/TableToolbar'
import { DataTableNewPagination, MetaShape } from '@/components/common-table/pagination/DataTableNewPagination'
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { useTranslation } from "react-i18next"


// Static mock data matching the image
const mockProducts: Product[] = [
  { id: 1,  product_name: 'Arches CRM Suite',            product_code: 'ARC-001', product_active: true,  product_owner: 'Yaseer' },
  { id: 2,  product_name: 'Arches Lead Manager',         product_code: 'ARC-002', product_active: true,  product_owner: 'Thinesh Ananth' },
  { id: 3,  product_name: 'Arches Ticketing Engine',     product_code: 'ARC-003', product_active: true,  product_owner: 'Mohan Raj' },

  { id: 4,  product_name: 'Arches Notification Hub',     product_code: 'ARC-004', product_active: true,  product_owner: 'Praveen Kumar' },
  { id: 5,  product_name: 'Arches Billing Portal',       product_code: 'ARC-005', product_active: true,  product_owner: 'Vignesh S' },
  { id: 6,  product_name: 'Arches Workflow Studio',      product_code: 'ARC-006', product_active: true,  product_owner: 'Harish R' },

  { id: 7,  product_name: 'Arches API Gateway',          product_code: 'ARC-007', product_active: true,  product_owner: 'Mohan Raj' },
  { id: 8,  product_name: 'Arches File Manager',         product_code: 'ARC-008', product_active: true,  product_owner: 'Yaseer' },
  { id: 9,  product_name: 'Arches HR Module',            product_code: 'ARC-009', product_active: true,  product_owner: 'Vishnu S' },

  { id: 10, product_name: 'Arches Attendance Tracker',   product_code: 'ARC-010', product_active: true,  product_owner: 'Thinesh Ananth' },
  { id: 11, product_name: 'Arches Project Board',        product_code: 'ARC-011', product_active: true,  product_owner: 'Praveen Kumar' },
  { id: 12, product_name: 'Arches Analytics Studio',     product_code: 'ARC-012', product_active: true,  product_owner: 'Harish R' },

  { id: 13, product_name: 'Hexagon CRM Pro',               product_code: 'HEX-013', product_active: true,  product_owner: 'Mohan Raj' },
  { id: 14, product_name: 'Hexagon Invoice System',        product_code: 'HEX-014', product_active: true,  product_owner: 'Vishnu S' },
  { id: 15, product_name: 'Hexagon Marketing Engine',      product_code: 'HEX-015', product_active: true,  product_owner: 'Yaseer' },

  { id: 16, product_name: 'Hexagon Support Desk',          product_code: 'HEX-016', product_active: true,  product_owner: 'Thinesh Ananth' },
  { id: 17, product_name: 'Hexagon Chatbot Suite',         product_code: 'HEX-017', product_active: true,  product_owner: 'Harish R' },
  { id: 18, product_name: 'Hexagon Telecaller AI',         product_code: 'HEX-018', product_active: true,  product_owner: 'Praveen Kumar' },

  { id: 19, product_name: 'Hexagon Inventory Control',     product_code: 'HEX-019', product_active: true,  product_owner: 'Vignesh S' },
  { id: 20, product_name: 'Hexagon Payment Hub',           product_code: 'HEX-020', product_active: true,  product_owner: 'Yaseer' },
  { id: 21, product_name: 'Hexagon SMS Gateway',           product_code: 'HEX-021', product_active: true,  product_owner: 'Mohan Raj' },

  { id: 22, product_name: 'Hexagon Vendor Suite',          product_code: 'HEX-022', product_active: true,  product_owner: 'Harish R' },
  { id: 23, product_name: 'Hexagon Warranty System',       product_code: 'HEX-023', product_active: true,  product_owner: 'Vignesh S' },
  { id: 24, product_name: 'Hexagon Purchase Order App',    product_code: 'HEX-024', product_active: true,  product_owner: 'Thinesh Ananth' },

  { id: 25, product_name: 'Arches Inventory Sync',       product_code: 'ARC-025', product_active: true,  product_owner: 'Praveen Kumar' },
  { id: 26, product_name: 'Arches Sales Dashboard',      product_code: 'ARC-026', product_active: true,  product_owner: 'Vishnu S' },
  { id: 27, product_name: 'Arches Scheduler Pro',        product_code: 'ARC-027', product_active: true,  product_owner: 'Harish R' },

  { id: 28, product_name: 'Hexagon Reports Hub',           product_code: 'HEX-028', product_active: true,  product_owner: 'Yaseer' },
  { id: 29, product_name: 'Hexagon Asset Manager',         product_code: 'HEX-029', product_active: true,  product_owner: 'Mohan Raj' },
  { id: 30, product_name: 'Hexagon Data Lake',             product_code: 'HEX-030', product_active: true,  product_owner: 'Thinesh Ananth' },
];



export default function ProductTable() {
    const { t } = useTranslation(); 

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
