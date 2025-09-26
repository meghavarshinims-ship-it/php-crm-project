import React from 'react'
import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import HomeDesignsForm from '../HomeDesignsForm'

function Index(): React.ReactElement {
  const { identifier, homeDesignId } = useParams({ strict: false })
  const isEditMode = !!homeDesignId

  return (
    <EmployeesProvider>
      <PageHeader
        showBackButton
        hideSidebar
        backTo={`/${identifier}/home-designs/`}
      >
        <p className='text-lg font-semibold'>
          {isEditMode ? 'Edit Home Design' : 'Add New Home Designs'}
        </p>
      </PageHeader>

      <Main className='px-4 py-4 pt-6'>
        <HomeDesignsForm isEditMode={isEditMode} homeDesignId={homeDesignId} />
      </Main>
    </EmployeesProvider>
  )
}

export default Index
