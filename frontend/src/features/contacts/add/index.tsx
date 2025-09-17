import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import AddContact from './addNewContact'


function Index(): React.ReactElement {
  const { identifier } = useParams({ strict: false })

  return (
    <EmployeesProvider>
      <PageHeader showBackButton hideSidebar backTo={`/${identifier}/contacts/`}>
        <p className="text-lg font-semibold">Add New Contact</p>
      </PageHeader>

      <Main className="pt-6 px-4 py-4 bg-gray-100">
        <AddContact />
      </Main>
    </EmployeesProvider>
  )
}

export default Index
