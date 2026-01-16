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
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog"
import { useEmailTemplateById, useDeleteEmailTemplate } from "../../hooks/useEmailTemplates"
import EditTemplateDialog from "./EditTemplateDialog"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next";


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
  folderId: number
  onDelete?: (id: number) => void
  onEdit?: (item: DocumentItem) => void
}

//export function ActionMenu({ item }: ActionMenuProps) {
export function ActionMenu({ item, folderId, onDelete }: ActionMenuProps) {
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false)
  const [openPreview, setOpenPreview] = useState(false)
  const [openEditDialog, setOpenEditDialog] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [mode, setMode] = useState<"preview" | "edit" | null>(null)
  const { mutate: deleteTemplate, isPending } = useDeleteEmailTemplate()
  const { data: templateData, isLoading } = useEmailTemplateById(selectedId ?? undefined, !!selectedId)
  const textRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()

  // ✅ Only open Preview automatically when mode === "preview"
  useEffect(() => {
    if (templateData && selectedId && mode === "preview") {
      setOpenPreview(true)
    }
  }, [templateData, selectedId, mode])

  const handlePreview = (e: React.MouseEvent) => {
    e.stopPropagation()
    setMode("preview")
    setSelectedId(item.id)
  }

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setMode("edit")
    setSelectedId(item.id)
    // setOpenEditDialog(true)
  }

  useEffect(() => {
    if (mode === "edit" && templateData && selectedId) {
      setOpenEditDialog(true)
    }
  }, [templateData, mode, selectedId])

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setOpenDeleteDialog(true)
  }

  // const confirmDelete = () => {
  //   if (item?.id) {
  //     deleteTemplate(item.id)
  //     setOpenDeleteDialog(false)
  //   }
  // }
  const confirmDelete = () => {
    if (!item?.id) return
    deleteTemplate(item.id, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["email-templates", folderId] })
        setOpenDeleteDialog(false)
        onDelete?.(item.id) // optional callback for parent
      },
      onError: (error) => {
        console.error("Failed to delete template", error)
      },
    })
  }
  const { t } = useTranslation();


  return (
    <>
      {/* ===== Action Menu Popover ===== */}
      <Popover>
        <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
          <Button size="icon" variant="ghost">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[140px] p-0 right-0 absolute">
          <div className="flex flex-col">
            {/* ===== Preview ===== */}
            <button
              className="flex items-center gap-3 text-left hover:bg-[#F3F4F8] py-2 px-4"
              onClick={handlePreview}
            >
              <Eye className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground font-medium">{t("email_template.preview")}</span>
            </button>

            {/* ===== Edit ===== */}
            <button
              className="flex items-center gap-3 text-left hover:bg-[#F3F4F8] py-2 px-4"
              onClick={handleEdit}
            >
              <PencilLine className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground font-medium">{t("common.edit")}</span>
            </button>

            {/* ===== Delete ===== */}
            <button
              className="flex items-center gap-3 text-left hover:bg-[#F3F4F8] py-2 px-4"
              onClick={handleDeleteClick}
            >
              <Trash2 className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">{t("common.delete")}</span>
            </button>
          </div>
        </PopoverContent>
      </Popover>

      {/* ===== Preview Dialog ===== */}
      <Dialog
        open={openPreview}
        onOpenChange={(isOpen) => {
          setOpenPreview(isOpen)
          if (!isOpen) {
            setSelectedId(null)
            setMode(null)
          }
        }}
      >
        <DialogContent className="w-[95vw] rounded-2xl p-0 md:max-w-[80%] lg:max-w-[900px] xl:max-w-[1024px] overflow-hidden">
          <div className="grid min-h-[50vh] max-h-[95vh] md:min-h-[400px] md:max-h-[560px] lg:min-h-[400px] lg:max-h-[560px] xl:min-h-[50vh] xl:max-h-[90vh] 2xl:min-h-[40vh] 2xl:max-h-[70vh]  grid-rows-[auto,1fr,auto]">
            <div className="px-2 md:px-6 pt-6 pb-2">
              <DialogHeader className="text-left">
                <DialogTitle className="mb-2">
                  {t("email_template.preview")}:{" "}
                  <span className="font-semibold text-gray-800">
                    {templateData?.name || "Untitled Template"}
                  </span>
                </DialogTitle>
              </DialogHeader>
            </div>

            <div className="pb-0 overflow-y-auto px-2 md:px-6">
              <div className="border border-gray-300 rounded-md p-3 bg-white">
                {isLoading ? (
                  <p> {t("email_template.loading_content")}</p>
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
                  <p>{t("email_template.no_template_found")}</p>
                )}
              </div>
            </div>
            <DialogFooter className="flex justify-end gap-2 pt-2 px-2 md:px-6 pb-4">
              <Button
                variant="outline"
                onClick={() => {
                  setOpenPreview(false)
                  setSelectedId(null)
                  setMode(null)
                }}
              >
                {t("common.close")}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== Delete Confirmation Dialog ===== */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle> {t("email_template.delete_template")}</DialogTitle>
            <DialogDescription>
            {t("email_template.desc_template")} <strong>{item.name}</strong>?
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" onClick={() => setOpenDeleteDialog(false)}>
               {t("common.cancel")}
              </Button>
            </DialogClose>
            <Button
              onClick={confirmDelete}
              disabled={isPending}
              variant="destructive"
            >
              {isPending ?  t("common.delete") : t("email_template.yes_delete") }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Edit Template Dialog ===== */}
      <EditTemplateDialog
        open={openEditDialog}
        onClose={() => {
          setOpenEditDialog(false)
          setSelectedId(null)
          setMode(null)

          // ✅ Refresh table after edit
          onDelete?.(item.id)  // use the same callback as delete
        }}
        templateId={selectedId}
      />

    </>
  )
}
