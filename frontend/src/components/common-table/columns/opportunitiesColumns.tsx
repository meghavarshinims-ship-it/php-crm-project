import { ColumnDef } from '@tanstack/react-table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Opportunity, Pipeline } from '@/types/opportunities'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import DeletePipline from '@/features/opportunities/components/OpportunitiesTable/DeletePipline'
import EditIcon from '@/assets/Employee/EditIcon.svg'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { usePermissionStore } from '@/stores/permissionStore'
// import { AddPipelineDialog } from '@/features/opportunities/components/OpportunitiesTable/AddPipelineDialog'

const fallBackColorClasses = [
    'bg-[#7474CF] text-white',
    'bg-[#06A8F3] text-white',
    'bg-[#63D97D] text-white',
    'bg-[#E57461] text-white',
    'bg-[#D0B469] text-white',
    'bg-[#4B80AF] text-white',
    'bg-[#AF7E4B] text-white',
]

export const getOpportunitiesColumns = ({
    selectedRows,
    toggleRow,
    allSelected,
    toggleSelectAll,
    setOpenShowAllTags,
    setTagsData,
    // setOpenDelete,
    // navigate,
    // identifier
}: any): ColumnDef<Opportunity>[] => [
        {
            accessorKey: 'Opportunity Name',
            header: () => (
                <div className="flex items-center mt-1 ml-2 w-[250px]">
                    <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleSelectAll}
                        className="mb-1 scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                    />
                    <div
                        className="pl-4 text-black font-bold flex items-center gap-1 mb-1"
                    >
                        Opportunity Name
                    </div>
                </div>
            ),
            cell: ({ row }) => {
                const opportunity = row.original
                return (
                    <div className="flex items-center gap-3 ml-2 min-w-[250px] w-max pr-2">
                        <Checkbox
                            checked={!!selectedRows[opportunity.id]}
                            // onCheckedChange={(e) => toggleRow(e, opportunity)}
                            onClick={(e) => { e.stopPropagation(); toggleRow(e, opportunity) }}
                            className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                        />
                        <Avatar>
                            <AvatarImage src={opportunity.profile_picture} />
                            {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]}`}>{opportunity.opportunity_name.split('')[0]}</AvatarFallback> */}
                            <AvatarFallback className={`font-bold ${fallBackColorClasses[opportunity.id % fallBackColorClasses.length]}`}>
                                {opportunity.opportunity_name.split('')[0]}
                            </AvatarFallback>
                        </Avatar>
                        <div className="w-full text-wrap">
                            <div className="font-bold">{opportunity.opportunity_name}</div>
                            <div className="text-muted-foreground text-sm break-all">
                                {opportunity.email}
                            </div>
                        </div>
                    </div>
                )
            }
        },
        {
            accessorKey: 'Contact',
            header: () => (
                <div
                    className="font-bold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        Contact
                    </div>
                </div>
            ),
            cell: ({ row }) => {
                const opportunity = row.original
                const contact = opportunity?.contact;
                const colorIndex = contact?.id % fallBackColorClasses.length;

                return (
                    <div className='flex items-center gap-2 min-w-[188px] w-auto'>
                        <Avatar className='w-6 h-6'>
                            <AvatarImage src={opportunity?.contact?.profile} />
                            {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]} text-xs`}>{opportunity.contact.first_name.split('')[0]}</AvatarFallback> */}
                            <AvatarFallback className={`font-bold ${fallBackColorClasses[colorIndex]} text-xs`}>
                                {contact?.first_name?.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="font-semibold text-[#64676E]">{opportunity?.contact?.first_name}</div>
                    </div>
                )
            },
        },
        {
            accessorKey: 'Stage',
            header: () => (
                <div
                    className="font-bold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        Stage
                    </div>
                </div>
            ),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] min-w-[188px] w-auto">{row.original?.opportunityStage?.name}</div>
            ),
        },
        {
            accessorKey: 'IndustryType',
            header: () => (
                <div
                    className="font-bold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        Industry Type
                    </div>
                </div>
            ),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] min-w-[188px] w-auto">{row.original.industryType?.name || '-'}</div>
            ),
        },
        {
            accessorKey: 'Status',
            header: () => (
                <div
                    className="font-bold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        Status
                    </div>
                </div>
            ),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] min-w-[188px] w-auto">{row.original.opportunityStatus?.status}</div>
            ),
        },
        {
            accessorKey: 'Opportunity Value',
            header: () => (
                <div
                    className="font-bold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        Opportunity Value
                    </div>
                </div>
            ),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] min-w-[188px] w-auto">${row.original.opportunity_value}</div>
            ),
        },
        {
            accessorKey: 'Opportunity Owner',
            header: () => (
                <div
                    className="font-bold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1 min-w-[188px] w-auto">
                        Opportunity Owner
                    </div>
                </div>
            ),
            cell: ({ row }) => {
                const opportunity = row.original.owner
                if (!opportunity) return null
                const colorIndex = opportunity.id % fallBackColorClasses.length;
                return (
                    <div className='flex items-center gap-2'>
                        <Avatar className='w-6 h-6'>
                            <AvatarImage src={opportunity.profile_picture} />
                            {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]} text-xs`}>{opportunity.first_name.split('')[0]}</AvatarFallback> */}
                            <AvatarFallback
                                className={`font-bold ${fallBackColorClasses[colorIndex]} text-xs`}
                            >
                                {opportunity.first_name.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="font-semibold text-[#64676E]">{opportunity?.first_name || '' + " " + opportunity?.last_name || ''}</div>
                    </div>
                )
            },
        },
        {
            accessorKey: 'tags',
            header: () => (<div className="font-bold text-black">Tags</div>),
            cell: ({ row }) => {
                const tags = row.original.tags
                const colorClasses = [
                    'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
                    'bg-[#FAFAFF] text-[#5925DC]',
                    'bg-[#FFFAF5] text-[#C4320A]',
                ]

                return (
                    <div className="space-x-1 flex items-center">
                        {tags && tags.length > 0 ? (
                        <>
                        {tags.slice(0, 3).map((tag, i) => (
                            <span
                                key={tag.id}
                                className={`inline-flex items-center text-md rounded-md ${colorClasses[i % 3]} px-[15px]`}
                            >
                                <span className="pr-1 text-lg scale-[1.2]">•</span>
                                <span className="font-semibold text-xs">{tag.name}</span>
                            </span>
                        )
                        )}
                        {tags.length > 3 && (
                            <span
                                className="font-semibold text-xs p-[4.5px] px-[12px] border-2 border-[#E2E4E9] text-md rounded-md cursor-pointer hover:bg-[#F3F4F8]"
                                onClick={() => {
                                    setOpenShowAllTags(true)
                                    setTagsData(tags)
                                }}
                            >
                                +{tags.length - 3}
                            </span>
                        )}
                        </>
                            ) : (
                                // 👇 This shows only when tags are empty
                                <span className="text-xs text-gray-500">--</span>
                            )}
                    </div>
                )
            },
        },
        {
            accessorKey: 'Created On',
            header: () => (<div className="font-bold text-black">Created On</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E]">{row.original.created_at_formatted_date}</div>
            ),
        },
        {
            accessorKey: 'Updated On',
            header: () => (<div className="font-bold text-black">Updated On</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E]">{row.original.updated_at_formatted_date}</div>
            ),
        },

    ]

export const getPipelineColumns = ({
    selectedRows,
    toggleRow,
    allSelected,
    toggleSelectAll,
    refreshData
}: any): ColumnDef<Pipeline>[] => [
        {
            accessorKey: 'Name',
            header: () => (
                <div className="flex items-center mt-1 ml-2 w-[250px]">
                    <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleSelectAll}
                        className="mb-1 scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                    />
                    <div
                        className="pl-4 text-black font-bold cursor-pointer flex items-center gap-1 mb-1"
                    >
                        Pipeline Name
                    </div>
                </div>
            ),
            cell: ({ row }) => {
                const pipeline = row.original
                const colorIndex = pipeline.id % fallBackColorClasses.length;

                return (
                    <div className="flex items-center gap-3 ml-2 w-[250px]">
                        <Checkbox
                            checked={!!selectedRows[pipeline.id]}
                            // onCheckedChange={(e) => toggleRow(e,pipeline)}
                            onClick={(e) => { e.stopPropagation(); toggleRow(e, pipeline) }}
                            className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                        />
                        <Avatar>
                            <AvatarImage src={pipeline.profile_picture} />
                            {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]}`}>{pipeline.name.split('')[0]}</AvatarFallback> */}
                            <AvatarFallback className={`font-bold ${fallBackColorClasses[colorIndex]}`}>
                                {pipeline.name.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="w-full">
                            <div className="font-bold capitalize ">{pipeline.name}</div>
                            {/* <div className="text-muted-foreground text-sm break-all">
                                {opportunity.email}
                            </div> */}
                        </div>
                    </div>
                )
            }
        },
        {
            accessorKey: 'Action',
            header: () => (
                <div
                    className="font-bold text-black cursor-pointer"
                >
                    <div className="flex items-center gap-1">
                        Action
                    </div>
                </div>
            ),
            cell: ({ row }) => {
                const pipeline = row.original
                const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
                const [selectedPipelineToDelete, setSelectedPipelineToDelete] = useState<Pipeline | null>(null);
                const openDeleteDialog = () => {
                    setSelectedPipelineToDelete(pipeline);
                    setIsDeleteDialogOpen(true);
                };
                const navigate = useNavigate();
                const { identifier } = useParams({ strict: false })
                const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
                const permission = usePermissionStore((state) => state.permissions);
                return (
                    <div className='flex items-center gap-4'>
                        {/* <AddPipelineDialog
                            isEdit={true}
                            editData={pipeline}
                            trigger={
                                <img src={EditIcon} alt="" className='cursor-pointer w-6 h-6 text-black hover:text-blue-600 transition-colors' />
                            }
                            refreshData={refreshData}
                        /> */}

                        {permission.includes('opportunities.edit') && 
                        <img src={EditIcon} alt="" className='cursor-pointer w-6 h-6 text-black hover:text-blue-600 transition-colors' onClick={() => { 
                            setSelectedPipeline(pipeline)
                            navigate({to: `/${identifier}/opportunities/edit/pipeline`});
                        }} />
                    }    
                        {permission.includes('opportunities.delete') && 
                        <Trash2
                            className='cursor-pointer w-5 h-5 text-black hover:text-red-600 transition-colors'
                            onClick={openDeleteDialog}
                        />
                        }
                        <DeletePipline
                            isOpen={isDeleteDialogOpen}
                            onOpenChange={setIsDeleteDialogOpen}
                            pipeline={selectedPipelineToDelete}
                            onDeleteSuccess={() => {
                                setIsDeleteDialogOpen(false);
                                refreshData();
                            }}
                        />
                       
                    </div>
                )
            },
        }
    ]