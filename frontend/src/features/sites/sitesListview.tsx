import { useState, useEffect, useMemo } from "react";
import SiteToolbar from "./SiteToolbar";
import { getSitesColumns, SiteRow } from "@/components/common-table/columns/getSitesColumns";
import { CommonTable } from "@/components/common-table/CommonTable";
// import { DataTableNewPagination } from "@/components/common-table/pagination/DataTableNewPagination";

const MOCK_SITES: SiteRow[] = [
    { id: 1, url: "https://www.example-site1.com", avatar: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT7AR5iFpr7tkS-WPgmKJ-sh9T110WhV5k4Kg&s" },
    { id: 2, url: "https://www.example-site2.com", avatar: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT7AR5iFpr7tkS-WPgmKJ-sh9T110WhV5k4Kg&s" },
    { id: 3, url: "https://www.example-site3.com", avatar: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT7AR5iFpr7tkS-WPgmKJ-sh9T110WhV5k4Kg&s" },
    // more sites ...
];

export default function SitesListView() {
    const [sites, setSites] = useState<SiteRow[]>([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const perPage = 3;

    // Fetch sites (replace with API call)
    useEffect(() => {
        // Here you would fetch and filter by search
        const filtered = MOCK_SITES.filter((s) => s.url.toLowerCase().includes(search.toLowerCase()));
        setSites(filtered);
        setPage(1);
    }, [search]);

    const columns = useMemo(() => getSitesColumns({ onEdit: (id) => alert(`Edit site id: ${id}`) }), []);

    const paginatedSites = sites.slice((page - 1) * perPage, page * perPage);

    return (
        <div className="pt-4">
            <SiteToolbar searchValue={search} setSearchValue={setSearch} onAddClick={() => alert("Add clicked")} />
            <CommonTable columns={columns} data={paginatedSites} />

            {/* <DataTableNewPagination
                 pageCount={Math.ceil(sites.length / perPage)}
                 page={page}
                 setPage={setPage}
             /> */}
        </div>
    );
}
