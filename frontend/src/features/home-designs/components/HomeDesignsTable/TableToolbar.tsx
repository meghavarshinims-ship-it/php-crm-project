import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Search } from 'lucide-react'
//import { getHomeDesignStories, getHomeDesignStatus,getHomeDesignSeries } from '@/api/Dropdown'
import { getHomeDesignStatus } from '@/api/Dropdown'
import { Button } from '@/components/ui/button'
import { SingleSelectDropdown } from '@/components/common-table/selectDropDown/SingleSelectDropdown'
import MultiSelect from '@/components/multi-select'
import { Filters } from '../HomeDesignsTable'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useAuth } from '@/context/AuthContext';

type Props = {
  currentFilters: Filters
  onFiltersChange: (filters: Filters) => void
  onExportClick?: () => void
}

const TableToolbar: React.FC<Props> = ({ currentFilters, onFiltersChange, onExportClick }) => {
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })

    const { user, company } = useAuth();
    const isHomeBuilder = company?.crm_type == "homeBuilder";
    const isPermission =  user?.permissions?.includes('home_builders.home_designs.add');
  
  

  const [statusOptions, setStatusOptions] = useState<{ label: string; value: string }[]>([])
 // const [storyOptions, setStoryOptions] = useState<{ name: string; id: string }[]>([])
 //  const [seriesOptions, setSeriesOptions] = useState<{ name: string; id: string }[]>([])

  /** Fetch story & status options once */
  useEffect(() => {
    const fetchOptions = async () => {
      try {
       /* const [storiesData, statusesData,seriesData] = await Promise.all([
          getHomeDesignStories(),
          getHomeDesignStatus(),
          getHomeDesignSeries()
        ])*/
        const [ statusesData] = await Promise.all([
         // getHomeDesignStories(),
          getHomeDesignStatus(),
         // getHomeDesignSeries()
        ])
        
     //   setStoryOptions(storiesData.map((s: any) => ({ name: s.title, id: String(s.id) })))
        setStatusOptions(statusesData.map((s: any) => ({ label: s.name, value: String(s.id) })))
      //  setSeriesOptions(seriesData.map((s: any) => ({ name: s.title, id: String(s.id) })))
      } catch (err) {
        console.error('Dropdown fetch failed:', err)
      }
    }
    fetchOptions()
  }, [])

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


  const bedOptions = [
    { id: 'l3', name: '<3 Beds' },
    { id: '3', name: '3 Beds' },
    { id: '3.5', name: '3.5 Beds' },
    { id: '4', name: '4 Beds' },
    { id: '4.5', name: '4.5 Beds' },
    { id: '5', name: '5+ Beds' }
  ]

    const bathOptions = [
    { id: 'l3', name: '<3 Baths' },
    { id: '3', name: '3 Baths' },
    { id: '3.5', name: '3.5 Baths' },
    { id: '4', name: '4 Baths' },
    { id: '4.5', name: '4.5 Baths' },
    { id: '5', name: '5+ Baths' }
  ]


  const squareFeetOptions = [
    { id: 'l3', name: ' <3000' },
    { id: '3000-3500', name: '3000-3500' },
    { id: '3500-4000', name: '3500-4000' },
    { id: '4000-4500', name: '4000-4500' },
    { id: '4500-5000', name: '4500-5000' },
    { id: '5000-5500', name: '5000-5500' },
    { id: '5500', name: '5500+' }
  ]


  /** Render */
  return (
    <div className="flex w-full flex-col gap-4 rounded-xl bg-white p-4 lg:flex-row lg:items-top lg:justify-between">
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
        <div className="flex flex-wrap gap-4">
          <div className="relative w-full sm:w-50">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search Home Designs"
            value={currentFilters.search}
            onChange={e =>
              onFiltersChange({ ...currentFilters, search: e.target.value, page: 1 })
            }
            className="h-10 w-full rounded-sm border border-gray-300 pr-3 pl-10 text-sm"
          />
        </div>
        {/*  <MultiSelect
            label=""
            options={seriesOptions}
            value={currentFilters.series}
            onChange={v => onFiltersChange({ ...currentFilters, series: v })}
            placeholder="Series"
          />

          <MultiSelect
            label=""
            options={storyOptions}
            value={currentFilters.stories}
            onChange={v => onFiltersChange({ ...currentFilters, stories: v })}
            placeholder="Stories"
          />*/}

          <MultiSelect
            label=""
            options={bedOptions}
            value={currentFilters.beds}
            onChange={v => onFiltersChange({ ...currentFilters, beds: v })}
            placeholder="Beds"
            width="w-[140px]"
          />

          <MultiSelect
            label=""
            options={bathOptions}
            value={currentFilters.baths}
            onChange={v => onFiltersChange({ ...currentFilters, baths: v})}
            placeholder="Baths"
            width="w-[140px]"
          />

          <MultiSelect
            label=""
            options={squareFeetOptions}
            value={currentFilters.squareFeet}
            onChange={v => onFiltersChange({ ...currentFilters, squareFeet: v})}
            placeholder="Sq Ft"
            width="w-[145px]"
          />

          <SingleSelectDropdown
            label="Status"
            placeholder="Status"
            options={statusOptions}
            value={statusOptions.find(o => o.value === currentFilters.status_get) || null}
            onChange={opt =>
              onFiltersChange({ ...currentFilters, status_get: opt?.value || ''})
            }
          />

          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters} className="h-10">
              Clear Filters
            </Button>
          )}
        </div>
      </div>

      <div className="flex w-full items-top justify-end gap-2 sm:w-auto">

       { isHomeBuilder && isPermission && ( <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="rounded-lg bg-[var(--crm-btn-color)] p-2 text-white"
                  onClick={() => navigate({ to: `/${identifier}/home-designs/add/` })}
                >
                  <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" align="center">
                <p>Add Home Design</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>)}

          {/* Export Button with Tooltip */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={() => onExportClick?.()}
                  className="hover:bg-gray-200 hover:shadow bg-white border-[1.5px] border-gray-300 px-2 rounded-lg"
                >
                  <img src="/images/Employee/exportArrow.svg" alt="ExportIcon" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" align="center">
                <p>Export Home Designs</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
    </div>
  )
}

export default React.memo(TableToolbar)
