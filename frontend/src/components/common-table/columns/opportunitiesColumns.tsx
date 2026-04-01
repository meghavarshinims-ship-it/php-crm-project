import { ColumnDef } from '@tanstack/react-table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Opportunity, Pipeline } from '@/types/opportunities'
import { MoreVertical, PencilLine, Share2, Trash2 } from 'lucide-react'
import { Badge } from "@/components/ui/badge"
import React, { useEffect, useState } from 'react'
import { deleteOpportunity } from '@/api/Opportunity'
import { useQueryClient } from '@tanstack/react-query'
import DeletePipline from '@/features/opportunities/components/OpportunitiesTable/DeletePipline'
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn, formatDate, formatDateTime, formatDateOnly, calculateDaysSince } from "@/lib/utils"



// import EditIcon from '@/assets/Employee/EditIcon.svg'
// import SharePipline from '@/assets/Employee/SharePipline.svg'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { usePermissionStore } from '@/stores/permissionStore'

export const fallBackColorClasses = [
    'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
    'bg-[#FAFAFF] text-[#5925DC]',
    'bg-[#FFFAF5] text-[#C4320A]',
    'bg-[#F6FEF9] text-[#027A48]',
    'bg-[#FFF6FB] text-[#C11574]',
    'bg-[#FFF8E7] text-[#B54708]',
    'bg-[#F4F8FF] text-[#1D4ED8]'
]

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

import MultiSelect from '@/components/multi-select-db'
import { searchopportunityEmployees, sharePipeline } from '@/api/Opportunity'
import { toast } from 'sonner'
import { useTranslation } from "react-i18next"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

function DialogDemo({ open, setOpen, pipeline }: any) {
    const [multipleMembers, setMultipleMembers] = useState<any[]>([])
    const [selectedUsers, setSelectedUsers] = useState<string[]>([])
    const [search, setSearch] = useState('')
    const [isInitialLoaded, setIsInitialLoaded] = useState(false)
    const { t } = useTranslation();

    // ✅ Fetch employees from your API (supports search)
    const fetchUsers = async (query = '', shouldSetSelected = false) => {
        try {
            const response = await searchopportunityEmployees({ q: query, pipeline_id: pipeline.id, is_active: 1 })
            setMultipleMembers(response || [])
            if (shouldSetSelected && Array.isArray(response)) {
                const sharedUsers = response
                    .filter((u: any) => Array.isArray(u.pipeline_share) && u.pipeline_share.length > 0)
                    .map((u: any) => String(u.id))
                setSelectedUsers(sharedUsers)
            }
        } catch (error) {
            console.error('Failed to fetch users:', error)
        }
    }

    useEffect(() => {
        if (open) {
            fetchUsers('', true).then(() => {
                setIsInitialLoaded(true)
                setOpen(true)
            })
        }
    }, [open])

    useEffect(() => {
        if (!open) return;
        const delay = setTimeout(() => {
            fetchUsers(search, false)
        }, 400)
        return () => clearTimeout(delay)
    }, [search, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        console.log('Selected Pipeline IDs:', pipeline.id)

        try {
            if (selectedUsers.length === 0) {
                toast.error(
                    t("opportunity.select_users_required", { defaultValue: "Please select at least one user." }),
                    { duration: 3000 }
                )
                return
            }
            const payload = {
                id: pipeline.id,
                user_ids: selectedUsers.map(Number),
            }

            const response = await sharePipeline(JSON.stringify(payload));
            toast.success(response.message, { duration: 3000 })
            setOpen(false)
        } catch (err) {
            console.error('Error submitting share request:', err)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent
                className="sm:max-w-[425px] bg-white"
                onInteractOutside={(e) => {
                    const hasOpenDropdown = document.querySelector('[role="combobox"][aria-expanded="true"]');
                    if (hasOpenDropdown) {
                        e.preventDefault();
                    }
                }}
            >
                <DialogHeader>
                    <DialogTitle>{t("opportunity.share_pipeline")}</DialogTitle>
                </DialogHeader>

                {!isInitialLoaded ? (
                    <div className="py-10 text-center text-muted-foreground">
                        Loading users...
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="grid gap-4">
                        <div className="grid gap-3">
                            <MultiSelect
                                label=""
                                options={multipleMembers.map((opt: any) => ({
                                    id: String(opt.id),
                                    name: `${opt.first_name ?? ''} ${opt.last_name ?? ''}`.trim(),
                                }))}
                                value={selectedUsers}
                                onChange={(values: string[]) => setSelectedUsers(values)}
                                searchValue={search}
                                setSearch={setSearch}
                                //autoClose={true}
                                placeholder={t("opportunity.search_users")}
                            />
                        </div>

                        <DialogFooter>
                            <DialogClose asChild>
                                <Button variant="outline" type="button">
                                    {t("common.cancel")}
                                </Button>
                            </DialogClose>

                            <Button type="submit">{t("opportunity.save_changes")}</Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    )
}

export const getOpportunitiesColumns = ({
    selectedRows,
    toggleRow,
    allSelected,
    toggleSelectAll,
    setOpenShowAllTags,
    setTagsData,
}: any): ColumnDef<Opportunity>[] => {
    const { t } = useTranslation();

    return [
        {
            accessorKey: 'Opportunity Name',
            header: () => (
                <div className="flex items-center mt-1 ml-2 w-[250px]">
                    <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleSelectAll}
                        className="mb-1 scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                    />
                    <div className="pl-4 text-black font-semibold flex items-center gap-1 mb-1">
                        {t("opportunity.add_opportunity.opportunity_name")}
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
                            <AvatarFallback className={`font-normal ${fallBackColorClasses[opportunity.id % fallBackColorClasses.length]}`}>
                                {opportunity.opportunity_name.split('')[0]}
                            </AvatarFallback>
                        </Avatar>
                        <div className="w-full text-wrap">
                            <div className="font-bold">{opportunity.opportunity_name}</div>
                            <div className="text-muted-foreground text-xs break-all">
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
                    className="font-semibold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        {t("opportunity.add_opportunity.label_contact")} {t("opportunity.add_opportunity.label_name")}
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
                    className="font-semibold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        {t("opportunity.add_opportunity.label_stage")}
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
                    className="font-semibold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        {t("opportunity.add_opportunity.label_industry_type")}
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
                <div className="font-semibold text-black min-w-[188px] w-auto">
                    <div className="flex items-center gap-1">
                        {t("opportunity.add_opportunity.label_status")}
                    </div>
                </div>
            ),
            cell: ({ row }) => {
                const status = row.original.opportunityStatus?.status || "Open";

                return (
                    <Badge
                        className={cn(
                            "rounded-md text-[10px] px-2 py-1 min-w-fit",
                            status === "Open" && "bg-blue-100 text-blue-700",
                            status === "Lost" && "bg-red-100 text-red-700",
                            status === "Abandon" && "bg-yellow-100 text-yellow-700",
                            status === "Won" && "bg-green-100 text-green-700"
                        )}
                    >
                        {status}
                    </Badge>
                );
            },
        },
        {
            accessorKey: 'Opportunity Value',
            header: () => (
                <div
                    className="font-semibold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1">
                        {t("opportunity.add_opportunity.opportunity_value")}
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
                    className="font-semibold text-black min-w-[188px] w-auto"
                >
                    <div className="flex items-center gap-1 min-w-[188px] w-auto">
                        {t("opportunity.add_opportunity.opportunity_owner")}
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
            header: () => (<div className="font-semibold text-black">  {t("opportunity.add_opportunity.tags")} </div>),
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
            header: () => (<div className="font-semibold text-black"> {t("opportunity.add_opportunity.created_on")}</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E]">{formatDateTime(row.original.created_at_formatted_date)}</div>
            ),
        },
        {
            accessorKey: 'Updated On',
            header: () => (<div className="font-semibold text-black"> {t("opportunity.add_opportunity.updated_on")}</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E]">{formatDateTime(row.original.updated_at_formatted_date)}</div>
            ),
        },
        {
            accessorKey: 'Last Status Change Date',
            header: () => (<div className="font-semibold text-black min-w-[188px] w-auto"> {t("opportunity.last_status_changed_at_formatted_date")}</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] text-xs min-w-[188px] w-auto">{formatDateOnly(row.original.last_status_changed_at_formatted_date ?? null)}</div>
            ),
        },
        {
            accessorKey: 'Last Stage Change Date',
            header: () => (<div className="font-semibold text-black min-w-[188px] w-auto"> {t("opportunity.last_stage_changed_at_formatted_date")}</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] text-xs min-w-[188px] w-auto">{formatDateOnly(row.original.last_stage_changed_at_formatted_date ?? null)}</div>
            ),
        },
        {
            accessorKey: 'Days Since Last Stage Change Date',
            header: () => (<div className="font-semibold text-black min-w-[188px] w-auto"> {t("opportunity.days_since_last_stage_change_date")}</div>),
            cell: ({ row }) => {
                const days = calculateDaysSince(row.original.last_stage_changed_at_formatted_date);
                return <div className="font-semibold text-[#64676E] text-xs min-w-[188px] w-auto">{days !== null ? days : 0}</div>;
            },
        },
        {
            accessorKey: 'Days Since Last Status Change Date',
            header: () => (<div className="font-semibold text-black min-w-[188px] w-auto"> {t("opportunity.days_since_last_status_change_date")}</div>),
            cell: ({ row }) => {
                const days = calculateDaysSince(row.original.last_status_changed_at_formatted_date);
                return <div className="font-semibold text-[#64676E] text-xs min-w-[188px] w-auto">{days !== null ? days : 0}</div>;
            },
        },
        {
            accessorKey: 'Days Since Last Update',
            header: () => (<div className="font-semibold text-black min-w-[188px] w-auto"> {t("opportunity.days_since_last_update")}</div>),
            cell: ({ row }) => {
                const days = calculateDaysSince(row.original.updated_at_formatted_date);
                return <div className="font-semibold text-[#64676E] text-xs min-w-[188px] w-auto">{days !== null ? days : 0}</div>;
            },
        },
        {
            accessorKey: 'Actions',
            header: () => (
                <div className="font-semibold text-black min-w-[60px]">
                    {t("common.action", { defaultValue: "Actions" })}
                </div>
            ),
            cell: ({ row }) => {
                const opportunity = row.original;
                const navigate = useNavigate();
                const { identifier } = useParams({ strict: false });
                const setEditOpportunityActiveTab = useOpportunitiesStore((state) => state.setEditOpportunityActiveTab);
                const queryClient = useQueryClient();
                const [isDeleteOpen, setIsDeleteOpen] = useState(false);
                const [isDeleting, setIsDeleting] = useState(false);
                const { t: tLocal } = useTranslation();

                const handleEdit = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    setEditOpportunityActiveTab('');
                    debugger
                    navigate({
                        to: `/${identifier}/opportunities/edit/opportunity?id=${opportunity.id}&contact_id=${opportunity.contact_id ?? ''}`
                    });
                };

                const handleDelete = async () => {
                    setIsDeleting(true);
                    try {
                        await deleteOpportunity(opportunity.id);
                        toast.success(tLocal("opportunity.opportunity_deleted", { defaultValue: "Opportunity deleted successfully" }), { duration: 3000 });
                        setIsDeleteOpen(false);
                        queryClient.invalidateQueries({ queryKey: ['opportunities'] });
                    } catch (_err) {
                        toast.error(tLocal("opportunity.opportunity_delete_failed", { defaultValue: "Failed to delete opportunity" }), { duration: 3000 });
                    } finally {
                        setIsDeleting(false);
                    }
                };

                return (
                    <div className="relative flex items-center" onClick={(e) => e.stopPropagation()}>
                        <Popover>
                            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button size="icon" variant="ghost">
                                    <MoreVertical className="w-4 h-4" />
                                </Button>
                            </PopoverTrigger>

                            <PopoverContent className="w-[150px] h-auto p-0 right-0 absolute">
                                <div className="flex flex-col">
                                    {/* Edit */}
                                    <div
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                        onClick={handleEdit}
                                    >
                                        <PencilLine className="w-5 h-5 text-muted-foreground" />
                                        <span className="text-sm text-muted-foreground font-medium text-start">
                                            {tLocal("common.edit")}
                                        </span>
                                    </div>

                                    {/* Delete */}
                                    <div
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setIsDeleteOpen(true);
                                        }}
                                    >
                                        <Trash2 className="w-5 h-5 text-muted-foreground" />
                                        <span className="text-sm text-muted-foreground font-medium text-start">
                                            {tLocal("common.delete")}
                                        </span>
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover>

                        {/* Delete confirmation dialog — outside Popover so it renders in the correct portal */}
                        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                            <AlertDialogContent className="bg-white">
                                <AlertDialogHeader>
                                    <AlertDialogTitle>
                                        {tLocal("opportunity.delete_opportunity", { defaultValue: "Delete Opportunity" })}
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                        {tLocal("opportunity.delete_opportunity_confirm", {
                                            defaultValue: `Are you sure you want to delete "${opportunity.opportunity_name}"? This action cannot be undone.`,
                                            name: opportunity.opportunity_name,
                                        })}
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel disabled={isDeleting}>
                                        {tLocal("common.cancel")}
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                        className="bg-red-600 hover:bg-red-700 text-white"
                                        disabled={isDeleting}
                                        onClick={handleDelete}
                                    >
                                        {isDeleting
                                            ? tLocal("common.deleting", { defaultValue: "Deleting..." })
                                            : tLocal("common.delete")}
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                );
            }
        },


    ]
} // <-- THIS IS THE MISSING CLOSING BRACE for getOpportunitiesColumns

export const getPipelineColumns = ({
    // selectedRows,
    // toggleRow,
    // allSelected,
    // toggleSelectAll,
    refreshData
}: any): ColumnDef<Pipeline>[] => {

    // You need to move the useTranslation hook inside a component or function
    // Since this is a function that returns columns, we can't use hooks here directly
    // You need to pass the translation function as a parameter

    const { t } = useTranslation(); // This won't work here

    return [
        {
            accessorKey: 'Name',
            header: () => (
                <div className="flex items-center mt-1 ml-2 w-[250px]">
                    {/* <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleSelectAll}
                        className="mb-1 scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                    /> */}
                    <div className="pl-4 text-black font-semibold cursor-pointer flex items-center gap-1 mb-1">
                        {t("opportunity.add_opportunity.label_pipeline_name")}
                    </div>
                </div>
            ),
            // ... rest of your code
            cell: ({ row }) => {
                const pipeline = row.original
                const colorIndex = pipeline.id % fallBackColorClasses.length;

                return (
                    <div className="flex items-center gap-3 ml-2 w-[240px] md:w-[400px] lg:w-[520px]">
                        {/* <Checkbox
                            checked={!!selectedRows[pipeline.id]}
                            // onCheckedChange={(e) => toggleRow(e,pipeline)}
                            onClick={(e) => { e.stopPropagation(); toggleRow(e, pipeline) }}
                            className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                        /> */}
                        <Avatar>
                            <AvatarImage src={pipeline.profile_picture} />
                            {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]}`}>{pipeline.name.split('')[0]}</AvatarFallback> */}
                            <AvatarFallback className={`font-normal ${fallBackColorClasses[colorIndex]}`}>
                                {pipeline.name.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="w-full">
                            <div className="font-semibold capitalize truncate">{pipeline.name}</div>
                            {/* <div className="text-muted-foreground text-xs break-all">
                                {opportunity.email}
                            </div> */}
                        </div>
                    </div>
                )
            }
        },
        {
            accessorKey: 'Stages',
            header: () => (<div className="font-semibold text-black"> {t("opportunity.add_opportunity.label_stages")}</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] pl-4 text-xs">{row.original.stages_count || 0}</div>
            ),
        },
        {
            accessorKey: 'Created On',
            header: () => (<div className="font-semibold text-black"> {t("opportunity.add_opportunity.created_on")}</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] text-xs">{formatDate(row.original.formatted_created_at)}</div>
            ),
        },
        {
            accessorKey: 'Updated On',
            header: () => (<div className="font-semibold text-black"> {t("opportunity.add_opportunity.updated_on")}</div>),
            cell: ({ row }) => (
                <div className="font-semibold text-[#64676E] text-xs">{formatDate(row.original.formatted_updated_at)}</div>
            ),
        },
        {
            accessorKey: 'Action',
            header: () => {
                const permission = usePermissionStore((state) => state.permissions);
                return (
                    <div
                        className="font-semibold text-black cursor-pointer"
                    >
                        {permission.includes('pipeline.edit') || permission.includes('pipeline.delete') && <div className="flex items-center gap-1">
                            {t("common.action")}
                        </div>}
                    </div>
                )
            },
            cell: ({ row }) => {
                const pipeline: any = row.original
                const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
                const [selectedPipelineToDelete, setSelectedPipelineToDelete] = useState<Pipeline | null>(null);
                //const [selectedPipelineToShare, setSelectedPipelineToShare] = useState<Pipeline | null>(null);
                const openDeleteDialog = () => {
                    setSelectedPipelineToDelete(pipeline);
                    setIsDeleteDialogOpen(true);
                };
                const openShareDialog = (setOpen: any) => {
                    // setSelectedPipelineToShare(pipeline);
                    setOpen(true)
                };
                const navigate = useNavigate();
                const { identifier } = useParams({ strict: false })
                const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
                const permission = usePermissionStore((state) => state.permissions);
                const [open, setOpen] = useState(false)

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

                        {permission.includes('pipeline.edit') && (pipeline?.shares?.length == 0) &&
                            // <img src={EditIcon} alt="" className='cursor-pointer w-6 h-6 text-black hover:text-blue-600 transition-colors' onClick={() => { 
                            //     setSelectedPipeline(pipeline.id)
                            //     navigate({to: `/${identifier}/opportunities/edit/pipeline`});
                            // }} />
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <PencilLine className="w-5 h-5 text-muted-foreground cursor-pointer" onClick={() => {
                                        setSelectedPipeline(pipeline.id)
                                        navigate({ to: `/${identifier}/opportunities/edit/pipeline` });
                                    }} />
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("common.edit")}</p>
                                </TooltipContent>
                            </Tooltip>
                        }
                        {permission.includes('pipeline.delete') && (pipeline?.shares?.length == 0) &&
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Trash2
                                        className='cursor-pointer w-5 h-5 text-muted-foreground hover:text-red-600 transition-colors'
                                        onClick={openDeleteDialog}
                                    />
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("common.delete")}</p>
                                </TooltipContent>
                            </Tooltip>
                        }
                        {permission.includes('pipeline.edit') &&
                            // <img src={SharePipline} alt="" className='cursor-pointer w-6 h-6 text-black hover:text-blue-600 transition-colors'  onClick={()=>{openShareDialog(setOpen)}} />
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Share2 className="w-5 h-5 text-muted-foreground cursor-pointer" onClick={() => { openShareDialog(setOpen) }} />
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("calendar.share")}</p>
                                </TooltipContent>
                            </Tooltip>
                        }
                        <DeletePipline
                            isOpen={isDeleteDialogOpen}
                            onOpenChange={setIsDeleteDialogOpen}
                            pipeline={selectedPipelineToDelete}
                            onDeleteSuccess={() => {
                                setIsDeleteDialogOpen(false);
                                // If the deleted pipeline is the one currently selected, reset it
                                const currentSelected = useOpportunitiesStore.getState().selectedPipeline;
                                if (String(currentSelected) === String(pipeline.id)) {
                                    useOpportunitiesStore.getState().setSelectedPipeline("");
                                }
                                refreshData();
                            }}
                        />
                        {open && <DialogDemo open={open} setOpen={setOpen} pipeline={pipeline} />}
                    </div>
                )
            },
        }
    ]
}
