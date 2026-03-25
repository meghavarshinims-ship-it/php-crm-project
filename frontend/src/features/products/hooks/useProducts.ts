import { useState, useMemo, useRef, useEffect } from 'react'
import { getProducts, deleteProduct, deleteProducts } from '@/api/product'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from '@/lib/toast-utils'
import { Product } from '../types/product'

export const useProducts = () => {
  const { i18n, t } = useTranslation()
  const queryClient = useQueryClient()

  const [products, setProducts] = useState<Product[]>([])
  const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [openDelete, setOpenDelete] = useState(false)
  const [productToDelete, setProductToDelete] = useState<number | null>(null)

  const filters = useMemo(() => ({ search }), [search])

  // -------------------- FETCH PAGE --------------------
  const fetchPage = async (pageParam: number, currentFilters: any) => {
    try {
      const res = await getProducts(
        { page: pageParam, per_page: 10, ...currentFilters },
        i18n.language
      )
      setProducts(res.data || [])
      return res
    } catch (error) {
      console.error('Failed to fetch page', error)
      setProducts([])
      return { data: [], meta: { total: 0, last_page: 1, per_page: 10 }, links: [] }
    }
  }

  // -------------------- DELETE --------------------
  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteProduct(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
    onError: () => toast.error('Failed to delete product', { duration: 3000 }),
  })

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: number[]) => deleteProducts(ids),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
    onError: () => toast.error('Failed to delete products', { duration: 3000 }),
  })

  const handleDeleteConfirm = async () => {
    try {
      if (productToDelete) {
        await deleteMutation.mutateAsync(productToDelete)
        setProducts(p => p.filter(x => x.id !== productToDelete))
        toast.success(t('product_list.product_deleted_success'), { duration: 3000 })
      } else {
        const ids = Object.keys(selectedRows).map(Number)
        if (ids.length) {
          await bulkDeleteMutation.mutateAsync(ids)
          setProducts(p => p.filter(x => !selectedRows[x.id]))
          toast.success(t('product_list.products_deleted_success'), { duration: 3000 })
        }
      }
      setSelectedRows({})
      setProductToDelete(null)
    } catch (error) {
      console.error(error)
    }
  }
const prevLangRef = useRef(i18n.language)

useEffect(() => {
  if (prevLangRef.current !== i18n.language) {
    prevLangRef.current = i18n.language
    fetchPage(page, filters)
  }
}, [i18n.language])

  // -------------------- SELECTION --------------------
  const allSelected =
    Array.isArray(products) &&
    products.length > 0 &&
    products.every(d => selectedRows[d.id])

  const toggleSelectAll = () => {
    setSelectedRows(
      allSelected
        ? {}
        : Object.fromEntries(products.map(d => [d.id, true]))
    )
  }

  const toggleRow = (row: Product) => {
    setSelectedRows(prev => {
      const next = { ...prev }
      next[row.id] ? delete next[row.id] : (next[row.id] = true)
      return next
    })
  }

  return {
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
  }
}
