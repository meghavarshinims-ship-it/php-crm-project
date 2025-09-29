import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import ModelHomesForm from '../add/ModelHomesForm'


function EditModalHomePage(): React.ReactElement {
    const { identifier } = useParams({ strict: false })

    return (
        <EmployeesProvider>
            <PageHeader showBackButton hideSidebar backTo={`/${identifier}/model-homes/`}>
                <p className="text-lg font-semibold">Add New Model Homes</p>
            </PageHeader>

            <Main className="pt-6 px-4 py-4">
                <ModelHomesForm />
            </Main>
        </EmployeesProvider>
    )
}

export default EditModalHomePage