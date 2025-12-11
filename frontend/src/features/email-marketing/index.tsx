import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import EmailMarketingTable from "./components/EmailMarketingTable"
import { useTranslation } from "react-i18next"


const EmailMarketing = () => {
      const { t } = useTranslation();
    
    return (
        <>
            <PageHeader>{t("email_template.header_email")}</PageHeader>
            <Main className='pt-3 pl-2 pr-2 lg:pl-0 lg:pr-1 h-screen bg-white'>
                <EmailMarketingTable />
            </Main>
        </>
    )
}

export default EmailMarketing