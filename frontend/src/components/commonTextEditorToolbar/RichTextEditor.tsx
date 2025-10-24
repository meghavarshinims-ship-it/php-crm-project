import React, { useState, useCallback, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import BoldIcon from '@/assets/boldSymbol.svg';
import ItalicIcon from '@/assets/italicSymbol.svg';
import UnderlineIcon from '@/assets/underlineSymbol.svg';
import StrikeIcon from '@/assets/strickSymbol.svg';
// import ListIcon from '@/assets/orderedListSymbol.svg';
// import ListOrderedIcon from '@/assets/unorderedListSymbol.svg';
// import LinkIcon from '@/assets/linkSymbol.svg';
// import ImageIcon from '@/assets/insertImageSymbol.svg';
import SmileIcon from '@/assets/emojiSymbol.svg';
import TextColorIcon from '@/assets/colorPickerSymbol.svg';
// import CodeIcon from '@/assets/codeSymbol.svg';
// import QuoteIcon from '@/assets/quoteSymbol.svg';
import AttachIcon from '@/assets/attachmentSymbol.svg';
import AlignIcon from '@/assets/textAlignment.svg';
import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface ToolbarProps {
    targetRef: React.RefObject<HTMLDivElement | null>;
    disabled?: boolean;
    onContentChange?: () => void;
    setFile?: any
    showAttachmentButton?: boolean;
}
export const TextEditorToolbar: React.FC<ToolbarProps> = ({ targetRef, disabled = false, onContentChange, setFile, showAttachmentButton = true, }) => {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showLinkDialog, setShowLinkDialog] = useState(false);
    const [linkUrl, setLinkUrl] = useState("");
    const [showTextColor, setShowTextColor] = useState(false);
    const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set());
    const [open, setOpen] = useState(false)
    const [imageUrl, setImageUrl] = useState("")

    const handleInsert = () => {
        if (imageUrl.trim()) {
            // console.log(imageUrl)
            // exec("insertImage", imageUrl.trim())
            exec("insertText", `📎 ${imageUrl.trim()}`);
            setImageUrl("")
            setOpen(false)
        }
    }

    const colors = [
        "#000000", "#FF0000", "#00FF00", "#0000FF", "#FFFF00", "#FF00FF",
        "#800000", "#008000", "#000080", "#808080", "#C0C0C0", "#FFFFFF",
        "#FFA500", "#800080", "#008080", "#FFB6C1", "#90EE90", "#F0E68C"
    ];

    const emojis = [
        "😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😍", "🥰",
        "😘", "😎", "🤩", "🤔", "😏", "🙄", "😢", "😭", "😡", "🤯",
        "👍", "👎", "👏", "🙌", "🤝", "🙏", "👌", "✌️", "🤞", "👊",
        "❤️", "💔", "💕", "💖", "💯", "🔥", "⭐", "🌟", "⚡", "🌈",
        "🎉", "🥳", "🍀", "☀️", "🌙", "🌍", "📞", "💬", "✅", "❌"
    ];

    const updateActiveFormats = useCallback(() => {
        const formats = new Set<string>();

        try {
            if (document.queryCommandState('bold')) formats.add('bold');
            if (document.queryCommandState('italic')) formats.add('italic');
            if (document.queryCommandState('underline')) formats.add('underline');
            if (document.queryCommandState('strikeThrough')) formats.add('strikethrough');
        } catch (e) {
            // Ignore errors in queryCommandState
        }

        setActiveFormats(formats);
    }, []);

    const exec = (cmd: string, value: string = "") => {
        if (disabled || !targetRef?.current) return;

        targetRef.current.focus();
        document.execCommand(cmd, false, value);

        // Trigger content change callback
        onContentChange?.();
        updateActiveFormats();
    };

    const removeFormatting = () => {
        if (disabled || !targetRef?.current) return;

        targetRef.current.focus();
        targetRef.current.textContent = '';
        setFile([])
        document.execCommand('removeFormat');
        document.execCommand('unlink');

        onContentChange?.();
        updateActiveFormats();
    };

    const handleFileAttachment = () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "*/*";
        input.multiple = true;

        input.onchange = (e) => {
            const files = (e.target as HTMLInputElement).files;
            if (files) {
                setFile((prev: File[]) => [...prev, ...Array.from(files)])
            }
        };

        input.click();
    };

    // Close pickers on outside click
    useEffect(() => {
        const close = (e: MouseEvent) => {
            // Don't close if clicking on the trigger button
            const target = e.target as Element;
            if (!target.closest('[data-popover-trigger]')) {
                setShowEmojiPicker(false);
                setShowTextColor(false);
            }
        };
        document.addEventListener("click", close);
        return () => document.removeEventListener("click", close);
    }, []);

    return (
        <div className='w-full flex items-center justify-between mt-2'>
            <div className="flex gap-2 items-center flex-row flex-wrap">
                {/* Bold */}
                <Button
                    variant={activeFormats.has('bold') ? "default" : "ghost"}
                    size="icon"
                    disabled={disabled}
                    onClick={(e) => {
                        e.stopPropagation();
                        exec("bold")
                    }}
                    className={activeFormats.has('bold') ? 'bg-blue-100 text-blue-600' : ''}
                >
                    <img src={BoldIcon} alt="Bold" className="w-4 h-4" />
                </Button>

                {/* Italic */}
                <Button
                    variant={activeFormats.has('italic') ? "default" : "ghost"}
                    size="icon"
                    disabled={disabled}
                    onClick={(e) => {
                        e.stopPropagation();
                        exec("italic")
                    }}
                    className={activeFormats.has('italic') ? 'bg-blue-100 text-blue-600' : ''}
                >
                    <img src={ItalicIcon} alt="Italic" className="w-4 h-4" />
                </Button>

                {/* Underline */}
                <Button
                    variant={activeFormats.has('underline') ? "default" : "ghost"}
                    size="icon"
                    disabled={disabled}
                    onClick={(e) => {
                        e.stopPropagation();
                        exec("underline")
                    }}
                    className={activeFormats.has('underline') ? 'bg-blue-100 text-blue-600' : ''}
                >
                    <img src={UnderlineIcon} alt="Underline" className="w-4 h-4" />
                </Button>

                {/* Strike */}
                <Button
                    variant={activeFormats.has('strikethrough') ? "default" : "ghost"}
                    size="icon"
                    disabled={disabled}
                    onClick={(e) => {
                        e.stopPropagation();
                        exec("strikeThrough")
                    }}
                    className={activeFormats.has('strikethrough') ? 'bg-blue-100 text-blue-600' : ''}
                >
                    <img src={StrikeIcon} alt="Strike" className="w-4 h-4" />
                </Button>

                {/* Text Color */}
                <Popover open={showTextColor} onOpenChange={setShowTextColor}>
                    <PopoverTrigger asChild>
                        <div data-popover-trigger>
                            <Button variant="ghost" size="icon" disabled={disabled}>
                                <img src={TextColorIcon} alt="Text Color" className="w-4 h-4" />
                            </Button>
                        </div>
                    </PopoverTrigger>
                    <PopoverContent className="w-48">
                        <div className="grid grid-cols-6 gap-2 p-2">
                            {colors.map(c => (
                                <button
                                    key={c}
                                    className="w-6 h-6 rounded border border-gray-300 hover:scale-110 transition-transform"
                                    style={{ backgroundColor: c }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        exec("foreColor", c);
                                        setShowTextColor(false);
                                    }}
                                    title={c}
                                />
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>

                {/* Alignment Dropdown */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" disabled={disabled}>
                            <img src={AlignIcon} alt="Align" className="w-4 h-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className='flex flex-col items-start'>
                        <DropdownMenuItem
                            onClick={(e) => {
                                e.stopPropagation();
                                exec("justifyLeft")
                            }}
                            className="cursor-pointer"
                        >
                            <AlignLeftIcon className="mr-2 h-4 w-4" />
                            Align Left
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={(e) => { e.stopPropagation(); exec("justifyCenter") }}
                            className="cursor-pointer"
                        >
                            <AlignCenterIcon className="mr-2 h-4 w-4" />
                            Center
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={(e) => { e.stopPropagation(); exec("justifyRight") }}
                            className="cursor-pointer"
                        >
                            <AlignRightIcon className="mr-2 h-4 w-4" />
                            Align Right
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                {/* Unordered List */}
                {/* <Button variant="ghost" size="icon" disabled={disabled} onClick={() => exec("insertUnorderedList")}>
                    <img src={ListIcon} alt="Bullet List" className="w-4 h-4" />
                </Button> */}

                {/* Ordered List */}
                {/* <Button variant="ghost" size="icon" disabled={disabled} onClick={() => exec("insertOrderedList")}>
                    <img src={ListOrderedIcon} alt="Numbered List" className="w-4 h-4" />
                </Button> */}

                {/* Link */}
                {/* <Button variant="ghost" size="icon" disabled={disabled} onClick={() => setShowLinkDialog(true)}>
                    <img src={LinkIcon} alt="Link" className="w-4 h-4" />
                </Button> */}

                {/* Image */}
                {/* <Button variant="ghost" size="icon" disabled={disabled} onClick={() => {
                    const url = prompt("Enter image URL:");
                    if (url && url.trim()) {
                        exec("insertImage", url.trim());
                    }
                }}>
                    <img src={ImageIcon} alt="Image" className="w-4 h-4" />
                </Button> */}
                {/* <Button
                    variant="ghost"
                    size="icon"
                    disabled={disabled}
                    onClick={() => setOpen(true)}
                >
                    <img src={ImageIcon} alt="Insert" className="w-4 h-4" />
                </Button> */}

                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Insert Image</DialogTitle>
                        </DialogHeader>
                        <div className="flex flex-col gap-4">
                            <Input
                                type="url"
                                placeholder="Enter image URL"
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
                            />
                        </div>
                        <DialogFooter>
                            <Button variant="secondary" onClick={(e) => { e.stopPropagation(); setOpen(false) }}>
                                Cancel
                            </Button>
                            <Button onClick={handleInsert}>Insert</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Attach File */}
                {showAttachmentButton && (
                <Button variant="ghost" size="icon" disabled={disabled} onClick={(e) => {
                    e.stopPropagation();
                    handleFileAttachment()
                }}>
                    <img src={AttachIcon} alt="Attach" className="w-4 h-4" />
                </Button>
                )}

                {/* Emoji */}
                <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                    <PopoverTrigger asChild>
                        <div data-popover-trigger onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon" disabled={disabled}>
                                <img src={SmileIcon} alt="Emoji" className="w-4 h-4" />
                            </Button>
                        </div>
                    </PopoverTrigger>
                    <PopoverContent className="w-full h-[calc(100vh-300px)] overflow-y-scroll">
                        <div className="grid grid-cols-5 gap-2 p-2">
                            {emojis.map(emoji => (
                                <button
                                    key={emoji}
                                    className="p-2 hover:bg-gray-100 rounded text-lg transition-colors"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        exec("insertText", emoji);
                                        // setShowEmojiPicker(false);
                                    }}
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>

                {/* Code */}
                {/* <Button variant="ghost" size="icon" disabled={disabled} onClick={() => exec("formatBlock", "pre")}>
                    <img src={CodeIcon} alt="Code" className="w-4 h-4" />
                </Button> */}

                {/* Quote */}
                {/* <Button variant="ghost" size="icon" disabled={disabled} onClick={() => exec("formatBlock", "blockquote")}>
                    <img src={QuoteIcon} alt="Quote" className="w-4 h-4" />
                </Button> */}
            </div>

            <div>
                {/* Remove Format */}
                <Button
                    variant="ghost"
                    size="icon"
                    disabled={disabled}
                    onClick={removeFormatting}
                    title="Remove Formatting"
                >
                    <Trash2 className="w-4 h-4 cursor-pointer hover:text-red-500" />
                </Button>
            </div>

            {/* Link Dialog */}
            <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Insert Link</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <input
                            type="url"
                            value={linkUrl}
                            onChange={(e) => setLinkUrl(e.target.value)}
                            placeholder="Enter URL (e.g., https://example.com)"
                            className="w-full border border-gray-300 p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            autoFocus
                        />
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="secondary"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowLinkDialog(false);
                                    setLinkUrl("");
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (linkUrl.trim()) {
                                        exec("createLink", linkUrl.trim());
                                        setLinkUrl("");
                                        setShowLinkDialog(false);
                                    }
                                }}
                                disabled={!linkUrl.trim()}
                            >
                                Insert Link
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};