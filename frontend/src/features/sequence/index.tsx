import { PageHeader } from "@/components/ui/page-header";
import { Main } from "@/components/layout/main";
import SequenceTableList from "./sequenceTableList";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button";

// ✅ Import the route definition for navigation
// import { Route as SwitchTabsRoute } from "@/routes/$identifier/_authenticated/sequence/switchTabs";

export default function SequenceList() {
  const navigate = useNavigate();
        const { t } = useTranslation(); 

  const { identifier } = useParams({ from: "/$identifier/_authenticated/sequence/" }); // 👈 use actual identifier

  const handleCreateSequence = () => {
    navigate({
      to: `/${identifier}/sequence/switchTabs`, // ✅ explicitly go to sequence list page
      replace: true, // optional: prevents going back to this page
    });
  };

  return (
    <>
      <PageHeader>{t("sequence.sequence_header")}</PageHeader>

      <Main className="px-4 py-3 border-t border-[#e3e3e3] bg-white min-h-[calc(100vh-64px)]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">{t("sequence.sequence_list")}</h2>

          <Button
            onClick={handleCreateSequence}
            className="px-4 py-2 rounded-md text-white font-medium bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] hover:text-white transition-all"
          >
            {t("sequence.sequence_create")}
          
          </Button>
        </div>

        <div className="flex-1 pl-2 pr-0 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12">
          <SequenceTableList
          // setSelectedSequence={() =>
          //   navigate({
          //     to: SwitchTabsRoute.to,
          //     params: { identifier },
          //   })
          // }
          />
        </div>
      </Main>
    </>
  );
}
