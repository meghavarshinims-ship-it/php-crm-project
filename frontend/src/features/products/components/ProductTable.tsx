import { useEffect, useMemo, useState } from 'react'
import { Product } from '../types/product'
import { getProductColumns } from '@/components/common-table/columns/productColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ProductTable/TableToolbar'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { useTranslation } from "react-i18next"
import { getProducts, deleteProduct, deleteProducts } from '@/api/product'
import { useParams, useNavigate } from '@tanstack/react-router'
import DeleteConfirmDialog from './ProductTable/dialogs/DeleteConfirmDialog'
import { toast } from '@/lib/toast-utils'

export default function ProductTable() {
  const { t ,i18n} = useTranslation();
  const params = useParams({ strict: false })
  const identifier = (params as any)?.identifier

  const [products, setProducts] = useState<Product[]>([])

  // State for query params
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState({
    sortBy: 'product_name',
    sortOrder: 'asc' as 'asc' | 'desc',
  })

  // Delete State
  const [openDelete, setOpenDelete] = useState(false)
  const [productToDelete, setProductToDelete] = useState<number | null>(null)

  const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
  // Combined filters for the pagination component
  const filters = useMemo(() => ({
    search,
    sort_by: sorting.sortBy,
    sort_order: sorting.sortOrder
  }), [search, sorting])

  const fetchMeta = async (currentFilters: any) => {
    try {
      const response = await getProducts({ page: 1, per_page: 10, ...currentFilters }, i18n.language)
      return { meta: response.meta, links: response.links }
    } catch (error) {
      console.error("Failed to fetch meta", error)
      return null
    }
  }

  const fetchPage = async (pageParam: number, currentFilters: any) => {
    try {
      const response = await getProducts({ page: pageParam, per_page: 10, ...currentFilters }, i18n.language)
      return response.data
    } catch (error) {
      console.error("Failed to fetch page", error)
      return []
    }
  }
  useEffect(() => {
  fetchMeta(filters)
  fetchPage(1, filters)
  }, [filters, i18n.language])

  const allSelected = products.length > 0 && products.every(d => selectedRows[d.id])

  const toggleSelectAll = () => {
    const newState = allSelected
      ? {}
      : Object.fromEntries(products.map(d => [d.id, true])) as Record<number, boolean>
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
    setSortingState: (value: { sortBy: string; sortOrder: 'asc' | 'desc' }) => void,
  ) => {
    const newOrder = currentOrder === 'asc' ? 'desc' : 'asc'
    setSortingState({ sortBy: field, sortOrder: newOrder })
    // Page reset handled by filters change in DataTableNewPagination
  }

  const handleDeleteConfirm = async () => {
    if (productToDelete) {
      // Single delete
      await deleteProduct(productToDelete)
      setProducts(prev => prev.filter(p => p.id !== productToDelete))
      // Also remove from selectedRows if present
      if (selectedRows[productToDelete]) {
        const newSelected = { ...selectedRows }
        delete newSelected[productToDelete]
        setSelectedRows(newSelected)
      }
      setProductToDelete(null)
      toast.success(t("product_list.product_deleted_success") || "Product deleted successfully")
    } else {
      // Bulk delete
      const ids = Object.keys(selectedRows).map(Number)
      if (ids.length > 0) {
        await deleteProducts(ids)
        setProducts(prev => prev.filter(p => !selectedRows[p.id]))
        setSelectedRows({})
        toast.success(t("product_list.products_deleted_success") || "Products deleted successfully")
      }
    }
    // Refresh logic or refetch could be here, but local update is faster
  }

  const navigate = useNavigate()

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
        setOpenDelete,
        setProductToDelete,
        identifier,
        navigate
      }),
    [sorting, selectedRows, allSelected, t, identifier, navigate]
  )

  const table = useReactTable({
    data: products,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
  })

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none py-[-1px]">
        <CardContent className="pl-3 pr-0">
          <TableToolbar
            selectedRowsData={selectedRows}
            setSelectedRows={setSelectedRows}
            onSearch={(term: string) => setSearch(term)}
            setOpenDelete={setOpenDelete}
          />
          <div className='pr-3'>
            <CommonTable<Product> columns={columns} data={products} toggleRow={toggleRow} />
          </div>
        </CardContent>
      </Card>

      <DataTableNewPagination
        table={table}
        page={page}
        setPage={setPage}
        fetchMeta={fetchMeta}
        fetchPage={fetchPage}
        onPageData={(data: Product[]) => setProducts(data)}
        moduleKey="products"
        filters={filters}
      />
      <DeleteConfirmDialog
        open={openDelete}
        setOpen={(open) => {
          setOpenDelete(open)
          if (!open) setProductToDelete(null)
        }}
        onConfirm={handleDeleteConfirm}
        count={productToDelete ? 1 : Object.keys(selectedRows).length}
      />
    </>
  )
}
