import { Card, CardContent } from '@/components/ui/card'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Opportunity, Pipeline } from '@/types/opportunities'
import TableToolbar from './TableToolbar'
import { getOpportunitiesColumns, getPipelineColumns } from '@/components/common-table/columns/opportunitiesColumns'
import { useState } from 'react'
export const ListView = ({ tabsValue, opportunitiesData, pipelineData }: any) => {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const allSelected = opportunitiesData.length > 0 && opportunitiesData.every((d: any) => selectedRows[d.id])

    const toggleSelectAll = () => {
        const newState = allSelected
            ? {}
            : Object.fromEntries((tabsValue === "opportunities" ? opportunitiesData : pipelineData).map((d: any) => [d.id, true])) as Record<number, boolean>
        setSelectedRows(newState)
    }

    // const toggleRow = (row: Opportunity | Pipeline) => {
    //     setSelectedRows((prev) => {
    //         const newRows = { ...prev }
    //         if (newRows[row.id]) delete newRows[row.id]
    //         else newRows[row.id] = true
    //         return newRows
    //     })
    // }

    const toggleRow = (e: React.MouseEvent, row: Opportunity | Pipeline) => {
        // Prevent the click from bubbling to parent elements
        e.stopPropagation();
        setSelectedRows((prev) => {
            const newRows = { ...prev };
            if (newRows[row.id]) {
                delete newRows[row.id];
            } else {
                newRows[row.id] = true;
            }
            return newRows;
        });

    };

    const opportunitiesColumns = getOpportunitiesColumns({ selectedRows, toggleRow, allSelected, toggleSelectAll })
    const pipelineColumns = getPipelineColumns({ selectedRows, toggleRow, allSelected, toggleSelectAll })
    return (
        tabsValue === "opportunities" ?
            (<Card className="w-full rounded-xl shadow-sm py-[-1px]">
                <CardContent className="p-0">
                    <TableToolbar selectedRowsData={selectedRows} type="opportunity" pipelineData={pipelineData ?? []} opportunitiesData={opportunitiesData} />
                    {opportunitiesData.length === 0 ? <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                        <p className="text-sm mt-2">No opportunities found.</p>
                    </div> : <CommonTable<Opportunity> columns={opportunitiesColumns} data={opportunitiesData} />}
                </CardContent>
                {/* <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} /> */}
                {/* <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} /> */}
            </Card>) :
            (<Card className="w-full rounded-xl shadow-sm py-[-1px]">
                <CardContent className="p-0">
                    <TableToolbar selectedRowsData={selectedRows} type="pipeline" pipelineData={pipelineData ?? []} opportunitiesData={opportunitiesData} />
                    {pipelineData.length === 0 ? <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                        <p className="text-sm mt-2">No pipeline found.</p>
                    </div> : <CommonTable<Pipeline> columns={pipelineColumns} data={pipelineData} />}
                </CardContent>
                {/* <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} /> */}
                {/* <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} /> */}
            </Card>)
    )
}
