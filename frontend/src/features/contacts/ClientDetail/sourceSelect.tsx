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
// import { Label } from "@/components/ui/label"
// import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
// import { Input } from "@/components/ui/input"
// import { createSource } from "@/api/Opportunity"
// import { toast } from "sonner"
// export function SourceSelect({ value, onChange, sources, name }: any) {
//     const [open, setOpen] = useState(false)
//     const [newSource, setNewSource] = useState("")
//     const handleAddSource = async () => {
//         if (!newSource.trim()) return
//         try {
//             const response = await createSource({ name: newSource, status: "active" })
//             console.log(response)
//             sources.push(newSource)
//             onChange(name || "opportunity_source", newSource)
//             // onChange("source_id", response.id)
//             setNewSource("")
//             setOpen(false)
//             toast.success("Source created successfully", { duration: 3000 })
//         } catch (error) {
//             console.log(error)
//         }
//     }
//     return (
//         <div className="space-y-2">
//             <Label>Source</Label>
//             {/* Existing sources */}
//             <Select
//                 value={value.opportunity_source || ""}
//                 onValueChange={(value) => onChange("opportunity_source", value)}
//             >
//                 <SelectTrigger className="w-full">
//                     <SelectValue placeholder="Select Source" />
//                 </SelectTrigger>
//                 <SelectContent>
//                     {sources.map((src: string, i: number) => (
//                         <SelectItem key={i} value={src}>
//                             {src}
//                         </SelectItem>
//                     ))}
//                     {sources.length === 0 && <p className="text-muted-foreground text-sm w-full text-center py-3">No sources found</p>}
//                 </SelectContent>
//             </Select>
//             {/* Add new source button */}
//             <Button
//                 type="button"
//                 variant="outline"
//                 size="sm"
//                 className="mt-2"
//                 onClick={() => setOpen(true)}
//             >
//                 + Add Source
//             </Button>
//             {/* Dialog for adding new source */}
//             <Dialog open={open} onOpenChange={setOpen}>
//                 <DialogContent className="sm:max-w-[425px]">
//                     <DialogHeader>
//                         <DialogTitle>Add New Source</DialogTitle>
//                         <DialogDescription>create a new source</DialogDescription>
//                     </DialogHeader>
//                     <div className="grid gap-4 py-4">
//                         <Label htmlFor="newSource">Source</Label>
//                         <Input
//                             id="newSource"
//                             placeholder="Enter new source"
//                             value={newSource}
//                             onChange={(e) => setNewSource(e.target.value)}
//                         />
//                     </div>
//                     <DialogFooter>
//                         <DialogClose asChild>
//                             <Button variant="outline">Cancel</Button>
//                         </DialogClose>
//                         <Button
//                             onClick={handleAddSource}
//                             className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
//                         >
//                             Add
//                         </Button>
//                     </DialogFooter>
//                 </DialogContent>
//             </Dialog>
//         </div>
//     )
// }
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createSource } from '@/api/Opportunity'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from '@/components/ui/select'
import { useTranslation } from 'react-i18next'
//import { PlusCircle } from 'lucide-react'

const formatSourceName = (sourceArray: any) => {
    return sourceArray.map((item: any) => {
        return { name: item.name, id: item.id }
    })
}

export function SourceSelect({
    value,
    onChange,
    sources = [],
    setValue,
    onSourceAdd,
}: {
    value?: string
    onChange: (val: string) => void
    // sources: string[]
    sources: any[]
    setValue?: any
    onSourceAdd?: () => void
}) {
    const [open, setOpen] = useState(false)
    const [newSource, setNewSource] = useState('')
    const [error, setError] = useState('')

    const [localSources, setLocalSources] = useState(sources)
    const { t } = useTranslation();

    const handleAddSource = async () => {
        if (!newSource.trim()) {
            setError(t('contact.add_contact_form.source_required'))
            return
        }

        try {
            setError('')
            const response = await createSource({ name: newSource, status: 'active' })
            // const updated = [...localSources, response.name]
            const newSourceObj = { name: response.name || newSource, id: response.id || response.name || newSource }
            const updated = [...localSources, newSourceObj]
            setLocalSources(updated)
            onChange(newSourceObj.name)
            if (setValue) setValue(newSourceObj.id)
            setLocalSources(updated)
            onChange(response.name)
            setNewSource('')
            setOpen(false)
            onSourceAdd?.()
            toast.success(t('contact.source_created_success'), { duration: 3000 })
        } catch (error) {
            console.log(error)
        }
    }

    // useEffect(() => {
    //   const data = formatSourceName(sources)
    //   setLocalSources(data)
    //   sources.push(data)
    // }, [sources])

    useEffect(() => {
        if (sources && sources.length > 0) {
            const formatted = formatSourceName(sources)
            setLocalSources(formatted)
        } else {
            setLocalSources([])
        }
    }, [sources])

    return (
        <div className='space-y-2'>
            <div className='flex items-center justify-between w-full'>
                <Label className=''>Source</Label>
                {/* <PlusCircle className='text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]' onClick={() => setOpen(true)} /> */}
            </div>

            {/* Dropdown of sources */}
            <Select
                value={value}
                onValueChange={(val) => {
                    onChange(val)
                    const selected: any = sources.find((s: any) => s.name === val)
                    if (selected && setValue) {
                        setValue(selected.id)
                    }
                }}
            >
                <SelectTrigger className='w-full'>
                    <SelectValue placeholder='Select Source' />
                </SelectTrigger>
                <SelectContent>
                    {localSources.map((src: any, i) => (
                        <SelectItem key={i} value={src.name}>
                            {src.name}
                        </SelectItem>
                    ))}
                    {/* {sources.length === 0 && ( */}
                    {localSources.length === 0 && (
                        <p className='text-muted-foreground w-full py-3 text-center text-sm'>
                            No sources found
                        </p>
                    )}
                </SelectContent>
            </Select>

            {/* <Button
        type='button'
        variant='outline'
        size='sm'
        className='mt-2'
        onClick={() => setOpen(true)}
      >
        + Add Source
      </Button> */}

            {/* Dialog */}
            <Dialog open={open} onOpenChange={(val) => {
                setOpen(val)
                if (!val) {
                    setNewSource('')
                    setError('')
                }
            }}>
                <DialogContent className='sm:max-w-[425px]'>
                    <DialogHeader>
                        <DialogTitle>Add New Source</DialogTitle>
                        <DialogDescription>Search or create a new source</DialogDescription>
                    </DialogHeader>

                    <div className='grid gap-4'>
                        <Label htmlFor='newSource' className='translate-y-2'>
                            Source <span className='text-red-500'>*</span>
                        </Label>
                        <Input
                            id='newSource'
                            placeholder='Search or enter new source'
                            value={newSource}
                            onChange={(e) => {
                                setNewSource(e.target.value)
                                setError('')
                            }}
                            className={`${error
                                ? 'border-red-500 focus-visible:ring-red-500'
                                : 'focus-visible:border-blue-500 focus-visible:ring-blue-500'
                                }`}
                        />

                        {/* Filtered results */}
                        {newSource.trim() && (
                            <div className='max-h-40 overflow-y-auto rounded-md'>
                                {localSources
                                    .filter((s: any) =>
                                        s.name.toLowerCase().includes(newSource.toLowerCase())
                                    )
                                    .map((s: any) => (
                                        <button
                                            key={s.id}
                                            type='button'
                                            onClick={() => {
                                                onChange(s.name)
                                                setOpen(false)
                                                toast.success(`Selected source: ${s.name}`, { duration: 3000 })
                                            }}
                                            className='w-full text-left px-3 py-2 hover:bg-gray-100'
                                        >
                                            {s.name}
                                        </button>
                                    ))}
                            </div>
                        )}

                        {error && <p className='text-red-500 text-xs -mt-2'>{error}</p>}
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant='outline' onClick={() => { setNewSource(''); setError(''); }}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            onClick={handleAddSource}
                            className='bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]'
                        >
                            Add
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}