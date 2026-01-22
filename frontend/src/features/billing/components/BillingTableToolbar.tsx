import React from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'

type Props = {
  onSearch?: (e: React.ChangeEvent<HTMLInputElement>) => void
  onAddBilling?: () => void
  onExport?: () => void
  onImport?: () => void
  searchQuery: string
}

import { useTranslation } from 'react-i18next'

const BillingTableToolbar: React.FC<Props> = ({
  onSearch,
  onAddBilling,
  searchQuery,
}) => {
  const { t } = useTranslation()

  return (
    <div className="flex w-full items-center justify-between bg-white px-0 py-4">
      <div className="relative w-full sm:w-[300px]">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
        <Input
          type="text"
          placeholder={t('billing.search_placeholder')}
          value={searchQuery}
          onChange={onSearch}
          className="pl-8 w-[240px] sm:w-full"
        />
      </div>

      <div className="flex items-center gap-2">
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onAddBilling}
                className="p-2 bg-[var(--crm-btn-color)] text-white rounded-md"
                variant="default"
              >
                <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" align="center">
              <p>{t('billing.add_billing')} </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}

export default BillingTableToolbar
