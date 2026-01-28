// index.tsx (main page)
import { PageHeader } from '@/components/ui/page-header'
import { useState } from 'react'
import { getHomeColumns } from '@/components/common-table/columns/HomeDesignsColumns'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { HomeDesignsTable } from './components/HomeDesignsTable'
import { useTranslation } from 'react-i18next'


export default function HomeDesigns() {

  const { t } = useTranslation()
  const [deleteRefresh, setDeleteRefresh] = useState(0)

  const handleDeleteSuccess = (id: number) => {
    setDeleteRefresh(id)
   
  }

  const columns = getHomeColumns({
    t,
    onDeleteSuccess: handleDeleteSuccess,
  })



  return (
    <EmployeesProvider>
      <PageHeader className='border-b'>{t('homeDesign.title')}</PageHeader>
      <Main className='bg-white py-3 pl-2 pr-1 lg:pl-0 lg:pr-2'>
        <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t('homeDesign.title')}</h1>
        </div>
        <HomeDesignsTable
          columns={columns}
          data={[]}
          refreshTrigger={deleteRefresh}
        />
      </Main>
    </EmployeesProvider>
  )
}
