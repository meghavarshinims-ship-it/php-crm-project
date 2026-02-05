import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Tag } from "@/features/contacts/ClientDetail/types/ContactFormTypes";
import { useTranslation } from "react-i18next";

type Props = {
    open: boolean,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    tagsData: Tag[];
}

const ShowAllTagsDialog = ({ open, setOpen, tagsData }: Props) => {
    const { t } = useTranslation()
    const colorClasses = [
          'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
          'bg-[#FAFAFF] text-[#5925DC]',
          'bg-[#FFFAF5] text-[#C4320A]',
        ]
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[425px] bg-white">
                <DialogHeader>
                     <DialogTitle>{t('common.tags')}</DialogTitle>
                    <DialogDescription>
                         {t('contact.all_tags_listed_below')}
                    </DialogDescription>
                </DialogHeader>
                <div className="flex items-center flex-wrap gap-2 sm:gap-3 max-h-[250px] min-h-[80px] overflow-y-auto">
                    {tagsData.map((tag, i) => (
                        <span
                            key={i}
                            className={`inline-flex items-center text-md rounded-md ${colorClasses[i % 3]} px-[15px]`}
                        >
                            <span className="pr-1 text-lg scale-[1.2]">•</span>
                            <span className="font-semibold text-xs">{tag.name}</span>
                        </span>
                    ))}
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{t('common.close')}</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default ShowAllTagsDialog