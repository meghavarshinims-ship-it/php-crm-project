import { ColumnDef } from '@tanstack/react-table'
import { Contact } from '../types/tableTypes'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Edit, Trash, MoreVertical } from 'lucide-react'
import lockIcon from '@/assets/privateLockIcon.svg'
import { ArrowUp, ArrowDown, ArrowDownUpIcon } from 'lucide-react'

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
}

export const getSortIcon = (
  sort: false | 'asc' | 'desc' | undefined
): React.ReactNode => {
  if (sort === 'asc') return <ArrowUp className="ml-2 w-4 h-4" />
  if (sort === 'desc') return <ArrowDown className="ml-2 w-4 h-4" />
  return <ArrowDownUpIcon className="ml-2 w-4 h-4" />
}

export const getContactColumns = ({
  selectedRows,
  toggleRow,
  allSelected,
  toggleSelectAll,
  setOpenShowAllTags,
  setTagsData,
  setOpenDelete,
  navigate,
  identifier
}: ContactColumnOptions): ColumnDef<Contact>[] => [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <div className="flex items-center mt-1 ml-2 w-[250px]">
          <Checkbox
            checked={allSelected}
            onCheckedChange={toggleSelectAll}
            className="scale-125 border-[1.5px] border-[#E2E4E9]"
          />
          <div
            className="pl-4 text-[#64676E] font-bold cursor-pointer flex items-center gap-1"
            onClick={column.getToggleSortingHandler()}
          >
            Name
            {getSortIcon(column.getIsSorted())}
          </div>
        </div>
      ),
      cell: ({ row }) => {
        const contact = row.original
        return (
          <div className="flex items-center gap-3 ml-2 w-[250px]">
            <Checkbox
              checked={!!selectedRows[contact.id]}
              onCheckedChange={() => toggleRow(contact)}
              className="scale-125 border-[1.5px] border-[#E2E4E9]"
            />
            <div className="relative">
              <Avatar>
                <AvatarImage src={contact.agent.avatar} />
                <AvatarFallback className="font-bold">{contact.name[0]}</AvatarFallback>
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
              <div className="font-bold">{contact.name}</div>
              <div className="text-muted-foreground text-sm break-all">
                {contact.email}
              </div>
            </div>
          </div>
        )
      }
    },
    {
      accessorKey: 'phone',
      header: () => (
        <div
          className="font-bold text-[#64676E] cursor-pointer"
        >
          <div className="flex items-center gap-1">
            Phone No
          </div>
        </div>
      ),
      cell: ({ row }) => (
        <div className="font-semibold text-[#64676E]">{row.original.phone}</div>
      ),
    },
    {
      accessorKey: 'tags',
      header: () => (<div className="font-bold text-[#64676E]">Tags</div>),
      cell: ({ row }) => {
        const tags = row.original.tags
        const colorClasses = [
          'bg-blue-100 text-[#30587B]',
          'bg-green-100 text-[#378C5F]',
          'bg-red-100 text-[#8C1F0F]',
        ]

        return (
          <div className="space-x-1 flex items-center">
            {tags.slice(0, 3).map((tag, i) => (
              <span
                key={i}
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
          </div>
        )
      },
    },
    {
      accessorKey: 'Priority',
      header: () => (<div className="font-bold text-[#64676E] cursor-pointer flex items-center gap-1">Priority</div>),
      cell: ({ row }) => (
        <div className="font-semibold text-[#64676E]">{row.original.priority}</div>
      ),
    },
    {
      accessorKey: 'assigned agent',
      header: () => (
        <div
          className="font-bold text-[#64676E] cursor-pointer"
        >
          <div className="flex items-center gap-1">
            Assigned Agent
          </div>
        </div>
      ),
      cell: ({ row }) => {
        const agent = row.original.agent
        return (
          <div className="flex items-center gap-2">
            <Avatar className="w-6 h-6">
              {/* <AvatarImage src={agent.avatar} /> */}
              <AvatarImage src="" />
              <AvatarFallback>{agent.name[0]}</AvatarFallback>
            </Avatar>
            <span className="text-sm">{agent.name}</span>
          </div>
        )
      },
    },
    {
      accessorKey: 'date',
      header: ({ column }) => (
        <div
          className="font-bold text-[#64676E] cursor-pointer"
          onClick={column.getToggleSortingHandler()}
        >
          <div className="flex items-center gap-1">
            Date
            {getSortIcon(column.getIsSorted())}
          </div>
        </div>
      ),
      cell: ({ row }) => (
        <div className="font-semibold text-[#64676E]">{row.original.date}</div>
      ),
    },
    {
      accessorKey: 'actions',
      header: () => (<div className="font-bold text-[#64676E]">Actions</div>),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const contact = row.original
        return (
          <div className="relative flex items-center">
            <Popover>
              <PopoverTrigger asChild>
                <Button size="icon" variant="ghost">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 right-0 absolute">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4" onClick={() => {
                    toggleRow(contact);
                    navigate(`/${identifier}/contacts/clientDetail?id=${contact.id}`);
                    }}>
                    <Edit className="w-4 h-4" />
                    <span className="text-sm font-bold">Details</span>
                  </div>
                  <div className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4" onClick={() => setOpenDelete(true)}>
                    <Trash className="w-4 h-4" />
                    <span className="text-sm font-bold">Delete</span>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        )
      }
    }
  ]