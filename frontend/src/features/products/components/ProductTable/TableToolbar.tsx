import { Search, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { useTranslation } from "react-i18next"


interface TableToolbarProps {
  selectedRowsData: Record<number, boolean>
  setSelectedRows: (rows: Record<number, boolean>) => void
}

export default function TableToolbar(_props: TableToolbarProps) {
      const { t } = useTranslation();
  
  const [searchInput, setSearchInput] = useState('')
  const navigate = useNavigate()
  const params = useParams({ strict: false })
  const identifier = (params as any)?.identifier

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
            placeholder="Search"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            className="pl-10 pr-4 py-1.5 border border-gray-300 rounded-md w-full sm:w-72"
          />
        </div>

        <div className="flex justify-center items-center gap-3 rctlButtonSvgHeightWidth w-full sm:w-auto">
          <Button 
            className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] rounded-md shadow-none h-9 px-4 font-medium flex items-center gap-2" 
            onClick={handleCreateProduct}
          >
              <Plus />
          {t("product_list.button_add_product")}
          </Button>
        </div>
      </div>
    </div>
  )
}
