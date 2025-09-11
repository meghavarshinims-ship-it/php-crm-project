import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useRef, useState } from "react"
import SendIcon from '@/assets/Contact/SendIcon.svg'
import clearSvg from '@/assets/clearFilter.svg'

export function WhatsAppTemplatePopup({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
    const [body, setBody] = useState(
        `Hey {{name}},\nThanks for showing interest in our digital marketing services!✨\nWe help businesses grow with:\n- Social Media Ads\n- SEO Optimization\n- Email Campaigns\n\nWant a free consultation? Click here 👉 {{link}}`
    )
    const [headerImage, setHeaderImage] = useState("")
    const [fileName, setFileName] = useState("")
    const [buttonText, setButtonText] = useState("Get In Touch")
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setHeaderImage(URL.createObjectURL(file)) // ✅ preview
            setFileName(file.name) // ✅ file name
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="flex flex-col max-w-[90vw] md:max-w-4xl [&>button.absolute.top-4.right-4]:hidden">
                <DialogHeader>
                    <DialogTitle>Send WhatsApp Template</DialogTitle>
                </DialogHeader>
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto">
                    {/* Left Editor */}
                    <div className="flex flex-col gap-4">
                        {/* Select Template */}
                        <div>
                            <label className="block text-sm font-medium mb-1 text-gray-500">Selected Template</label>
                            <p className="bg-[#EEF0FE] text-[var(--crm-btn-color)] p-2 rounded-lg text-sm pl-4" >
                                Welcome_Template
                            </p>
                        </div>

                        {/* Header */}
                        <div className="rounded-lg bg-[#F9F9FF] p-4">
                            <label className="block text-sm font-medium mb-1">Show header</label>
                            <div className="flex items-center gap-3 rounded-md p-2 justify-between">
                                <div className="flex items-center gap-3">
                                    <img
                                        src={headerImage}
                                        alt="Header"
                                        className="w-16 h-16 object-cover rounded"
                                    />
                                    {fileName && (
                                        <p className="text-xs text-black mt-2 truncate">{fileName}</p>
                                    )}
                                </div>
                                <input
                                    type="file"
                                    accept="image/*"
                                    ref={fileInputRef}
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                                <Button
                                    variant="secondary"
                                    className="text-xs bg-white text-black"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    Replace Image
                                </Button>
                            </div>
                        </div>

                        {/* Body */}
                        <div>
                            <label className="block text-sm font-medium mb-1">Body</label>
                            <Textarea
                                rows={6}
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                                className="resize-none text-[var(--crm-btn-color)] bg-[#EEF0FE] rounded-lg p-2"
                            />
                        </div>

                        {/* Button */}
                        <div>
                            <label className="block text-sm font-medium mb-1">Button</label>
                            <Input
                                value={buttonText}
                                onChange={(e) => setButtonText(e.target.value)}
                                className="text-[var(--crm-btn-color)] bg-[#EEF0FE] rounded-lg p-2"
                            />
                        </div>
                    </div>

                    {/* Right Preview */}
                    <div className="flex flex-col gap-4 justify-center items-center bg-[#F9F9FF] p-4">
                        <div className="border rounded-lg p-4 bg-white shadow-sm">
                            <img
                                src={headerImage}
                                alt="Preview Header"
                                className="w-full h-40 object-cover rounded-lg mb-4"
                            />
                            <div className="text-sm whitespace-pre-line">{body}</div>
                            <Button className="mt-4 w-full bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]">
                                {buttonText}
                            </Button>
                        </div>
                    </div>
                </div>

                <DialogFooter className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={() => setOpen(false)}>
                        Discard
                    </Button>
                    <Button onClick={() => alert("Send action")} className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] flex items-center gap-2">
                        <img src={SendIcon} alt="" className="w-4 h-4" />
                        <span>Send</span>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
