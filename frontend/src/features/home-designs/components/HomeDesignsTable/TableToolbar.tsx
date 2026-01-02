import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { getHomeDesignStatus } from '@/api/Dropdown'
import { Button } from '@/components/ui/button'
import MultiSelect from '@/components/multi-select'
import { SingleSelectDropdown } from '@/components/common-table/selectDropDown/SingleSelectDropdown'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Filters } from '../HomeDesignsTable'
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'

type Props = {
  currentFilters: Filters
  onFiltersChange: (filters: Filters) => void
  onExportClick?: () => void
}

const TableToolbar: React.FC<Props> = ({ currentFilters, onFiltersChange, onExportClick }) => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { identifier } = useParams({ strict: false })
  const { user, company } = useAuth();

  const isHomeBuilder = company?.crm_type === "homeBuilder";
  const isPermission = user?.permissions?.includes('home_builders.home_designs.add');

  const [statusOptions, setStatusOptions] = useState<{ label: string; value: string }[]>([])

  /** Fetch dropdowns */
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [statusesData] = await Promise.all([getHomeDesignStatus()])
        setStatusOptions(statusesData.map((s: any) => ({
          label: s.name,
          value: String(s.id)
        })))
      } catch (err) {
        console.error(t('homeDesign.dropdown_fetch_failed'), err)
      }
    }
    fetchOptions()
  }, [])

  /** Clear all filters */
  const clearFilters = () => {
    onFiltersChange({
      search: '',
      stories: [],
      series: [],
      status_get: '',
      beds: [],
      baths: [],
      squareFeet: [],
      page: 1,
    })
  }

  const hasActiveFilters =
    currentFilters.search.trim() !== '' ||
    currentFilters.stories.length > 0 ||
    currentFilters.series.length > 0 ||
    currentFilters.status_get !== '' ||
    currentFilters.beds.length > 0 ||
    currentFilters.baths.length > 0 ||
    currentFilters.squareFeet.length > 0

  /** Beds Dropdown */
  const bedOptions = [
    { id: 'l3', name: t('homeDesign.beds.less_than_3') },
    { id: '3', name: t('homeDesign.beds.3') },
    { id: '3.5', name: t('homeDesign.beds.3_5') },
    { id: '4', name: t('homeDesign.beds.4') },
    { id: '4.5', name: t('homeDesign.beds.4_5') },
    { id: '5', name: t('homeDesign.beds.5_plus') }
  ]

  /** Baths Dropdown */
  const bathOptions = [
    { id: 'l3', name: t('homeDesign.baths.less_than_3') },
    { id: '3', name: t('homeDesign.baths.3') },
    { id: '3.5', name: t('homeDesign.baths.3_5') },
    { id: '4', name: t('homeDesign.baths.4') },
    { id: '4.5', name: t('homeDesign.baths.4_5') },
    { id: '5', name: t('homeDesign.baths.5_plus') }
  ]

  /** Square Footage Dropdown */
  const squareFeetOptions = [
    { id: 'l3', name: t('homeDesign.squareFeet.less_than_3000') },
    { id: '3000-3500', name: '3000-3500' },
    { id: '3500-4000', name: '3500-4000' },
    { id: '4000-4500', name: '4000-4500' },
    { id: '4500-5000', name: '4500-5000' },
    { id: '5000-5500', name: '5000-5500' },
    { id: '5500', name: t('homeDesign.squareFeet.5500_plus') }
  ]

  return (
    <div className="flex w-full flex-col gap-4 rounded-xl bg-white py-4 lg:flex-row lg:items-top lg:justify-between">
      
      {/* Search + Filters */}
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
        <div className="flex flex-wrap gap-4">
          
          {/* Search */}
          <div className="relative w-full sm:w-50">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <Input
              type="text"
              placeholder={t('homeDesign.search_placeholder')}
              value={currentFilters.search}
              onChange={e => onFiltersChange({ ...currentFilters, search: e.target.value, page: 1 })}
              className="h-10 w-full rounded-sm border border-gray-300 pr-3 pl-9 text-sm"
            />
          </div>

          {/* Filters */}
          <MultiSelect
            label=""
            options={bedOptions}
            value={currentFilters.beds}
            onChange={v => onFiltersChange({ ...currentFilters, beds: v })}
            placeholder={t('homeDesign.beds.label')}
            width="w-[140px]"
          />

          <MultiSelect
            label=""
            options={bathOptions}
            value={currentFilters.baths}
            onChange={v => onFiltersChange({ ...currentFilters, baths: v })}
            placeholder={t('homeDesign.baths.label')}
            width="w-[140px]"
          />

          <MultiSelect
            label=""
            options={squareFeetOptions}
            value={currentFilters.squareFeet}
            onChange={v => onFiltersChange({ ...currentFilters, squareFeet: v })}
            placeholder={t('homeDesign.squareFeet.label')}
            width="w-[145px]"
          />

          <SingleSelectDropdown
            label={t('homeDesign.status')}
            placeholder={t('homeDesign.status')}
            options={statusOptions}
            value={statusOptions.find(o => o.value === currentFilters.status_get) || null}
            onChange={opt => onFiltersChange({ ...currentFilters, status_get: opt?.value || '' })}
          />

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters} className="h-10">
              {t('homeDesign.clear_filters')}
            </Button>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex w-full items-top justify-end gap-2 sm:w-auto">

        {/* Add Button */}
        {isHomeBuilder && isPermission && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="rounded-md bg-[var(--crm-btn-color)] p-2 text-white"
                  onClick={() => navigate({ to: `/${identifier}/home-designs/add/` })}
                >
                  <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" align="center">
                <p>{t('homeDesign.add_home_design')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        {/* Export Button */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => onExportClick?.()}
                className="hover:bg-gray-200 hover:shadow bg-white border-[1.5px] border-gray-300 px-2 rounded-md"
              >
                <img src="/images/Employee/exportArrow.svg" alt="ExportIcon" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" align="center">
              <p>{t('homeDesign.export_home_designs')}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

      </div>
    </div>
  )
}

export default React.memo(TableToolbar)
