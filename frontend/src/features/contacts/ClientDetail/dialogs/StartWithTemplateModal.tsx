
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import clearSvg from '@/assets/clearFilter.svg'
import { Button } from "@/components/ui/button"

const StartWithTemplateModal = ({ open, setOpen, setOpenTemplateEdit }: any) => {
    return (
        <Dialog open={open} onOpenChange={() => setOpen(false)}>
            <DialogContent className="w-[485px] [&>button.absolute.top-4.right-4]:hidden">
                <DialogHeader>
                    <DialogTitle>Start with a template</DialogTitle>
                    <DialogClose asChild>
                        <Button
                        onClick={() => {
                            setOpen(false)
                        }}
                        className="absolute right-2 top-2 rounded-sm ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
                        aria-label="Close"
                        variant="ghost"
                    >
                        <img src={clearSvg} alt="" className='h-4 w-4' />
                    </Button>
                    </DialogClose>
                </DialogHeader>
                <div className="flex flex-col gap-2 items-center w-full justify-center">
                    <Select>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select a template" />
                        </SelectTrigger>
                        <SelectContent className="w-full">
                            <SelectItem value="template1">Template 1</SelectItem>
                            <SelectItem value="template2">Template 2</SelectItem>
                            <SelectItem value="template3">Template 3</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <DialogFooter>
                    <Button variant="outline" className=" h-[44px] w-[140px]" onClick={() => setOpen(false)}>
                        Cancel
                    </Button>
                    <Button className="bg-[var(--crm-btn-color)] h-[44px] w-[140px]" onClick={() => setOpenTemplateEdit(true)}>Send</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default StartWithTemplateModal