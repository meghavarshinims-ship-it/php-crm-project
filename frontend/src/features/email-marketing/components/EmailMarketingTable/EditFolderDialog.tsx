"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useUpdateEmailFolder } from "../../hooks/useEmailTemplates"
import { useTranslation } from "react-i18next"
import { AlertCircle } from "lucide-react"

// ✅ Folder name validation function
const folderNameRegex = /^[A-Za-z0-9\s'-]+$/;

const validateFolderName = (
  label: string,
  value: string,
  min = 3,
  max = 50
): string | undefined => {
  if (!value.trim()) return `${label} is required`;
  const lengthWithoutSpaces = value.replace(/\s/g, "").length;
  if (lengthWithoutSpaces < min) return `${label} must be at least ${min} characters`;
  if (lengthWithoutSpaces > max) return `${label} cannot exceed ${max} characters`;
  if (!folderNameRegex.test(value)) return `${label} cannot contain special characters`;
  return undefined;
};

interface EditFolderDialogProps {
  open: boolean
  onClose: () => void
  folder?: any
}

export default function EditFolderDialog({ open, onClose, folder }: EditFolderDialogProps) {
  const [name, setName] = useState("")
  const [error, setError] = useState<string | undefined>("")
  const { mutate: updateFolder } = useUpdateEmailFolder()
            const { t } = useTranslation();

  // ✅ Reset folder name every time the dialog opens
  useEffect(() => {
    if (open && folder) {
      setName(folder.name)
      setError(undefined)
    }
  }, [open, folder])

  const handleFieldChange = (value: string) => {
    setName(value)

    // live validation
    const err = validateFolderName("Folder name", value, 3, 50)
    setError(err)
  }

  const handleSave = () => {
    const err = validateFolderName("Folder name", name, 3, 50)
    if (err) {
      setError(err)
      return
    }

    if (folder) {
      updateFolder({ id: folder.id, payload: { name: name.trim() } })
    }

    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-white">
        <DialogHeader>
          <DialogTitle> {t("email_template.rename_folder")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2 py-2">
          <Label htmlFor="folderName">
             {t("email_template.folder_name")}<span className="text-red-500">*</span>
          </Label>
          <Input
            id="folderName"
            value={name}
            onChange={(e) => handleFieldChange(e.target.value)}
            className={error ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
            placeholder= {t("email_template.placeholder_folder_name")}
            autoComplete="off"
          />
          {error &&
            <p className='text-destructive flex items-start gap-1 text-xs'>
              <AlertCircle className='h-4 w-4' />
              {error}
            </p> 
          }
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}> {t("email_template.cancel")}</Button>
          <Button onClick={handleSave}> {t("email_template.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}