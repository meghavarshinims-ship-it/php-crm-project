import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { createSource } from "@/api/Opportunity"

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
    const [open, setOpen] = useState(false)
    const [newSource, setNewSource] = useState("")

    const handleAddSource = async () => {
        if (!newSource.trim()) return
        try {
            const response = await createSource({ name: newSource, status: "active" })
            const data = formatSourceResponse(response)
            setLeadData((prev: any) => [...prev, data])
            setNewSource("")
            setOpen(false)
            toast.success("Source created successfully", { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error("Failed to create source", { duration: 3000 })
        }
    }

    return (
        <>
            {/* 👉 Button to open the dialog */}
            <Button
                variant="outline"
                onClick={() => setOpen(true)}
                className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] hover:text-white"
            >
                + Add new
            </Button>

            {/* 👉 Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Add New Source</DialogTitle>
                        <DialogDescription>Search or create a new source</DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <Label htmlFor="newSource">Source</Label>
                        <Input
                            id="newSource"
                            placeholder="Enter new source"
                            value={newSource}
                            onChange={(e) => setNewSource(e.target.value)}
                        />
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">Cancel</Button>
                        </DialogClose>
                        <Button
                            onClick={handleAddSource}
                            className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                        >
                            Add
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
