import { Search, Trash2, CirclePlus, RefreshCw } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { useTranslation } from "react-i18next"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Input } from '@/components/ui/input'
import { syncShopifyProducts, syncCRMToShopify } from '@/api/shopify'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface TableToolbarProps {
  selectedRowsData: Record<number, boolean>
  setSelectedRows: (rows: Record<number, boolean>) => void
  onSearch: (term: string) => void
  setOpenDelete: (open: boolean) => void
}

export default function TableToolbar({ selectedRowsData, onSearch, setOpenDelete }: TableToolbarProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient()

  const [searchInput, setSearchInput] = useState('')
  const [isSyncing, setIsSyncing] = useState(false)
  const [isSyncingToShopify, setIsSyncingToShopify] = useState(false)
  const [isShopifyNotConnected, setIsShopifyNotConnected] = useState(false)
  const navigate = useNavigate()
  const params = useParams({ strict: false })
  const identifier = (params as any)?.identifier
  const hasSelected = Object.keys(selectedRowsData).length > 0

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      onSearch(searchInput)
    }, 500)

    return () => clearTimeout(delayDebounceFn)
  }, [searchInput, onSearch])

  const handleCreateProduct = () => {
    navigate({ to: `/${identifier}/products/add` })
  }

  const handleSyncShopify = async () => {
    setIsSyncing(true)
    try {
      const response = await syncShopifyProducts()
      const message = response?.message || response?.data?.message || t('product_list.shopify_sync_success') || 'Products synced from Shopify successfully'
      toast.success(message, { duration: 3000 })
      // Invalidate products query to refresh the list
      queryClient.invalidateQueries({ queryKey: ["products"] })
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.response?.data?.errorMessage || error?.message || t('product_list.shopify_sync_failed') || 'Failed to sync products from Shopify'
      if (errorMessage === "Product not found" || "Shopify not connected") {
        setIsShopifyNotConnected(true)
      } else {
        toast.error(errorMessage, { duration: 3000 })
      }
    } finally {
      setIsSyncing(false)
    }
  }

  const handleSyncToShopify = async () => {
    setIsSyncingToShopify(true)
    try {
      const response = await syncCRMToShopify()
      const message = response?.message || response?.data?.message || t('product_list.shopify_sync_to_success') || 'Products synced to Shopify successfully'
      toast.success(message, { duration: 3000 })
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || t('product_list.shopify_sync_to_failed') || 'Failed to sync products to Shopify'
      toast.error(errorMessage, { duration: 3000 })
    } finally {
      setIsSyncingToShopify(false)
    }
  }

  return (
    <div className='pt-1 pb-3 pr-3'>
      <div className="flex justify-between items-center w-full gap-3 flex-col sm:flex-row">
        <div className="relative mr-3 md:mr-0 w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
          <Input
            type="text"
            placeholder={t("common.search") || "Search"}
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            className="pl-9 pr-4 py-1.5 border border-gray-300 rounded-md w-full sm:w-72 h-[36px]"
          />
        </div>

        <div className="flex justify-end items-center gap-2 rctlButtonSvgHeightWidth w-full sm:w-auto">
          <TooltipProvider>
            {/* Add Product */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="hover:bg-(--crm-btnHover-color) bg-(--crm-btn-color) hover:shadow sm:w-auto sm:px-4"
                  onClick={handleCreateProduct}
                >
                  <CirclePlus className="h-5 w-5" /> <span className="hidden sm:block">{t('common.add')}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t("product_list.button_add_product")}</p>
              </TooltipContent>
            </Tooltip>

            {/* Sync Shopify (From Shopify to CRM) */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size="icon"
                  className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300 h-9 w-9'
                  onClick={handleSyncShopify}
                  disabled={isSyncing || isSyncingToShopify}
                >
                  <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t("product_list.sync_shopify") || "Sync from Shopify"}</p>
              </TooltipContent>
            </Tooltip>

            {/* Sync to Shopify (From CRM to Shopify) */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size="icon"
                  className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300 h-9 w-9 hidden'
                  onClick={handleSyncToShopify}
                  disabled={isSyncing || isSyncingToShopify}
                >
                  <RefreshCw className={`h-4 w-4 text-blue-600 ${isSyncingToShopify ? 'animate-spin' : ''}`} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t("product_list.sync_to_shopify") || "Sync to Shopify"}</p>
              </TooltipContent>
            </Tooltip>

            {/* Bulk Delete */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size="icon"
                  className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300 h-9 w-9'
                  onClick={() => setOpenDelete(true)}
                  disabled={!hasSelected}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t("common.delete") || "Delete Products"}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <Dialog open={isShopifyNotConnected} onOpenChange={setIsShopifyNotConnected}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t("common.notifications")}</DialogTitle>
            <DialogDescription className="text-left text-[15px] py-4 text-gray-500">
              {t("common.shopify_account_not_configured")} <br />{t("common.connect_your_shopify")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">{t("common.close")}</Button>
            </DialogClose>
            <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md "
              onClick={() => navigate({ to: `/${identifier}/integrations`, search: { highlight: 'shopify' } })}
            >
              {t("software_integration.connect")} {t("integrations.shopify.name")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
