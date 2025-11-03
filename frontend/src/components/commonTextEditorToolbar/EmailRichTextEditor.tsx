import React, { useState, useCallback, useEffect } from 'react'
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  Trash2,
} from 'lucide-react'
import CodeIcon from '@/assets/codeSymbol.svg';
// import QuoteIcon from '@/assets/quoteSymbol.svg';
import AttachIcon from '@/assets/attachmentSymbol.svg'
import BoldIcon from '@/assets/boldSymbol.svg'
import TextColorIcon from '@/assets/colorPickerSymbol.svg'
// import ListIcon from '@/assets/orderedListSymbol.svg';
// import ListOrderedIcon from '@/assets/unorderedListSymbol.svg';
// import LinkIcon from '@/assets/linkSymbol.svg';
// import ImageIcon from '@/assets/insertImageSymbol.svg';
// import SmileIcon from '@/assets/emojiSymbol.svg'
import ItalicIcon from '@/assets/italicSymbol.svg'
import StrikeIcon from '@/assets/strickSymbol.svg'
import AlignIcon from '@/assets/textAlignment.svg'
import UnderlineIcon from '@/assets/underlineSymbol.svg'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import { Braces } from "lucide-react"
import {
  Command,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command"

interface ToolbarProps {
  targetRef: React.RefObject<HTMLDivElement | null>
  disabled?: boolean
  onContentChange?: () => void
  setFile?: any
  showAttachmentButton?: boolean
}
export const TextEditorToolbar: React.FC<ToolbarProps> = ({
  targetRef,
  disabled = false,
  onContentChange,
  setFile,
  showAttachmentButton = true,
}) => {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showLinkDialog, setShowLinkDialog] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [showTextColor, setShowTextColor] = useState(false)
  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [selectedColor, setSelectedColor] = useState<string>('')
  const [isCodeMode, setIsCodeMode] = useState(false);

  const handleInsert = () => {
    if (imageUrl.trim()) {
      // console.log(imageUrl)
      // exec("insertImage", imageUrl.trim())
      exec('insertText', `📎 ${imageUrl.trim()}`)
      setImageUrl('')
      setOpen(false)
    }
  }

    const applyCodeBlock = () => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;

        const range = selection.getRangeAt(0);
        const content = range.toString();

        if (!content.trim()) {
            exec("insertHTML", "<code></code>");
        } else {
            const codeHTML = `<code>${content}</code>`;
            exec("insertHTML", codeHTML);
        }
    };

    // toggle code mode visibility
    const handleCodeToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isCodeMode) {
            // turning OFF code mode → show all
            setIsCodeMode(false);
        } else {
            // turning ON code mode → show only code button
            setIsCodeMode(true);
            applyCodeBlock();
        }
    };

  const colors = [
    '#000000',
    '#FF0000',
    '#00FF00',
    '#0000FF',
    '#FFFF00',
    '#FF00FF',
    '#800000',
    '#008000',
    '#000080',
    '#808080',
    '#C0C0C0',
    '#FFFFFF',
    '#FFA500',
    '#800080',
    '#008080',
    '#FFB6C1',
    '#90EE90',
    '#F0E68C',
  ]

  const emojis = [
    '😀',
    '😄',
    '😁',
    '😅',
    '😂',
    '🤣',
    '😊',
    '😍',
    '🥰',
    '😘',
    '🤩',
    '🤔',
    '😏',
    '🙄',
    '😢',
    '😭',
    '😡',
    '🤯',
    '👍',
    '👏',
    '🙌',
    '🤝',
    '🙏',
    '👌',
    '✌️',
    '🤞',
    '👊',
    '❤️',
    '💔',
    '💕',
    '💖',
    '💯',
    '🔥',
    '⭐',
    '🌟',
    '⚡',
    '🌈',
    '🎉',
    '🥳',
    '🍀',
    '☀️',
    '🌙',
    '🌍',
    '📞',
    '💬',
    '✅',
    '❌',
  ]

  const updateActiveFormats = useCallback(() => {
    const formats = new Set<string>()

    try {
      if (document.queryCommandState('bold')) formats.add('bold')
      if (document.queryCommandState('italic')) formats.add('italic')
      if (document.queryCommandState('underline')) formats.add('underline')
      if (document.queryCommandState('strikeThrough'))
        formats.add('strikethrough')
    } catch (e) {
      // Ignore errors in queryCommandState
    }

    setActiveFormats(formats)
  }, [])

  const exec = (cmd: string, value: string = '') => {
    if (disabled || !targetRef?.current) return

    targetRef.current.focus()
    document.execCommand(cmd, false, value)

    // Trigger content change callback
    onContentChange?.()
    updateActiveFormats()
  }

  const removeFormatting = () => {
    if (disabled || !targetRef?.current) return

    targetRef.current.focus()
    targetRef.current.textContent = ''
    setFile([])
    document.execCommand('removeFormat')
    document.execCommand('unlink')

    onContentChange?.()
    updateActiveFormats()
  }

  // ✅ Variable token mapping
const TEMPLATE_VARIABLES: Record<string, string> = {
  contact_id: "{{Contact.id}}",
  contact_name: "{{Contact.name}}",
  email: "{{Contact.email}}",
  phone_number: "{{Contact.phone}}",
}

const OPTIONS = [
  { label: "Contact ID", value: "contact_id" },
  { label: "Contact Name", value: "contact_name" },
  { label: "Email", value: "email" },
  { label: "Phone Number", value: "phone_number" },
]

const [openVariables, setOpenVariables] = useState(false)
const [subject, setSubject] = useState("")

  const handleFileAttachment = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '*/*'
    input.multiple = true

    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files
      if (files) {
        setFile((prev: File[]) => [...prev, ...Array.from(files)])
      }
    }

    input.click()
  }

  // Close pickers on outside click
  useEffect(() => {
    const close = (e: MouseEvent) => {
      // Don't close if clicking on the trigger button
      const target = e.target as Element
      if (!target.closest('[data-popover-trigger]')) {
        setShowEmojiPicker(false)
        setShowTextColor(false)
      }
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])

  return (
    <div className='mt-2 flex w-full items-center justify-between'>
        <div className='flex flex-row flex-wrap items-center gap-2'>
            {/* All toolbar buttons except Code */}
            {!isCodeMode && (
                <>
                    {/* Bold */}
                    <Button
                    variant={activeFormats.has('bold') ? 'default' : 'ghost'}
                    size='icon'
                    disabled={disabled}
                    onClick={(e) => {
                        e.stopPropagation()
                        exec('bold')
                    }}
                    className={
                        activeFormats.has('bold') ? 'bg-blue-100 text-blue-600' : ''
                    }
                    >
                    <img src={BoldIcon} alt='Bold' className='h-4 w-4' />
                    </Button>

                    {/* Italic */}
                    <Button
                    variant={activeFormats.has('italic') ? 'default' : 'ghost'}
                    size='icon'
                    disabled={disabled}
                    onClick={(e) => {
                        e.stopPropagation()
                        exec('italic')
                    }}
                    className={
                        activeFormats.has('italic') ? 'bg-blue-100 text-blue-600' : ''
                    }
                    >
                    <img src={ItalicIcon} alt='Italic' className='h-4 w-4' />
                    </Button>

                    {/* Underline */}
                    <Button
                    variant={activeFormats.has('underline') ? 'default' : 'ghost'}
                    size='icon'
                    disabled={disabled}
                    onClick={(e) => {
                        e.stopPropagation()
                        exec('underline')
                    }}
                    className={
                        activeFormats.has('underline') ? 'bg-blue-100 text-blue-600' : ''
                    }
                    >
                    <img src={UnderlineIcon} alt='Underline' className='h-4 w-4' />
                    </Button>

                    {/* Strike */}
                    <Button
                    variant={activeFormats.has('strikethrough') ? 'default' : 'ghost'}
                    size='icon'
                    disabled={disabled}
                    onClick={(e) => {
                        e.stopPropagation()
                        exec('strikeThrough')
                    }}
                    className={
                        activeFormats.has('strikethrough')
                        ? 'bg-blue-100 text-blue-600'
                        : ''
                    }
                    >
                    <img src={StrikeIcon} alt='Strike' className='h-4 w-4' />
                    </Button>

                    {/* Text Color */}
                    <Popover open={showTextColor} onOpenChange={setShowTextColor}>
                    <PopoverTrigger asChild>
                        <div data-popover-trigger>
                        <Button variant='ghost' size='icon' disabled={disabled}>
                            {selectedColor ? (
                            <div
                                className='h-4 w-4 rounded'
                                style={{ backgroundColor: selectedColor }}
                            />
                            ) : (
                            <img
                                src={TextColorIcon}
                                alt='Text Color'
                                className='h-4 w-4'
                            />
                            )}
                        </Button>
                        </div>
                    </PopoverTrigger>
                    <PopoverContent className='w-48'>
                        <div className='grid grid-cols-6 gap-2 p-2'>
                        {colors.map((c) => (
                            <button
                            key={c}
                            className='h-6 w-6 rounded border border-gray-300 transition-transform hover:scale-110'
                            style={{ backgroundColor: c }}
                            onClick={(e) => {
                                e.stopPropagation()
                                setSelectedColor(c)
                                exec('foreColor', c)
                                setShowTextColor(false)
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
                        <Button variant='ghost' size='icon' disabled={disabled}>
                        <img src={AlignIcon} alt='Align' className='h-4 w-4' />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className='flex flex-col items-start'>
                        <DropdownMenuItem
                        onClick={(e) => {
                            e.stopPropagation()
                            exec('justifyLeft')
                        }}
                        className='cursor-pointer'
                        >
                        <AlignLeftIcon className='mr-2 h-4 w-4' />
                        Align Left
                        </DropdownMenuItem>
                        <DropdownMenuItem
                        onClick={(e) => {
                            e.stopPropagation()
                            exec('justifyCenter')
                        }}
                        className='cursor-pointer'
                        >
                        <AlignCenterIcon className='mr-2 h-4 w-4' />
                        Center
                        </DropdownMenuItem>
                        <DropdownMenuItem
                        onClick={(e) => {
                            e.stopPropagation()
                            exec('justifyRight')
                        }}
                        className='cursor-pointer'
                        >
                        <AlignRightIcon className='mr-2 h-4 w-4' />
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

                    {/* <Dialog open={open} onOpenChange={setOpen}>
                        <DialogContent className='sm:max-w-md'>
                            <DialogHeader>
                            <DialogTitle>Insert Image</DialogTitle>
                            </DialogHeader>
                            <div className='flex flex-col gap-4'>
                            <Input
                                type='url'
                                placeholder='Enter image URL'
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
                            />
                            </div>
                            <DialogFooter>
                            <Button
                                variant='secondary'
                                onClick={(e) => {
                                e.stopPropagation()
                                setOpen(false)
                                }}
                            >
                                Cancel
                            </Button>
                            <Button onClick={handleInsert}>Insert</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog> */}

                    {/* Attach File */}
                    {showAttachmentButton && (
                        <Button
                            variant='ghost'
                            size='icon'
                            disabled={disabled}
                            onClick={(e) => {
                            e.stopPropagation()
                            handleFileAttachment()
                            }}
                        >
                            <img src={AttachIcon} alt='Attach' className='h-4 w-4' />
                        </Button>
                    )}

                    {/* Emoji */}
                    {/* <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                    <PopoverTrigger asChild>
                        <div data-popover-trigger onClick={(e) => e.stopPropagation()}>
                        <Button variant='ghost' size='icon' disabled={disabled}>
                            <img src={SmileIcon} alt='Emoji' className='h-4 w-4' />
                        </Button>
                        </div>
                    </PopoverTrigger>
                    <PopoverContent className='h-[calc(100vh-300px)] w-full overflow-y-scroll'>
                        <div className='grid grid-cols-5 gap-2 p-2'>
                        {emojis.map((emoji) => (
                            <button
                            key={emoji}
                            className='rounded p-2 text-lg transition-colors hover:bg-gray-100'
                            onClick={(e) => {
                                e.stopPropagation()
                                exec('insertText', emoji)
                                // setShowEmojiPicker(false);
                            }}
                            >
                            {emoji}
                            </button>
                        ))}
                        </div>
                    </PopoverContent>
                    </Popover> */}
                </>
            )}

            {/* Code Icon (always visible) */}
            <Button
                variant={isCodeMode ? "default" : "ghost"}
                size="icon"
                disabled={disabled}
                onClick={handleCodeToggle}
                className={isCodeMode ? "bg-blue-100 text-blue-600" : ""}
            >
                <img src={CodeIcon} alt="Code" className="w-4 h-4" />
            </Button>

            {/* Quote */}
            {/* <Button variant="ghost" size="icon" disabled={disabled} onClick={() => exec("formatBlock", "blockquote")}>
                    <img src={QuoteIcon} alt="Quote" className="w-4 h-4" />
                </Button> */}
        </div>

        {!isCodeMode && (
            <div className='flex flex-row flex-wrap items-center gap-2'>
                {/* Variable Selector Trigger */}
                <Popover open={openVariables} onOpenChange={setOpenVariables}>
                    <PopoverTrigger asChild>
                    <Button
                        size="icon"
                        variant="ghost"
                        className="mt-auto"
                    >
                        <Braces className="h-4 w-4" />
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[220px] p-0">
                    <Command>
                        <CommandGroup heading="Basic Attributes">
                            <hr className="pb-2"></hr>
                        {OPTIONS.map((option) => (
                            <CommandItem
                                key={option.value}
                                onSelect={() => {
                                // just append token when clicked
                                const token = TEMPLATE_VARIABLES[option.value]
                                if (token) {
                                    setSubject((prev) => (prev ? prev + " " + token : token))
                                }
                                }}
                                className="cursor-pointer"
                            >
                                <span>{option.label}</span>
                            </CommandItem>
                        ))}
                        </CommandGroup>
                    </Command>
                    </PopoverContent>
                </Popover>
                
                {/* Remove Format */}
                <Button
                    variant='ghost'
                    size='icon'
                    disabled={disabled}
                    onClick={removeFormatting}
                    title='Delete'
                >
                <Trash2 className='h-4 w-4 cursor-pointer hover:text-red-500' />
                </Button>
            </div>
        )}

        {/* Link Dialog */}
        <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
            <DialogContent>
            <DialogHeader>
                <DialogTitle>Insert Link</DialogTitle>
            </DialogHeader>
            <div className='space-y-4'>
                <input
                type='url'
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder='Enter URL (e.g., https://example.com)'
                className='w-full rounded-md border border-gray-300 p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none'
                autoFocus
                />
                <div className='flex justify-end gap-2'>
                <Button
                    variant='secondary'
                    onClick={(e) => {
                    e.stopPropagation()
                    setShowLinkDialog(false)
                    setLinkUrl('')
                    }}
                >
                    Cancel
                </Button>
                <Button
                    onClick={(e) => {
                    e.stopPropagation()
                    if (linkUrl.trim()) {
                        exec('createLink', linkUrl.trim())
                        setLinkUrl('')
                        setShowLinkDialog(false)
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
  )
}
