import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import ModelHomesForm from './ModelHomesForm'


function AddModalHomePage(): React.ReactElement {
    const { id ,identifier } = useParams({ strict: false })

    const title = id ? 'Edit Model Homes' : 'Add New Model Homes';
   
    
    return (
        <EmployeesProvider>
            <PageHeader showBackButton hideSidebar backTo={`/${identifier}/model-homes/`}>
                <p className="text-lg font-semibold">{title}</p>
            </PageHeader>

            <Main className="pt-6 px-4 py-4">
                <ModelHomesForm />
            </Main>
        </EmployeesProvider>
    )
}

export default AddModalHomePage
