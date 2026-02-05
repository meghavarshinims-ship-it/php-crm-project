import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import AddContact from './addNewContact'
import { usePermissionStore } from '@/stores/permissionStore'
import { useTranslation } from "react-i18next"

function Index(): React.ReactElement {
  const { identifier } = useParams({ strict: false })
  const industryType = usePermissionStore((state) => state.industryType)
  const { t } = useTranslation()

  return (
    <EmployeesProvider>
      <PageHeader className='border-b' showBackButton backTo={`/${identifier}/contacts/`}>
        <p className="text-lg font-semibold"> {industryType === 'homeBuilder' ? t("contact.add_contact_form.add_new_buyer_title")  : t("contact.add_contact_form.add_new_contact_title")}</p>
      </PageHeader>

      <Main className="pt-6 px-4 py-4 bg-white">
        <div className='pl-2 pr-4 pb-2 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold">{industryType === 'homeBuilder' ? t("contact.add_contact_form.add_new_buyer_title")  : t("contact.add_contact_form.add_new_contact_title")} </h1>
        </div>
        <AddContact />
      </Main>
    </EmployeesProvider>
  )
}

export default Index
