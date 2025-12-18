import { Search, Plus, Trash2 } from 'lucide-react'
import * as React from 'react'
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

interface TableToolbarProps {
  selectedRowsData: Record<number, boolean>
  setSelectedRows: (rows: Record<number, boolean>) => void
  onSearch: (term: string) => void
  setOpenDelete: (open: boolean) => void
}

export default function TableToolbar({ selectedRowsData, onSearch, setOpenDelete }: TableToolbarProps) {
  const { t } = useTranslation();

  const [searchInput, setSearchInput] = useState('')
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

  return (
    <div className='pt-1 pb-3 pr-3'>
      <div className="flex justify-between items-center w-full gap-3 flex-col sm:flex-row">
        <div className="relative mr-3 md:mr-0 w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
          <input
            type="text"
            placeholder={t("product_list.search_placeholder") || "Search"}
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            className="pl-10 pr-4 py-1.5 border border-gray-300 rounded-md w-full sm:w-72"
          />
        </div>

        <div className="flex justify-center items-center gap-2 rctlButtonSvgHeightWidth w-full sm:w-auto">
          <TooltipProvider>
            {/* Add Product */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="p-2 border bg-[var(--crm-btn-color)] text-white rounded-md hover:bg-[var(--crm-btnHover-color)] hover:shadow h-9 w-9"
                  onClick={handleCreateProduct}
                >
                  <Plus className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t("product_list.button_add_product")}</p>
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
                <p>{t("product_list.delete_products") || "Delete Products"}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </div>
  )
}
