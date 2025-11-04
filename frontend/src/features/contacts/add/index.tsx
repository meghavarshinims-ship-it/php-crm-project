import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import AddContact from './addNewContact'
import { usePermissionStore } from '@/stores/permissionStore'


function Index(): React.ReactElement {
  const { identifier } = useParams({ strict: false })
  const industryType = usePermissionStore((state) => state.industryType)

  return (
    <EmployeesProvider>
      <PageHeader showBackButton backTo={`/${identifier}/contacts/`}>
        <p className="text-lg font-semibold">Add New {industryType === 'homeBuilder' ? 'Buyer' : 'Contact'}</p>
      </PageHeader>

      <Main className="pt-6 px-4 py-4 bg-gray-100">
        <AddContact />
      </Main>
    </EmployeesProvider>
  )
}

export default Index
