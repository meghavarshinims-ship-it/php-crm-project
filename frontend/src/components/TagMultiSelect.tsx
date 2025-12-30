import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createTag } from "@/api/contact"
import { MultiSelectField } from "@/features/contacts/form/Multiselect"
import { Contact } from "@/types/contact"
import { useTranslation } from "react-i18next";


export function TagMultiSelectField({
    form,
    tags,
    fetchTags,
    mode,
}: {
    form: any
    tags: { label: string; value: string }[]
    fetchTags: () => Promise<void>
    mode: "contact" | "opportunity"
}) {
    const [openDropdown, setOpenDropdown] = useState<keyof Contact | null>(null)
    const [openDialog, setOpenDialog] = useState(false)
    const [newTag, setNewTag] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)
    const { t } = useTranslation();

    const [localTags, setLocalTags] = useState(tags)
    useEffect(() => {
        setLocalTags(tags)
    }, [tags])

    useEffect(() => {
        const handleClickOutside = (e: any) => {
            // Close dropdown if clicking outside multi select
            if (!e.target.closest(".tag-multi-select-dropdown")) {
                setOpenDropdown(null);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);


    const handleAddTag = async () => {
        if (!newTag.trim()) {
            setError(t("contact.tags_required"))
            return
        }

        try {
            setLoading(true)
            setError("")
            const response = await createTag(newTag)
            const updated = [...localTags, { value: response.id, label: response.name }]
            setLocalTags(updated as any)
            toast.success("Tag created successfully!", { duration: 3000 })
            await fetchTags() // refresh full list if needed
            setOpenDialog(false)
            setNewTag("")
        } catch (error) {
            console.error(error)
            toast.error("Failed to create tag", { duration: 3000 })
        }finally {
         setLoading(false)
     }
    }

    return (
        <div className="space-y-2 z-10">
            <div
                className={`tag-multi-select-dropdown ${mode === "contact" ? "translate-y-[-3.5px]" : ""
                    } ${openDropdown ? "z-[9999] relative" : "z-auto"}`}
            >
                <MultiSelectField
                    name="tags"
                    label={t("opportunity.add_opportunity.tags")}
                    placeholder={t("opportunity.add_opportunity.select_tags")}
                    options={localTags.map((t: any) => ({ label: t.label, value: t.value }))}
                    form={form}
                    openDropdown={openDropdown}
                    setOpenDropdown={setOpenDropdown}
                    setOpenDialog={setOpenDialog}
                />
            </div>


            {/* Dialog for new tag creation */}
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{t("contact.add_new_tag")}</DialogTitle>
                        <DialogDescription>{t("contact.create_and_save")}</DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <Label htmlFor="newTag"
                            className="translate-y-2">{t("opportunity.add_opportunity.select_tags")}<span className='text-red-500'>*</span></Label>
                        <Input
                            id="newTag"
                            placeholder={t("contact.enter_tag_name")}
                            value={newTag}
                            onChange={(e) => {
                                setNewTag(e.target.value)
                                setError("")
                            }}
                            className={
                                error
                                    ? "border-red-500 focus-visible:ring-red-500"
                                    : "focus-within:ring-2 focus-within:ring-ring/90"
                            }
                        />
                        {error && <p className="text-red-500 text-sm translate-y-[-15px]">{error}</p>}
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">{t("contact.cancel")} </Button>
                        </DialogClose>
                        <Button
                            onClick={handleAddTag}
                            className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                            disabled={loading}
                        >
                          { loading ? t("contact.details.task_tab.adding") : t("contact.add_tag")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* <Button
                type='button'
                variant='outline'
                size='sm'
                className='mt-1'
                onClick={() => setOpenDialog(true)}
            >
                + Add Tags
            </Button> */}
        </div>
    )
}
