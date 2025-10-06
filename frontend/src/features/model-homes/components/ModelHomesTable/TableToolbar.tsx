import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { SingleSelectDropdown } from "@/components/common-table/selectDropDown/SingleSelectDropdown";
import {
  getAllCommunityHomeDesigns,
  getAllCommunity,
} from '@/api/Community'

type Props = {
    onExportClick?: () => void;
   setFilters: React.Dispatch<
    React.SetStateAction<{
      status: string;
      search: string;
      community_id: string;
      design_id: string;
    }>
  >;
     filters: {
      status: string;
      search: string;
      community_id: string;
      design_id: string;
    }
};


const TableToolbar = React.memo(({ onExportClick,setFilters,filters }: Props) => {
    const [searchInput, setSearchInput] = useState('');
    const [statusMenuOpen, setStatusMenuOpen] = useState(false);

    const [community, setCommunity] = useState([])
    const [communityHomeDesign, setCommunityHomeDesign] = useState([])

    const menuRef = useRef(null);
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });

    const handleAddHomes = () => {
        navigate({ to: `/${identifier}/model-homes/add/` });
    };

    useEffect(() => {
        if (!statusMenuOpen) return;
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !(menuRef.current as any).contains(e.target)) setStatusMenuOpen(false);
        };
        window.addEventListener("mousedown", handler);
        return () => window.removeEventListener("mousedown", handler);
    }, [statusMenuOpen]);

    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchInput(searchInput.trim());
        }, 500);

        return () => clearTimeout(handler);
    }, [searchInput]);


    useEffect(() => {
        
           getAllCommunity().then((res: any) => {
  const formattedOptions = res.map((item: any) => ({
    value: item.id,
    label: item.name,
  }));

  setCommunity(formattedOptions);
});

           getAllCommunityHomeDesigns().then((res: any) => {
                // Map API response to { value, label } format
                const formattedOptions = res.map((item: any) => ({
                    value: item.id,
                    label: item.name,
                }));

                setCommunityHomeDesign(formattedOptions);
                });

        
          }, [])
        

    return (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between w-full p-4 bg-white rounded-xl">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center w-full lg:w-auto">
                {/* Search Field */}
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search Homes"
                        value={filters.search}
                        onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                        className="pl-10 pr-4 h-10 border border-gray-300 rounded-sm w-full text-sm"
                    />
                </div>

                <div className="flex gap-4">
                    <SingleSelectDropdown
                        label="Community"
                        placeholder="Community"
                        options={community}
                        onChange={(opt) =>
                            setFilters((prev) => ({
                            ...prev,
                            community_id: opt?.value ?? '',
                            }))
                        }
                        clearTrigger={true}
                    />

                    <SingleSelectDropdown
                        label="Home Design"
                        placeholder="Design"
                        options={communityHomeDesign}
                       
                        onChange={(opt) =>
                            setFilters((prev) => ({
                            ...prev,
                            design_id: opt?.value ?? '',
                            }))
                        }
                    />

                    <SingleSelectDropdown
                        label="Status"
                        placeholder="Status"
                        options={[
                            { label: "Active", value: "active" },
                            { label: "Inactive", value: "inactive" },
                        ]}
                       onChange={(opt) =>
                            setFilters((prev) => ({
                            ...prev,
                            status: opt?.value ?? '',
                            }))
                        }
                    />
                </div>
            </div>


            {/* Buttons Section */}
            <div className="flex gap-2 items-center w-full sm:w-auto justify-end">
                <Button
                    className="p-2 bg-[var(--crm-btn-color)] text-white rounded-lg"
                    onClick={handleAddHomes}
                    variant={"default"}
                >
                    <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
                </Button>

                <button
                    onClick={() => {
                        onExportClick && onExportClick();
                    }}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    aria-label="Export employees"
                    title="Export employees"
                >
                    <img src="/images/Employee/exportArrow.svg" alt="ExportIcon" />
                </button>
            </div>
        </div>
    );
});

export default TableToolbar;
