import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import { useParams } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import BulkActionsPage from "./components/BulkActionsPage"

const Index = () => {
  const { identifier } = useParams({ strict: false })
  const { t } = useTranslation()

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/contacts/`}>
        <p>{t("bulk_actions.header.title")}</p>
        <p className="text-xs text-gray-600">
          {t("bulk_actions.header.subtitle")}
        </p>
      </PageHeader>
      <Main className='pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white h-screen'>
        <BulkActionsPage />
      </Main>
    </>
  )
}

export default Index