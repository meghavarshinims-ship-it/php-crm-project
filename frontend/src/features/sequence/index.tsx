import { useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Main } from "@/components/layout/main";
import SequenceTableList from "./sequenceTableList";
import SwitchTabs from "./components/sequenceTable/SwitchTabs";

export default function SequenceList() {
  const [selectedSequence, setSelectedSequence] = useState<any>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // Button shows "Close Sequence" if a sequence is open or creating a new one
  const isCloseButton = !!selectedSequence || isCreatingNew;

  const handleButtonClick = () => {
    if (selectedSequence || isCreatingNew) {
      // Close sequence view or new creation
      setSelectedSequence(null);
      setIsCreatingNew(false);
    } else {
      // Open new sequence creation
      setIsCreatingNew(true);
    }
  };

  return (
    <>
      <PageHeader>Sequence</PageHeader>

      <Main className="px-4 py-3 border-t border-[#e3e3e3] bg-white">
        {/* 🔘 Create/Close Sequence Button */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Workflow List</h2>

          <button
            onClick={handleButtonClick}
            className={`px-4 py-2 rounded-md text-white font-medium transition-all ${
              isCloseButton
                ? "bg-gray-500 hover:bg-gray-600"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {isCloseButton ? "Close Sequence" : "Create Sequence"}
          </button>
        </div>

        {/* 📋 Table Section */}
        <div className="flex-1 pl-2 pr-0 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12">
          {/* Show table list if not creating new and no sequence selected */}
          {!selectedSequence && !isCreatingNew && (
            <SequenceTableList setSelectedSequence={setSelectedSequence} />
          )}

          {/* Show SwitchTabs if a sequence is selected or creating a new one */}
          {(selectedSequence || isCreatingNew) && (
            <SwitchTabs
              sequence={selectedSequence} // null if creating new
              setView={(view: "list" | "switchTabs") => {
                if (view === "list") {
                  setSelectedSequence(null);
                  setIsCreatingNew(false); // back to table
                }
              }}
            />
          )}
        </div>
      </Main>
    </>
  );
}
