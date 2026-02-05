import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import EmailMarketingTable from "./components/EmailMarketingTable"
import { useTranslation } from "react-i18next"


const EmailMarketing = () => {
      const { t } = useTranslation();
    
    return (
        <>
            <PageHeader className="border-b">{t("email_template.header_email")}</PageHeader>
            <Main className='pt-1 pl-2 pr-2 lg:pl-0 lg:pr-1 bg-white'>
                <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t("email_template.header_email")} </h1>
                </div>
                <EmailMarketingTable />
            </Main>
        </>
    )
}

export default EmailMarketing