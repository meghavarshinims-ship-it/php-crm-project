import { useMemo, useState } from 'react'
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
import { Skeleton } from '@/components/ui/skeleton'

export default function ProductTable() {
  const navigate = useNavigate()
  const params = useParams({ strict: false })
  const identifier = (params as any)?.identifier
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)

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

  function ProductTableContentSkeleton() {
    return (
      <div className="divide-y">
        {[...Array(6)].map((_, row) => (
          <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
            {[...Array(6)].map((_, col) => (
              <Skeleton key={col} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    )
  }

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
            {loading ? (
              <div className="border rounded-md">
                <div className="bg-[#F3F4F8] h-[50px] border-b">
                  <div className="grid grid-cols-6 gap-4 px-6 py-3">
                    {[...Array(6)].map((_, i) => (
                      <Skeleton key={i} className="h-4 w-20" />
                    ))}
                  </div>
                </div>
                <ProductTableContentSkeleton />
              </div>
            ) : (
              <CommonTable 
                columns={columns} 
                data={products} 
                disableRowClick 
                emptyState={
                  <p className="text-center text-gray-500 py-6 text-[15px]">
                      {t('common.no_results_found')} "{search}"
                  </p>
                }
              />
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
        moduleKey="products"
        filters={filters}
        onLoadingChange={(isLoading) => {
          setLoading(isLoading)
        }}
        onPageData={(res) => setProducts(res)}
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
