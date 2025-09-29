import React from 'react'
import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { CommunityCreations } from '../components/communityCreations'

function AddCommunityPage(type:any): React.ReactElement {
  const { identifier } = useParams({ strict: false })

  return (
    <EmployeesProvider>
      <PageHeader
        showBackButton
        hideSidebar
        backTo={`/${identifier}/Community-Creations`}
      >
        <p className='text-lg font-semibold'>Add New Community</p>
      </PageHeader>

      <Main className='px-4 py-4 pt-6'>
        <CommunityCreations type={type}/>
      </Main>
    </EmployeesProvider>
  )
}

export default AddCommunityPage
