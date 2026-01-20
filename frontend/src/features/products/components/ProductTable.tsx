import { useMemo } from 'react'
import { useProducts } from '@/features/products/hooks/useProducts'
import { getProductColumns } from '@/components/common-table/columns/productColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ProductTable/TableToolbar'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'
import { useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel } from '@tanstack/react-table'
import { useParams, useNavigate } from '@tanstack/react-router'
import DeleteConfirmDialog from './ProductTable/dialogs/DeleteConfirmDialog'
import { useTranslation } from 'react-i18next'

export default function ProductTable() {
  const navigate = useNavigate()
  const params = useParams({ strict: false })
  const identifier = (params as any)?.identifier
  const { t } = useTranslation()
  const {
    products,
    setProducts,
    page,
    setPage,
    search,
    setSearch,
    selectedRows,
    setSelectedRows,
    allSelected,
    toggleSelectAll,
    toggleRow,
    openDelete,
    setOpenDelete,
    productToDelete,
    setProductToDelete,
    handleDeleteConfirm,
    fetchPage,
    filters,
  } = useProducts()

  const columns = useMemo(
  () =>
    getProductColumns({
      selectedRows,
      toggleRow,
      toggleSelectAll,
      allSelected,
      setOpenDelete,
      setProductToDelete,
      identifier,
      navigate,
      t,
    }),
  [selectedRows, allSelected, identifier, navigate, t] // Also add t to dependencies
)


  const table = useReactTable({
    data: products,
    columns,
    manualPagination: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none py-[-1px]">
        <CardContent className="pl-3 pr-0">
          <TableToolbar
            selectedRowsData={selectedRows}
            setSelectedRows={setSelectedRows}
            onSearch={setSearch}
            setOpenDelete={setOpenDelete}
          />
          <div className="pr-3">
            {products.length > 0 ? (
              <CommonTable columns={columns} data={products} disableRowClick/>
            ) : (
              <Card className="text-center py-8 text-gray-500">
                {search ? t("common.no_data_found") || "No data found" : t("common.no_data_found") || "No data found"}
              </Card>
            )}
          </div>
        </CardContent>
      </Card>

      <DataTableNewPagination
        table={table}
        page={page}
        setPage={setPage}
        fetchPage={fetchPage}
        usePageMeta={true}
        onPageData={(res) => setProducts(res)}
        moduleKey="products"
        filters={filters}
      />

      <DeleteConfirmDialog
        open={openDelete}
        setOpen={(o) => {
          setOpenDelete(o)
          if (!o) setProductToDelete(null)
        }}
        onConfirm={handleDeleteConfirm}
        count={productToDelete ? 1 : Object.keys(selectedRows).length}
      />
    </>
  
  )
}
