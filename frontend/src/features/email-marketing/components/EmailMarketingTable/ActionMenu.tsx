"use client"

import { useState, useEffect, useRef } from "react"
import { MoreVertical, Trash2, PencilLine, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { useEmailTemplateById } from "../../hooks/useEmailTemplates"

export interface DocumentItem {
  id: number
  title: string
  name: string
  updated_at: string
  updated_by: {
    first_name: string
    profile_picture?: string
  }
}

interface ActionMenuProps {
  item: DocumentItem
  onDelete?: (id: number) => void
  onEdit?: (item: DocumentItem) => void
}

export function ActionMenu({ item, onDelete, onEdit }: ActionMenuProps) {
  const [openPreview, setOpenPreview] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)

  // ✅ Fetch data only when selectedId is set
  //const { data: templateData, isLoading } = useEmailTemplateById(selectedId ?? undefined, !!selectedId)
  const { data: templateData, isLoading } = useEmailTemplateById(selectedId ?? undefined, !!selectedId)
  const textRef = useRef<HTMLDivElement>(null)

  

  // ✅ Automatically open dialog when data is ready
  useEffect(() => {
    if (templateData && selectedId) {
      setOpenPreview(true)
    }
  }, [templateData, selectedId])

  const handlePreview = (e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedId(item.id) // 👈 This triggers the API call
  }

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    onEdit?.(item)
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDelete?.(item.id)
  }

  console.log("ID:", templateData)

  return (
    <>
      <Popover>
        <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
          <Button size="icon" variant="ghost">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[150px] p-0 right-0 absolute">
          <div className="flex flex-col">
            {/* ===== Preview ===== */}
            <button
              className="flex items-center gap-3 text-left hover:bg-[#F3F4F8] py-2 px-4"
              onClick={handlePreview}
            >
              <Eye className="w-5 h-5 text-muted-foreground" />
              <span className="text-md text-muted-foreground font-medium">Preview</span>
            </button>

            {/* ===== Edit ===== */}
            <button
              className="flex items-center gap-3 text-left hover:bg-[#F3F4F8] py-2 px-4"
              onClick={handleEdit}
            >
              <PencilLine className="w-5 h-5 text-muted-foreground" />
              <span className="text-md text-muted-foreground font-medium">Edit</span>
            </button>

            {/* ===== Delete ===== */}
            <button
              className="flex items-center gap-3 text-left hover:bg-[#F3F4F8] py-2 px-4 text-red-500"
              onClick={handleDelete}
            >
              <Trash2 className="w-5 h-5" />
              <span className="text-md font-medium">Delete</span>
            </button>
          </div>
        </PopoverContent>
      </Popover>

      {/* ===== Preview Dialog ===== */}
      <Dialog open={openPreview} onOpenChange={setOpenPreview}>
        <DialogContent className="w-[95vw] rounded-2xl p-0 md:max-w-[70%] lg:max-w-[900px] xl:max-w-[1024px] overflow-hidden">
          <div className="grid h-[95vh] md:h-[560px] lg:h-[560px] xl:h-[90vh] 2xl:h-[70vh] grid-rows-[auto,1fr,auto]">
            <div className="px-6 pt-6 pb-2">
              <DialogHeader>
                <DialogTitle className="mb-2">
                  Preview:{" "}
                  <span className="font-semibold text-gray-800">
                    {templateData?.name || "Untitled Template"}
                  </span>
                </DialogTitle>
              </DialogHeader>
            </div>

            <div className="pb-0 overflow-y-auto px-6">
              <div className="border border-gray-300 rounded-md p-3 bg-white">
                {isLoading ? (
                  <p>Loading content...</p>
                ) : templateData ? (
                  <>
                    
                    <div
                      ref={textRef}
                      className="w-full min-h-[16rem] font-mono outline-none text-gray-800"
                      dangerouslySetInnerHTML={{
                        __html: templateData?.html_content || "<p>No content available</p>",
                      }}
                    />
                  </>
                ) : (
                  <p>No template found.</p>
                )}
              </div>
            </div>

            <DialogFooter className="flex justify-end gap-2 pt-2 px-6 pb-4">
              <Button
                variant="outline"
                onClick={() => {
                  setOpenPreview(false)
                  setSelectedId(null) // reset state
                }}
              >
                Close
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
