import { useState, useEffect } from "react"
import { AlertCircle, FolderPlus, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import AddTemplatesDialog from "./AddTemplatesDialog"
import { Separator } from "@radix-ui/react-separator"
import { useTranslation } from "react-i18next"

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useCreateEmailFolder } from "../../hooks/useEmailTemplates"

interface TableToolbarProps {
    search: string
    onSearch: (value: string) => void
    onAdd?: () => void
}

export default function TableToolbar({ search, onSearch }: TableToolbarProps) {
      const { t } = useTranslation();

    const [open, setOpen] = useState(false)
    const [folderName, setFolderName] = useState("")
    const [errors, setErrors] = useState<Record<string, string | undefined>>({})
    const { mutate: createFolder } = useCreateEmailFolder()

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
        if (!folderNameRegex.test(value))
            return `${label} cannot contain special characters`;

        return undefined;
    };

    // ✅ Field-specific live validation
    const handleFieldChange = (field: string, value: string) => {
        if (field === "folderName") {
            setFolderName(value);

            const err = validateFolderName("Folder name", value, 3, 50);

            setErrors((prev) => ({
                ...prev,
                folderName: err || undefined,
            }));

            return;
        }
    };


    // ✅ Reset form
    const resetForm = () => {
        setFolderName("")
        setErrors({})
    }

    // ✅ Reset on close
    useEffect(() => {
        if (!open) resetForm()
    }, [open])

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        const err = validateFolderName("Folder name", folderName, 3, 50);

        if (err) {
            setErrors({ folderName: err });
            return;
        }

        createFolder(
            { name: folderName.trim() },
            {
            onSuccess: () => {
                resetForm();
                setOpen(false);
            },
            }
        );
    };


    return (
        <>
            <div className="pl-0 lg:pl-3 pt-1 mb-2">
                <div className="pr-0 md:pr-4 pt-2 grid md:grid-cols-1 lg:grid-cols-2 w-[100%] gap-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                        <Input
                        type="text"
                        placeholder={t("common.search")}
                        value={search}
                        onChange={(e) => onSearch(e.target.value)}
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-full md:w-[19rem]"
                        />
                    </div>

                    <div className="relative ml-auto">
                        <div className='flex flex-wrap gap-2 justify-end'>
                            <Dialog open={open} onOpenChange={setOpen}>
                                <form>
                                    <DialogTrigger asChild>
                                        <Button className="" variant="outline">
                                            <FolderPlus className='h-4 w-4' />
                                            {t("email_template.header_add_folder")}
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-[425px] bg-white">
                                        <DialogHeader>
                                            <DialogTitle>{t("email_template.header_add_new_folder")}</DialogTitle>
                                        </DialogHeader>
                                        <Separator className="bg-gray-300 h-[1px]" />
                                        <div className="grid gap-2">
                                            <div className="grid gap-2">
                                            <Label htmlFor="foldername">{t("email_template.label_folder")}<span className="text-red-500">*</span></Label>
                                            <Input
                                                id="foldername"
                                                name="foldername"
                                                value={folderName}
                                                onChange={(e) =>
                                                    handleFieldChange("folderName", e.target.value)
                                                }
                                                className={errors.folderName ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                                                placeholder={t("email_template.placeholder_folder")}
                                                />
                                                {errors.folderName && (
                                                    <p className='text-destructive flex items-start gap-1 text-xs'>
                                                        <AlertCircle className='h-4 w-4' />
                                                        {errors.folderName}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <DialogClose asChild>
                                                <Button variant="outline">{t("email_template.button_cancel")}</Button>
                                            </DialogClose>
                                            <Button type="submit" onClick={handleSave}>{t("email_template.button_save")}</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </form>
                            </Dialog>
                        
                            <AddTemplatesDialog />
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}