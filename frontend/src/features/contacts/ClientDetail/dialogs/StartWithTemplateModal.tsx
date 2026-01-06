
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
import { useEffect, useState } from "react"
import { getApprovedWhatsAppTemplates } from "@/api/contact"
// import { toast } from "sonner"
import { useContactStore } from "@/stores/contactStore"
import { useTranslation } from "react-i18next"

const fetchAllWhatsAppTemplates = async (lang: any) => {
    try {
        const response = await getApprovedWhatsAppTemplates(lang);
        return response.templates
    } catch (error) {
        // toast.error('Failed to fetch templates.', { duration: 3000 })
    }
}
const StartWithTemplateModal = ({ open, setOpen, setOpenTemplateEdit, setTemplateList, templateList }: any) => {
    const [template, setTemplate] = useState('')
    const setSelectedWhatsAppTemplate = useContactStore(state => state.setSelectedWhatsAppTemplate)
    const { i18n } = useTranslation()

    useEffect(() => {
        fetchAllWhatsAppTemplates(i18n.language).then(res => {
            setTemplateList(res)
        })
    }, [])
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
                    <Select onValueChange={(value) => setTemplate(value)}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select a template" />
                        </SelectTrigger>
                        <SelectContent className="w-full">
                            {templateList?.length > 0 && templateList.map((item: any) => (
                                <SelectItem value={item.id}>{item.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <DialogFooter>
                    <Button variant="outline" className=" h-[44px] w-[140px]" onClick={() => setOpen(false)}>
                        Cancel
                    </Button>
                    <Button className="bg-[var(--crm-btn-color)] h-[44px] w-[140px] hover:bg-[var(--crm-btnHover-color)]" onClick={() => {
                        setSelectedWhatsAppTemplate(templateList.find((item: any) => item.id === template));
                        setOpen(false);
                        setOpenTemplateEdit(true);
                    }} disabled={template === '' ? true : false}>Next</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default StartWithTemplateModal