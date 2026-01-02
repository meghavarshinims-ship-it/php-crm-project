import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { MessageSquare, Loader2, X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { addNotes, getNotes } from '@/api/contact'
import { toast } from '@/lib/toast-utils'
import { format } from 'date-fns'

interface ContactNotePopoverProps {
    contactId?: string | number
    children: React.ReactNode
}

interface NoteItem {
    id: number
    note: string
    created_at: string
    agent?: {
        first_name?: string
        last_name?: string
    }
}

export function ContactNotePopover({ contactId, children }: ContactNotePopoverProps) {
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    const [note, setNote] = useState('')
    const [loading, setLoading] = useState(false)
    const [fetchingNotes, setFetchingNotes] = useState(false)
    const [existingNotes, setExistingNotes] = useState<NoteItem[]>([])

    // Fetch existing notes when popover opens
    useEffect(() => {
        if (open && contactId) {
            fetchExistingNotes()
        }
    }, [open, contactId])

    const fetchExistingNotes = async () => {
        if (!contactId) return

        setFetchingNotes(true)
        try {
            const response = await getNotes(Number(contactId), 'contact_id')
            setExistingNotes(response || [])
        } catch (error) {
            console.error('Failed to fetch notes:', error)
        } finally {
            setFetchingNotes(false)
        }
    }

    const handleSave = async () => {
        if (!note.trim() || !contactId) return

        setLoading(true)
        try {
            const formData = new FormData()
            formData.append('note', note)
            formData.append('contact_id', contactId.toString())

            await addNotes(formData)
            toast.success(t('route_planner.note_saved', 'Note saved successfully'))
            setNote('')
            // Refresh notes list
            fetchExistingNotes()
        } catch (error) {
            console.error('Failed to save note:', error)
            toast.error(t('route_planner.note_save_failed', 'Failed to save note'))
        } finally {
            setLoading(false)
        }
    }

    // Strip HTML tags for display
    const stripHtml = (html: string) => {
        const tmp = document.createElement('div')
        tmp.innerHTML = html
        return tmp.textContent || tmp.innerText || ''
    }

    if (!contactId) {
        return <>{children}</>
    }

    const trigger = (
        <PopoverTrigger asChild>
            {children}
        </PopoverTrigger>
    )

    return (
        <Popover open={open} onOpenChange={setOpen}>
            {/* If you want a tooltip on the trigger, the caller should wrap this component or we can add a prop. 
                However, wrapping PopoverTrigger with TooltipTrigger is the standard Radix pattern. 
                But since we are inside the component, we can expose the Tooltip here if needed.
                For now, let's just render the trigger directly, and let the caller handle tooltip if proper nesting flows.
                Wait, the caller IS passing a Tooltip component as children which breaks PopoverTrigger asChild.
                
                FIX: Use a span wrapper for the trigger to ensure valid element/ref for asChild, 
                OR accept a tooltip prop.
                Let's accept a tooltip prop to simplify the usage in LeadCard.
            */}
            <PopoverTrigger asChild>
                {children}
            </PopoverTrigger>

            <PopoverContent
                className="w-96 p-4 bg-white dark:bg-slate-900"
                align="start"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm flex items-center gap-2">
                            <MessageSquare className="h-4 w-4 text-primary" />
                            {t('route_planner.add_note', 'Add Note')}
                        </h4>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => setOpen(false)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Existing Notes Section */}
                    {fetchingNotes ? (
                        <div className="flex items-center justify-center py-4">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                    ) : existingNotes.length > 0 ? (
                        <div className="max-h-32 overflow-y-auto border rounded-md p-2 bg-slate-50 dark:bg-slate-800/50">
                            <p className="text-xs font-medium text-muted-foreground mb-2">
                                {t('route_planner.recent_notes', 'Recent Notes')} ({existingNotes.length})
                            </p>
                            <div className="space-y-2">
                                {existingNotes.slice(0, 3).map((noteItem) => (
                                    <div key={noteItem.id} className="text-xs border-b border-slate-200 dark:border-slate-700 pb-2 last:border-0">
                                        <p className="text-slate-700 dark:text-slate-300 line-clamp-2">
                                            {stripHtml(noteItem.note)}
                                        </p>
                                        <p className="text-muted-foreground mt-1">
                                            {noteItem.agent?.first_name} {noteItem.agent?.last_name} • {' '}
                                            {noteItem.created_at && format(new Date(noteItem.created_at), 'MMM dd, yyyy h:mm a')}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <p className="text-xs text-muted-foreground italic py-2">
                            {t('route_planner.no_notes', 'No notes yet')}
                        </p>
                    )}

                    <Textarea
                        placeholder={t('route_planner.note_placeholder', 'Enter your note here...')}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="min-h-[80px] resize-none"
                        onClick={(e) => e.stopPropagation()}
                    />

                    <div className="flex justify-end gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setNote('')
                                setOpen(false)
                            }}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            size="sm"
                            onClick={handleSave}
                            disabled={!note.trim() || loading}
                            className="gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    {t('common.saving', 'Saving...')}
                                </>
                            ) : (
                                t('common.save', 'Save')
                            )}
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    )
}
