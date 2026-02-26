import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import { CreateServiceRequestDialog } from './CreateServiceRequestDialog'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";

interface ServiceRequestToolbarProps {
    searchValue: string
    setSearchValue: (value: string) => void
}

export function ServiceRequestToolbar({ searchValue, setSearchValue }: ServiceRequestToolbarProps) {
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)

    return (
        <div className='flex flex-col sm:flex-row items-center justify-between gap-4 py-4'>
            <div className='relative w-full sm:w-96'>
                <Search className='absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                    placeholder={t('common.search')}
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    className='pl-8'
                />
            </div>
            <div className='flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0'>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                className="hover:bg-(--crm-btnHover-color) bg-(--crm-btn-color) hover:shadow sm:w-auto sm:px-4"
                                onClick={() => setOpen(true)}
                                variant="default"
                            >
                                <img src="/images/Employee/AddIcon.svg" alt="AddIcon" /><span className="hidden sm:block">{t('common.add')}</span>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="center">
                            <p> {t('service_request.create_title')}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
            <CreateServiceRequestDialog open={open} setOpen={setOpen} />
        </div>
    )
}
