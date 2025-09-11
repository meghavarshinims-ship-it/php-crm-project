import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import React from 'react'
import AddNewEmployee from './AddEmployee'

interface AddEditEmployeeProps {
  type?: 'add' | 'edit';
}
function AddEditEmployee({ type = 'add' }: AddEditEmployeeProps): React.ReactElement {
  const { identifier } = useParams({ strict: false })


  return (
    <EmployeesProvider>
      <PageHeader showBackButton hideSidebar backTo={`/${identifier}/employees/`}>
        <p className="text-lg font-semibold">
          {/* {isEditMode ? 'Edit Employee' : 'Add Employee'} */}
          {type === 'edit' ? 'Edit Employee' : 'Add Employee'}
        </p>
      </PageHeader>

      <Main className="px-4 py-4 bg-white">
        <AddNewEmployee type={type} />
      </Main>
    </EmployeesProvider>
  )
}

export default AddEditEmployee
