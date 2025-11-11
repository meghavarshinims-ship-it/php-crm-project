"use client"

import { ColumnDef } from "@tanstack/react-table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, Eye, Pencil, Trash2 } from "lucide-react"

export interface DefaultTemplateItem {
  id: number
  template_name: string
  content: string
  created_at: string
}

export const getDefaultTemplateColumns = (
  onView: (template: DefaultTemplateItem) => void,
  onEdit: (template: DefaultTemplateItem) => void,
  onDelete: (id: number) => void
): ColumnDef<DefaultTemplateItem>[] => [
    {
      header: "Template Name",
      accessorKey: "template_name",
    },
    {
      header: "Created Date",
      accessorKey: "created_at",
      cell: (info) =>
        new Date(info.getValue() as string).toLocaleDateString(undefined, {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const template = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-[120px] p-2 rounded-lg">
              <DropdownMenuItem
                className="cursor-pointer data-[highlighted]:bg-[#F3F4F8]"
                onClick={() => onView(template)}
              >
                <Eye className="mr-1 h-4 w-4 text-gray-700" /> View
              </DropdownMenuItem>

              <DropdownMenuItem
                className="cursor-pointer data-[highlighted]:bg-[#F3F4F8]"
                onClick={() => onEdit(template)}
              >
                <Pencil className="mr-1 h-4 w-4 text-gray-700" /> Edit
              </DropdownMenuItem>

              <DropdownMenuItem
                className="cursor-pointer text-red-600 data-[highlighted]:bg-[#FCEAEA]"
                onClick={() => onDelete(template.id)}
              >
                <Trash2 className="mr-1 h-4 w-4 text-red-600" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]
