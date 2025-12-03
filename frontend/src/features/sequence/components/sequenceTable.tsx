import SwitchTabs from './sequenceTable/SwitchTabs'
import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import { useTranslation } from "react-i18next"



export default function sequenceTable() {
            const { t } = useTranslation(); 
    
    return (
        <>
            <PageHeader> {t("sequence.sequence_header")}</PageHeader>
                    
            <Main className="px-4 py-3 border-t border-[#e3e3e3] bg-white">
                <div className='space-y-6 rounded-md bg-white'>
                    <SwitchTabs />
                </div>
            </Main>
        </>
    );
}