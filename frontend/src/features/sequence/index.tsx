import { useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Main } from "@/components/layout/main";
import SequenceTable from "./components/sequenceTable";
import SequenceTableList from "./sequenceTableList";

export default function SequenceList() {
  const [showSequenceTable, setShowSequenceTable] = useState(false);

  return (
    <>
      <PageHeader>Automation</PageHeader>

      <Main className="px-4 py-3 border-t border-[#e3e3e3] bg-fff">
        {/* 🔘 Create Sequence Button */}
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-semibold">Workflow List</h2>

          <button
            onClick={() => setShowSequenceTable(!showSequenceTable)}
            className={`px-4 py-2 rounded-md text-white font-medium transition-all ${
              showSequenceTable
                ? "bg-gray-500 hover:bg-gray-600"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {showSequenceTable ? "Close Sequence" : "Create Sequence"}
          </button>
        </div>

        {/* 📋 Table Section */}
        <div className="flex-1 pl-2 pr-0 lg:pl-0 lg:flex-row lg:space-y-0 lg:space-x-12">
          {/* 👇 Show only one at a time */}
          {!showSequenceTable && (
            <SequenceTableList setShowSequenceTable={setShowSequenceTable} />
          )}
          {showSequenceTable && <SequenceTable />}
        </div>
      </Main>
    </>
  );
}
