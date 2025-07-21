
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    mode: string
}

const TagsDialog = ({ open, mode, setOpen }: Props) => {
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <form>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="mt-2 mb-2">{mode === 'add' ? 'Add Tags' : 'Remove Tags'}</DialogTitle>
                        <DialogDescription className=" mb-2">
                            Specified tags will be added to all selected contacts
                        </DialogDescription>
                    </DialogHeader>
                    <div>
                        <DialogDescription className="font-semibold text-md">
                            {mode === 'add' ? 'Add tags to following contacts' : 'Remove tags from following contacts'}
                        </DialogDescription>
                        <div className="mt-2">
                            <ul className="flex items-center">
                                <li className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 text-sm font-semibold flex justify-center items-center ring-2 ring-white -ml-0 z-10">
                                    U
                                </li>
                                <li className="w-10 h-10 rounded-full bg-red-100 text-red-500 text-sm font-semibold flex justify-center items-center ring-2 ring-white -ml-2 z-20">
                                    P
                                </li>
                                <li className="w-10 h-10 rounded-full bg-red-100 text-red-500 text-sm font-semibold flex justify-center items-center ring-2 ring-white -ml-2 z-30">
                                    Q
                                </li>
                                <li className="w-10 h-10 rounded-full bg-gray-300 text-gray-700 text-sm font-semibold flex justify-center items-center ring-2 ring-white -ml-2 z-40">
                                    +4
                                </li>
                            </ul>
                        </div>
                    </div>
                    <div className="grid gap-4 mt-6 mb-6">
                        {mode === 'remove' && (
                            <div className="flex items-start gap-2">
                                <Checkbox id="terms-2" />
                                <div className="grid gap-2">
                                    <Label htmlFor="terms-2">Remove all tags</Label>
                                    <p className="text-muted-foreground text-sm">
                                        All tags will be removed from the selected contacts
                                    </p>
                                </div>
                            </div>
                        )}
                        <div className="grid gap-3">
                            <Label htmlFor="tags-1" className="text-sm font-semibold mb-1">Tags</Label>
                            <Select name="tags-1">
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Please select tags" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        <SelectLabel>Please select tags</SelectLabel>
                                        <SelectItem value="apple">Marketing</SelectItem>
                                        <SelectItem value="banana">Fashion</SelectItem>
                                        <SelectItem value="blueberry">Bio Tech</SelectItem>
                                        <SelectItem value="grapes">Education</SelectItem>
                                        <SelectItem value="pineapple">Health</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                        </DialogClose>
                        {mode === 'add' ? <Button type="submit">Add Tags</Button> : <Button type="submit">Remove Tags</Button>}
                    </DialogFooter>
                </DialogContent>
            </form>
        </Dialog>
    )
}

export default TagsDialog