import { ColumnDef } from '@tanstack/react-table'
import { Contact } from '../types/tableTypes'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { MoreVertical, PencilLine, Trash2 } from 'lucide-react'
import lockIcon from '@/assets/privateLockIcon.svg'
import { ArrowUp, ArrowDown, ArrowDownUpIcon } from 'lucide-react'
// import EditIcon from '@/assets/Employee/EditIcon.svg'
import { useContactStore } from '@/stores/contactStore'
import { usePermissionStore } from '@/stores/permissionStore'
import { useTranslation } from "react-i18next";
import { formatPhoneNumber } from '@/utils/numberFormat'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
interface ContactColumnOptions {
  selectedRows: Record<number, boolean>
  toggleRow: (row: Contact) => void
  allSelected: boolean
  toggleSelectAll: () => void
  setOpenShowAllTags: (open: boolean) => void
  setTagsData: (data: { id: number, name: string }[]) => void
  setOpenDelete: (open: boolean) => void
  navigate: (path: string) => void,
  identifier: string | undefined
  setSorting: (fn: (prev: any) => any) => void
  sorting: any
  handleSort: (field: string, currentOrder: 'asc' | 'desc', setSorting: any) => void
}

export const getSortIcon = (
  sort: false | 'asc' | 'desc' | undefined
): React.ReactNode => {
  if (sort === 'asc') return <ArrowUp className="ml-2 w-4 h-4" />
  if (sort === 'desc') return <ArrowDown className="ml-2 w-4 h-4" />
  return <ArrowDownUpIcon className="ml-2 w-4 h-4" />
}

export const avatarPalette = [
  { bg: "#FEE2E2", text: "#B91C1C" },
  { bg: "#DCFCE7", text: "#166534" },
  { bg: "#DBEAFE", text: "#1E3A8A" },
  { bg: "#FEF9C3", text: "#92400E" },
  { bg: "#EDE9FE", text: "#5B21B6" },
  { bg: "#FCE7F3", text: "#9D174D" },
  { bg: "#FFEDD5", text: "#C2410C" },
  { bg: "#F3F4F6", text: "#111827" },
  { bg: "#CCFBF1", text: "#0F766E" },
  { bg: "#E0E7FF", text: "#3730A3" },
];

export const getContactColumns = ({
  selectedRows,
  toggleRow,
  allSelected,
  toggleSelectAll,
  setOpenShowAllTags,
  setTagsData,
  setOpenDelete,
  navigate,
  identifier,
  handleSort,
  sorting,
  setSorting
}: ContactColumnOptions): ColumnDef<Contact>[] => [
    {
      accessorKey: 'name',
      header: () => {
        const { t } = useTranslation();
        return (
          <div className="flex items-center mt-1 ml-2 w-[250px] gap-3">
            <Checkbox
              checked={allSelected}
              onClick={(e) => e.stopPropagation()}
              onCheckedChange={toggleSelectAll}
              className='mb-1 scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]'
            />
            <div
              className="pl-4 text-black font-bold cursor-pointer flex items-center gap-1 mb-1"
              onClick={() => handleSort('first_name', sorting.sortOrder, setSorting)}
            >
              {t("contact.name")}
              {getSortIcon(
                sorting.sortBy === 'first_name' ? sorting.sortOrder : undefined
              )}
            </div>
          </div>
        )
      },
      cell: ({ row }) => {
        const contact = row.original

        const paletteIndex = contact.id % avatarPalette.length;
        const color = avatarPalette[paletteIndex];

        return (
          <div className="flex items-center gap-3 ml-2 min-w-[250px] w-max pr-2">
            <Checkbox
              checked={!!selectedRows[contact.id]}
              onClick={(e) => e.stopPropagation()}
              onCheckedChange={() => toggleRow(contact)}
              className='scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]'
            />
            <div className="relative">
              <Avatar>
                <AvatarImage src={contact.profile} className="object-cover" />
                <AvatarFallback style={{ color: color.text, backgroundColor: color.bg }} className="font-normal">{contact.name[0]}</AvatarFallback>
              </Avatar>
              {contact.privateProfile && (
                <img
                  src={lockIcon}
                  alt=""
                  className="absolute z-10 right-0 bottom-0 w-3 h-3"
                />
              )}
            </div>
            <div className="w-full text-wrap">
              <div className="font-semibold">{contact.name}</div>
              <div className="text-muted-foreground text-xs break-all">
                {contact.email}
              </div>
            </div>
          </div>
        )
      }
    },
    {
      accessorKey: 'phone',
      header: () => {
        const { t } = useTranslation();
        return (
          <div
            className="font-bold text-black"
          >
            <div className="flex items-center gap-1">
              {t("contact.phone_no")}
            </div>
          </div>
        )
      }
      ,
      cell: ({ row }) => {
        const { t } = useTranslation();
        const phone = row.original.phone;

        if (!phone || phone === "N/A") {
          return (
            <div className="font-medium text-xs text-[#9CA3AF]">
              {t("common.na")}
            </div>
          );
        }

        const phoneNumber = phone.replace(/\s+/g, "");

        return (
          <div className="font-medium text-xs text-[#64676E]">
            {formatPhoneNumber(phoneNumber)}
          </div>
        );
      },
    },
    {
      accessorKey: 'tags',
      header: () => {
        const { t } = useTranslation();
        return (<div className="font-bold text-black">{t("contact.tags")}</div>)
      },
      cell: ({ row }) => {
        const tags = row.original.tags
        const colorClasses = [
          'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
          'bg-[#FAFAFF] text-[#5925DC]',
          'bg-[#FFFAF5] text-[#C4320A]',
        ]

        return (
          <div className="space-x-1 flex items-center">
            {tags.slice(0, 3).map((tag, i) => (
              <span
                key={i}
                className={`inline-flex items-center text-md rounded-md ${colorClasses[i % 3]} px-[15px]`}
              >
                <span className="pr-1 text-lg scale-[1.2]">•</span>
                <span className="font-medium text-xs">{tag.name}</span>
              </span>
            )
            )}
            {tags.length > 3 && (
              <span
                className="font-semibold text-xs p-[4.5px] px-[12px] border-2 border-[#E2E4E9] text-md rounded-md cursor-pointer hover:bg-[#F3F4F8]"
                onClick={(e) => {
                  e.stopPropagation()
                  setOpenShowAllTags(true)
                  setTagsData(tags)
                }}
              >
                +{tags.length - 3}
              </span>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'assigned agent',
      header: () => {
        const { t } = useTranslation();
        return (
          <div
            className="font-bold text-black"
          >
            <div className="flex items-center gap-1">
              {t("contact.created_by")}
            </div>
          </div>
        )
      },
      cell: ({ row }) => {
        const agent = row.original.agent;

        return (
          <div className="flex items-center gap-2">
            <Avatar className="w-5 h-5">
              {agent.avatar ? (
                <AvatarImage src={agent.avatar} />
              ) : (
                <AvatarFallback>{agent.name[0]}</AvatarFallback>
              )}
            </Avatar>

            {/* Wrap ONLY the name + tooltip in its own hover group */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-sm cursor-pointer">
                    {agent.name.length > 10
                      ? `${agent.name.substring(0, 10)}...`
                      : agent.name}
                  </span>
                </TooltipTrigger>

                <TooltipContent side="top" align="center">
                  {agent.name}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        );
      },
    },
    {
      accessorKey: 'lastContacted',
      header: () => {
        const { t } = useTranslation();
        return (
          <div
            className="font-bold text-black cursor-pointer"
            onClick={() => handleSort('last_contacted_at', sorting.sortOrder, setSorting)}
          >
            <div className="flex items-center gap-1">
              {t("contact.last_contacted")}
              {getSortIcon(
                sorting.sortBy === 'last_contacted_at' ? sorting.sortOrder : undefined
              )}
            </div>
          </div>
        )
      },
      cell: ({ row }) => (
        <div className="font-medium text-xs text-[#64676E]">{row.original.lastContacted}</div>
      ),
    },
    {
      accessorKey: 'date',
      header: () => {
        const { t } = useTranslation();
        return (
          <div
            className="font-bold text-black cursor-pointer flex items-center gap-1"
            onClick={() => handleSort('created_at', sorting.sortOrder, setSorting)}
          >
            {t("contact.date")}
            {getSortIcon(
              sorting.sortBy === 'created_at' ? sorting.sortOrder : undefined
            )}
          </div>
        )
      },
      cell: ({ row }: any) => (
        <div className="font-medium text-xs text-[#64676E]">{row.original.date}</div>
      ),
    },
    {
      accessorKey: 'utm_source',
      header: () => {
        const { t } = useTranslation();
        return (<div className="font-bold text-black">{t("contact.utm_source")}</div>)
      },
      cell: ({ row }) => {
        const { t } = useTranslation();
        return (<div className="font-medium text-xs text-[#64676E]">{row.original.utm_source || t("common.na")}</div>)
      },
    },
    {
      accessorKey: 'utm_medium',
      header: () => {
        const { t } = useTranslation();
        return (<div className="font-bold text-black">{t("contact.utm_medium")}</div>)
      },
      cell: ({ row }) => {
        const { t } = useTranslation();
        return (<div className="font-medium text-xs text-[#64676E]">{row.original.utm_medium || t("common.na")}</div>)
      },
    },
    {
      accessorKey: 'utm_campaign',
      header: () => {
        const { t } = useTranslation();
        return (<div className="font-bold text-black">{t("contact.utm_campaign")}</div>)
      },
      cell: ({ row }) => {
        const { t } = useTranslation();
        return (<div className="font-medium text-xs text-[#64676E]">{row.original.utm_campaign || t("common.na")}</div>)
      },
    },
    {
      accessorKey: 'utm_term',
      header: () => {
        const { t } = useTranslation();
        return (<div className="font-bold text-black">{t("contact.utm_term")}</div>)
      },
      cell: ({ row }) => {
        const { t } = useTranslation();
        return (<div className="font-medium text-xs text-[#64676E]">{row.original.utm_term || t("common.na")}</div>)
      },
    },
    {
      accessorKey: 'utm_content',
      header: () => {
        const { t } = useTranslation();
        return (<div className="font-bold text-black">{t("contact.utm_content")}</div>)
      },
      cell: ({ row }) => {
        const { t } = useTranslation();
        return (<div className="font-medium text-xs text-[#64676E]">{row.original.utm_content || t("common.na")}</div>)
      },
    },
    // {
    //   accessorKey: 'page_url',
    //   header: () => {
    //     const { t } = useTranslation();
    //     return (<div className="font-bold text-black">{t("contact.page_url")}</div>)
    //   },
    //   cell: ({ row }) => {
    //     const { t } = useTranslation();
    //     return (
    //       <div className="font-medium text-xs text-[#64676E] max-w-[200px] truncate">
    //         {row.original.page_url ? (
    //           <TooltipProvider>
    //             <Tooltip>
    //               <TooltipTrigger asChild>
    //                 <a href={row.original.page_url} target="_blank" rel="noopener noreferrer" className="hover:underline text-blue-600">
    //                   {row.original.page_url}
    //                 </a>
    //               </TooltipTrigger>
    //               <TooltipContent side="top" align="center">
    //                 {row.original.page_url}
    //               </TooltipContent>
    //             </Tooltip>
    //           </TooltipProvider>
    //         ) : t("common.na")}
    //       </div>
    //     )
    //   },
    // },
    {
      accessorKey: 'actions',
      header: () => {
        const { t } = useTranslation();
        return (<div className="font-bold text-black">{t("contact.action")}</div>)
      },
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const contact = row.original;
        const permission = usePermissionStore((state) => state.permissions);

        // Check permissions
        const canEdit = permission.includes('contacts.edit');
        const canDelete = permission.includes('contacts.delete');
        const hasAnyAction = canEdit || canDelete;
        const { t } = useTranslation();
        return (
          <div className="relative flex items-center">
            {hasAnyAction && (
              <Popover>
                <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Button size="icon" variant="ghost">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[150px] h-auto p-0 right-0 absolute">
                  <div className="flex flex-col">
                    {canEdit && (
                      <div
                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                        onClick={() => {
                          toggleRow(contact);
                          navigate(`/${identifier}/contacts/edit/${contact.id}`);
                        }}
                      >
                        {/* <img src={EditIcon} alt="" className="w-5 h-5" /> */}
                        <PencilLine className="w-5 h-5 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground font-medium text-start">{t("contact.edit")}</span>
                      </div>
                    )}

                    {canDelete && (
                      <div
                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpenDelete(true);
                          toggleRow(contact);
                          useContactStore.getState().setDeleteSingleRow(contact.id);
                        }}
                      >
                        <Trash2 className="w-5 h-5 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground font-medium text-start">{t("contact.delete")}</span>
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
        );
      },
    }

  ]