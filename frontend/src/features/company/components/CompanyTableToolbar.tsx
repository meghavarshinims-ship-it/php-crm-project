import React from 'react'
import { useTranslation } from 'react-i18next'
import { CirclePlus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select'
// import {
//   Tooltip,
//   TooltipContent,
//   TooltipProvider,
//   TooltipTrigger,
// } from '@/components/ui/tooltip'

type Props = {
  onSearch?: (query: string) => void
  searchQuery?: string
  onPackageFilter?: (value: string) => void
  packageFilter?: string
  onAddCompany?: () => void
}

const CompanyTableToolbar: React.FC<Props> = ({
  onSearch,
  searchQuery = '',
  // onPackageFilter,
  // packageFilter = '',
  onAddCompany,
}) => {
  const { t } = useTranslation()
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const keyword = e.target.value.replace(/[^a-zA-Z0-9 ]/g, '');
    onSearch?.(keyword);
  }

  // const handlePackageChange = (value: string) => {
  //   onPackageFilter?.(value)
  // }

  return (
    <div className='flex flex-col sm:flex-row w-full items-end sm:items-center justify-between bg-white px-0 py-4 gap-3 sm:gap-0'>
      {/* Search box */}
      <div className='relative w-full sm:w-[300px]'>
        <Search className='absolute top-2.5 left-2 h-4 w-4 text-gray-400' />
        <Input
          type='text'
          placeholder={t('common.search_placeholder', { defaultValue: 'Search...' })}
          value={searchQuery}
          onChange={handleSearchChange}
          className='pl-8'
        />
      </div>
      <div className='flex gap-2'>
        <div className='w-full sm:w-[200px]'>
          {/* <Select value={packageFilter} onValueChange={handlePackageChange}>
            <SelectTrigger className='w-full'>
              <SelectValue placeholder='Filter by Package' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>All Packages</SelectItem>
              <SelectItem value='basic'>Basic</SelectItem>
              <SelectItem value='standard'>Standard</SelectItem>
              <SelectItem value='premium'>Premium</SelectItem>
              <SelectItem value='enterprise'>Enterprise</SelectItem>
            </SelectContent>
          </Select> */}
        </div>
        <div className='flex items-center gap-2'>
          <Button
            onClick={onAddCompany}
            className='rounded-md bg-[var(--crm-btn-color)] p-2 text-white transition hover:opacity-90'
            variant='default'
          >
            <CirclePlus /> {t('company.actions.add', { defaultValue: 'Add Company' })}
          </Button>
          {/* <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={onAddCompany}
                  className='rounded-md bg-[var(--crm-btn-color)] p-2 text-white transition hover:opacity-90'
                  variant='default'
                >
                  <img src='/images/Employee/AddIcon.svg' alt='Add company' />
                </Button>
              </TooltipTrigger>
              <TooltipContent side='top' align='center'>
                <p>Add Company</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider> */}
        </div>
      </div>
    </div>
  )
}

export default CompanyTableToolbar
