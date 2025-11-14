"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useUpdateEmailFolder } from "../../hooks/useEmailTemplates"

interface EditFolderDialogProps {
  open: boolean
  onClose: () => void
  folder?: any
}

export default function EditFolderDialog({ open, onClose, folder }: EditFolderDialogProps) {
  const [name, setName] = useState("")
  const [error, setError] = useState("")
  const { mutate: updateFolder } = useUpdateEmailFolder()

  useEffect(() => {
    if (folder) setName(folder.name)
  }, [folder])

  const handleSave = () => {
    if (!name.trim()) {
      setError("Folder name is required")
      return
    }
    updateFolder({ id: folder.id, payload: { name } })
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Rename Folder</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <Label htmlFor="folderName">Folder Name<span className="text-red-500 -ml-2">*</span></Label>
          <Input
            id="folderName"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (e.target.value.trim()) setError("")
            }}
            className={error ? "border-red-500" : ""}
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
