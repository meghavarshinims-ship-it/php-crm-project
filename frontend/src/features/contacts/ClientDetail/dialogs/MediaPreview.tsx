import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Smile, Plus, Send, X } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import clearSvg from '@/assets/clearFilter.svg'
import { Avatar } from "@radix-ui/react-avatar"
import { AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default function MediaPreview({ setOpen, setAttachments, attachments, callBack, contactData }: { setOpen: any, attachments: File[], setAttachments: any, callBack: any, contactData: any }) {
    const [active, setActive] = useState(0)
    const [showEmojiPicker, setShowEmojiPicker] = useState(false)
    const [input, setInput] = useState("")

    const emojis = [
        "😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😍", "🥰",
        "😘", "😎", "🤩", "🤔", "😏", "🙄", "😢", "😭", "😡", "🤯",
        "👍", "👎", "👏", "🙌", "🤝", "🙏", "👌", "✌️", "🤞", "👊",
        "❤️", "💔", "💕", "💖", "💯", "🔥", "⭐", "🌟", "⚡", "🌈",
        "🎉", "🥳", "🍀", "☀️", "🌙", "🌍", "📞", "💬", "✅", "❌"
    ]

    const handleEmojiClick = (emoji: string) => {
        setInput((prev) => prev + emoji)
    }

    // const handleSend = () => {
    //     const formData = new FormData()
    //     attachments.forEach((file, idx) => {
    //         formData.append(`attachments[${idx}]`, file)
    //     })
    //     formData.append("message", input)
    //     console.log(formData)
    // }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files)
            setAttachments((prev: any) => [...prev, ...newFiles])
        }
    }

    const clearMediaPreview = () => {
        setActive(0)
        setInput("")
        setOpen(false)
        setAttachments([])
    }

    return (
        <div className="flex flex-col items-center justify-between w-full h-full bg-white p-4 relative">
            {/* Active Preview */}
            <Card className="w-full flex-1 flex items-center justify-center bg-white rounded-xl overflow-hidden shadow-md relative">
                <Button
                    variant={"ghost"}
                    className="absolute top-4 right-4"
                    onClick={() => clearMediaPreview()}
                >
                    <img src={clearSvg} className="w-4 h-4" />
                </Button>

                <CardContent className="p-0 flex items-center justify-center">
                    {attachments.length > 0 ? (
                        <Avatar>
                            <AvatarImage
                                src={URL.createObjectURL(attachments[active])}
                                className="h-[30vh] object-contain"
                            />
                            <AvatarFallback className="h-[30vh] w-[30vh] rounded-md text-3xl font-bold">
                                {attachments[active]?.name.split(".").pop()?.toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                    ) : (
                        <p className="text-gray-400 h-[30vh] w-[30vh] text-xl font-bold flex items-center justify-center">No attachment selected</p>
                    )}
                </CardContent>

                {/* Message + Attachments */}
                <div className="w-full max-w-2xl mt-4">
                    {/* Input Row */}
                    <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border-t-border">
                        <Input
                            placeholder="Type a message"
                            className="flex-1 border-1 bg-transparent focus-visible:ring-0"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                        />
                        <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                            <PopoverTrigger asChild>
                                <div data-popover-trigger>
                                    <Button variant="ghost" size="icon">
                                        <Smile className="w-5 h-5" />
                                    </Button>
                                </div>
                            </PopoverTrigger>
                            <PopoverContent
                                className="w-full h-auto max-h-[345px] overflow-y-scroll"
                                align="end"
                            >
                                <div className="grid grid-cols-5 gap-2 p-2">
                                    {emojis.map((emoji) => (
                                        <Button
                                            key={emoji}
                                            className="p-2 hover:bg-gray-100 rounded text-lg transition-colors"
                                            variant="ghost"
                                            onClick={() => {
                                                handleEmojiClick(emoji)
                                                setShowEmojiPicker(false)
                                            }}
                                        >
                                            {emoji}
                                        </Button>
                                    ))}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="flex items-center justify-between px-3 gap-3">
                        <div className="flex items-center gap-2 overflow-x-auto w-[85%]">
                            {attachments.map((att, i) => (
                                <div key={i} className="relative">
                                    <Avatar
                                        onClick={() => setActive(i)}
                                        key={i}
                                    >
                                        {att.type.startsWith("image/") ? (
                                            <AvatarImage src={URL.createObjectURL(att)} alt="thumb" className={`w-12 h-12 rounded-md cursor-pointer border ${active === i ? "border-[var(--crm-btn-color)]" : "border-gray-200"
                                                }`} />
                                        ) : (
                                            <AvatarFallback className={`w-12 h-12 rounded-md cursor-pointer border ${active === i ? "border-[var(--crm-btn-color)]" : "border-gray-200"
                                                }`}>
                                                {att.name.split(".").pop()?.toUpperCase() || "FILE"}
                                            </AvatarFallback>
                                        )}
                                    </Avatar>


                                    <button
                                        onClick={() => {
                                            setAttachments((prev: any) => prev.filter((_: any, idx: number) => idx !== i))
                                            setActive(0)
                                        }}
                                        className="absolute top-0 -right-1 bg-[#D3D6FB] text-[var(--crm-btn-color)] rounded-full p-1 hover:bg-[var(--crm-btnHover-color)] hover:text-white"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* File Upload */}
                        <label className="w-12 h-12 flex items-center justify-center rounded-md border border-dashed cursor-pointer"
                            style={{ borderColor: "var(--crm-btn-color)" }}>
                            <Plus className="w-5 h-5 text-[var(--crm-btn-color)]" />
                            <input type="file" multiple hidden onChange={handleFileChange} accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.mp4" />
                        </label>

                        {/* Send */}
                        <div>
                            <Button
                                size="icon"
                                className="rounded-full w-14 h-14 shadow-lg"
                                style={{ backgroundColor: "var(--crm-btn-color)" }}
                                onClick={() => {
                                    callBack(contactData.phone_no, input);
                                    clearMediaPreview();
                                }}
                            >
                                <Send className="w-6 h-6 text-white" />
                            </Button>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    )
}