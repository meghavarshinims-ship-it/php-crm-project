import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { createSource } from "@/api/Opportunity"
import { Loader2 } from "lucide-react"
import { useTranslation } from "react-i18next";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"
export function formatSourceResponse(res: any): any {

    return {
        id: res.id,
        source: res.name,
        totalleads: res.totalLeads ?? 0,
        totalValues: res.totalValues
            ? `$${res.totalValues.toLocaleString()}`
            : "$0",
        open: res.open ?? 0,
        won: res.won ?? 0,
        lost: res.lost ?? 0,
        abandoned: res.abandoned ?? 0,
        win: res.winRate ? `${res.winRate}%` : "0%",
    }
}

export function AddSourceDialog({ setLeadData }: any) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false)
    const [newSource, setNewSource] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("");

    const handleAddSource = async () => {
        // if (!newSource.trim()) {
        //     toast.error("Enter the Source", {duration:300})
        //     return;
        // }
        if (!newSource.trim()) {
            setError(t('common.source_required'));
            return;
        }

        try {
            setLoading(true)
            const response = await createSource({ name: newSource, status: "active" })
            const data = formatSourceResponse(response)
            setLeadData((prev: any) => [...prev, data])
            setNewSource("")
            setOpen(false)
            toast.success("Source created successfully", { duration: 3000 })
        } catch (err: any) {
            const errorData = err?.response?.data
            if (errorData?.message) {
                toast.error(errorData.message, { duration: 3000 })
            } else {
                toast.error('Something went wrong', { duration: 3000 })
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            {/* 👉 Button to open the dialog */}
            {/* <Button
                variant="outline"
                onClick={() => setOpen(true)}
                className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] hover:text-white"
            >
                 {t("dashboard.addNew")}
            </Button> */}
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button className="hover:bg-(--crm-btnHover-color) bg-(--crm-btn-color) hover:shadow sm:w-auto sm:px-4" onClick={() => setOpen(true)} variant={'default'}>
                        <img src="/images/Employee/AddIcon.svg" alt="AddIcon" /> <span className="hidden sm:block">{t('common.add')}</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{t("dashboard.addNew")}</p>
                </TooltipContent>
            </Tooltip>

            {/* 👉 Dialog */}
            <Dialog open={open} onOpenChange={(isOpen) => {
                setOpen(isOpen);
                if (!isOpen) {
                    setNewSource("");
                    setError(""); // clear the input when dialog closes
                }
            }}>
                <DialogContent className="!w-full !max-w-full p-4 md:!max-w-[425px] md:p-6 md:my-auto bg-white">


                    <DialogHeader>
                        <DialogTitle>{t("dashboard.addNewSource")}</DialogTitle>
                        {/*<DialogDescription>Search or create a new source</DialogDescription>*/}
                    </DialogHeader>

                    <div className="flex flex-col space-y-0">
                        <Label htmlFor="newSource" className="mb-2">{t("dashboard.table.source")}<span className='text-destructive'>*</span></Label>
                        <Input
                            id="newSource"
                            placeholder={t("dashboard.enterSource")}
                            value={newSource}
                            autoComplete="off"
                            onChange={(e) => {
                                setNewSource(e.target.value);
                                setError("");
                            }}
                            className={error ? "border-red-500 focus-visible:ring-red-500" : ""}
                        />
                        {error && (
                            <p className="text-red-500 text-xs mt-1">{error}</p>
                        )}
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">{t("dashboard.cancelButton")}</Button>
                        </DialogClose>
                        <Button
                            onClick={handleAddSource}
                            className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t("dashboard.addingButton")}
                                </>
                            ) : (
                                <>{t("dashboard.addButton")}</>
                            )}

                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
