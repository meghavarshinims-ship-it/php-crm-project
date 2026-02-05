import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import React from 'react'
import AddNewEmployee from './AddEmployee'
import { useTranslation } from 'react-i18next'

interface AddEditEmployeeProps {
  type?: 'add' | 'edit';
}
function AddEditEmployee({ type = 'add' }: AddEditEmployeeProps): React.ReactElement {
  const { t } = useTranslation();
  const { identifier } = useParams({ strict: false })


  return (
    <EmployeesProvider>
      <PageHeader className='border-b' showBackButton backTo={`/${identifier}/employees/`}>
        <p className="text-lg font-semibold">
          {/* {isEditMode ? 'Edit Employee' : 'Add Employee'} */}
          {type === 'edit' ? t('employee.edit_employee') : t('employee.add_employee')}
        </p>
      </PageHeader>
      <Main className="px-4 pt-3 bg-white">
        <div className='pl-2 pr-4 pb-2 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold">{type === 'edit' ? t('employee.edit_employee') : t('employee.add_employee')} </h1>
        </div>
        <AddNewEmployee type={type} />
      </Main>
    </EmployeesProvider>
  )
}

export default AddEditEmployee
