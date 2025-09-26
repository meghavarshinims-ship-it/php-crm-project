// "use client"

// import { useState } from "react"
// import {
//     Dialog,
//     DialogContent,
//     DialogHeader,
//     DialogTitle,
//     DialogDescription,
//     DialogFooter,
//     DialogClose,
// } from "@/components/ui/dialog"
// import { Button } from "@/components/ui/button"
// import { Checkbox } from "@/components/ui/checkbox"
// import { Label } from "@/components/ui/label"
// import { toast } from "sonner"
// import { SearchableSelect } from "@/components/SearchableSelect"

// interface UpdateTagsDialogProps {
//     open: boolean
//     setOpen: (val: boolean) => void
//     selectedItems: { id: number; name?: string; tags?: { id: number }[] }[]
//     tagsData: { id: number; label: string }[]
//     mode: "add" | "remove"
//     updateTagsApi: (payload: any) => Promise<void> // function to call your API
// }

// // export const UpdateTagsDialog = ({
// //     open,
// //     setOpen,
// //     selectedItems,
// //     tagsData,
// //     mode,
// //     updateTagsApi,
// // }: UpdateTagsDialogProps) => {
// //     const [checkRemoveAllTag, setCheckRemoveAllTag] = useState(false)
// //     const [selectedTags, setSelectedTags] = useState<{ id: number; label: string }[]>([])
// //     const [loading, setLoading] = useState(false)
// //     const handleUpdateTags = async () => {
// //         if (selectedItems.length === 0) return

// //         setLoading(true)

// //         try {
// //             const payload = selectedItems.map((item) => {
// //                 let updatedTagIds: number[] = item.tags?.map((t) => t.id) || []

// //                 if (mode === "remove" && checkRemoveAllTag) {
// //                     updatedTagIds = []
// //                 } else if (mode === "remove" && selectedTags.length > 0) {
// //                     updatedTagIds = updatedTagIds.filter((id) => !selectedTags.some((t) => t.id === id))
// //                 } else if (mode === "add" && selectedTags.length > 0) {
// //                     updatedTagIds = Array.from(new Set([...updatedTagIds, ...selectedTags.map((t) => t.id)]))
// //                 }

// //                 return {
// //                     id: item.id,
// //                     tags: updatedTagIds,
// //                 }
// //             })

// //             await updateTagsApi({ data: payload })

// //             toast.success(`Tags successfully ${mode === "add" ? "added to" : "removed from"} selected items`, { duration: 3000 })
// //             setOpen(false)
// //         } catch (err) {
// //             console.error(err)
// //             toast.error("Failed to update tags. Please try again.", { duration: 3000 })
// //         } finally {
// //             setLoading(false)
// //         }
// //     }

// //     return (
// //         <Dialog open={open} onOpenChange={setOpen}>
// //             <form onSubmit={(e) => e.preventDefault()}>
// //                 <DialogContent className="sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden">
// //                     <DialogClose asChild>
// //                         <Button
// //                             onClick={() => setOpen(false)}
// //                             className="absolute right-2 top-2 rounded-sm"
// //                             variant="ghost"
// //                         >
// //                             ✕
// //                         </Button>
// //                     </DialogClose>

// //                     <DialogHeader>
// //                         <DialogTitle>
// //                             {mode === "add" ? "Add Tags" : "Remove Tags"}
// //                         </DialogTitle>
// //                         <DialogDescription>
// //                             Selected tags will be {mode === "add" ? "added to" : "removed from"} all selected items.
// //                         </DialogDescription>
// //                     </DialogHeader>

// //                     {loading ? (
// //                         <div className="text-center py-6">
// //                             <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
// //                             <p className="mt-2 text-gray-600 text-sm">Updating tags...</p>
// //                         </div>
// //                     ) : (
// //                         <>
// //                             {mode === "remove" && (
// //                                 <div className="flex items-start gap-2 mb-4">
// //                                     <Checkbox
// //                                         id="remove-all"
// //                                         checked={checkRemoveAllTag}
// //                                         onCheckedChange={(checked) => setCheckRemoveAllTag(!!checked)}
// //                                         className="data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
// //                                     />
// //                                     <div className="grid gap-1">
// //                                         <Label htmlFor="remove-all">Remove all tags</Label>
// //                                         <p className="text-muted-foreground text-sm">
// //                                             All tags will be removed from the selected items
// //                                         </p>
// //                                     </div>
// //                                 </div>
// //                             )}

// //                             <div className="grid gap-3 w-full">
// //                                 <Label htmlFor="tags" className="text-sm font-semibold mb-1">
// //                                     Tags
// //                                 </Label>
// //                                 <SearchableSelect
// //                                     tagsData={tagsData}
// //                                 />
// //                             </div>

// //                             <DialogFooter className="mt-6">
// //                                 <DialogClose asChild>
// //                                     <Button variant="outline">Cancel</Button>
// //                                 </DialogClose>
// //                                 <Button
// //                                     type="button"
// //                                     onClick={handleUpdateTags}
// //                                     className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
// //                                 >
// //                                     {mode === "add" ? "Add" : "Remove"} Tags
// //                                 </Button>
// //                             </DialogFooter>
// //                         </>
// //                     )}
// //                 </DialogContent>
// //             </form>
// //         </Dialog>
// //     )
// // }
