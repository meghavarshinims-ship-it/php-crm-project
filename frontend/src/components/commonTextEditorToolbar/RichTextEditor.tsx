import React, { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  Trash2,
} from 'lucide-react'
import AttachIcon from '@/assets/attachmentSymbol.svg'
import BoldIcon from '@/assets/boldSymbol.svg'
import TextColorIcon from '@/assets/colorPickerSymbol.svg'
import LinkIcon from '@/assets/linkSymbol.svg'
import SmileIcon from '@/assets/emojiSymbol.svg'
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
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip'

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
  const { t } = useTranslation()
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showLinkDialog, setShowLinkDialog] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkDisplayText, setLinkDisplayText] = useState('')
  const [showTextColor, setShowTextColor] = useState(false)
  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [selectedColor, setSelectedColor] = useState<string>('')
  const [savedSelection, setSavedSelection] = useState<Range | null>(null)
  const [showAlignment, setShowAlignment] = useState(false)

  const handleInsert = () => {
    if (imageUrl.trim()) {
      exec('insertText', `🔎 ${imageUrl.trim()}`)
      setImageUrl('')
      setOpen(false)
    }
  }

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
    '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🥰',
    '😘', '😎', '🤩', '🤔', '😐', '🙄', '😢', '😭', '😡', '🤯',
    '👍', '👎', '👏', '🙌', '🤝', '🙏', '👌', '✌️', '🤞', '👊',
    '❤️', '💔', '💕', '💖', '💯', '🔥', '⭐', '🌟', '⚡', '🌈',
    '🎉', '🥳', '🍀', '☀️', '🌙', '🌍', '📞', '💬', '✅', '❌'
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

  const normalizeUrl = (rawUrl: string) => {
    const trimmed = rawUrl.trim()
    if (!trimmed) return ''
    if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
      return trimmed
    }
    return `https://${trimmed}`
  }

  const insertLink = (url: string, displayText: string) => {
    if (!targetRef?.current) return

    targetRef.current.focus()

    // Restore selection if saved and validate it's within targetRef
    if (savedSelection) {
      const selection = window.getSelection()

      // Check if the saved selection is within the targetRef
      const isWithinEditor = targetRef.current.contains(savedSelection.commonAncestorContainer)

      if (isWithinEditor) {
        selection?.removeAllRanges()
        selection?.addRange(savedSelection)
      } else {
        // If selection is not within editor, create a new range at the end
        const newRange = document.createRange()
        newRange.selectNodeContents(targetRef.current)
        newRange.collapse(false) // Collapse to end
        selection?.removeAllRanges()
        selection?.addRange(newRange)
      }
    }

    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)

      // Double-check that the current range is within the editor
      if (!targetRef.current.contains(range.commonAncestorContainer)) {
        // Create a new range at the end of the editor
        const newRange = document.createRange()
        newRange.selectNodeContents(targetRef.current)
        newRange.collapse(false)
        selection.removeAllRanges()
        selection.addRange(newRange)
      }

      const currentRange = selection.getRangeAt(0)

      // Create the link element
      const link = document.createElement('a')
      const finalUrl = normalizeUrl(url)
      link.href = finalUrl
      link.title = finalUrl
      link.textContent = displayText || url
      link.style.color = '#0066cc'
      link.style.textDecoration = 'underline'
      link.target = '_blank'
      link.rel = 'noopener noreferrer'

      // Delete current selection and insert the link
      currentRange.deleteContents()
      currentRange.insertNode(link)

      // Add a space after the link
      const space = document.createTextNode('\u00A0')
      currentRange.setStartAfter(link)
      currentRange.insertNode(space)
      currentRange.setStartAfter(space)
      currentRange.setEndAfter(space)
      selection.removeAllRanges()
      selection.addRange(currentRange)
    }

    onContentChange?.()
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

  // Handle paste event with auto-link detection
  const handlePaste = useCallback((e: ClipboardEvent) => {
    if (disabled || !targetRef?.current) return

    e.preventDefault()
    const text = e.clipboardData?.getData('text/plain') || ''

    // URL detection regex
    const urlRegex = /^https?:\/\/.+/
    const isUrl = urlRegex.test(text.trim())

    if (isUrl) {
      // Auto-convert to link
      const selection = window.getSelection()
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0)

        const link = document.createElement('a')
        const finalUrl = normalizeUrl(text.trim())
        link.href = finalUrl
        link.title = finalUrl
        link.textContent = text.trim()
        link.style.color = '#0066cc'
        link.style.textDecoration = 'underline'
        link.target = '_blank'
        link.rel = 'noopener noreferrer'

        range.deleteContents()
        range.insertNode(link)

        // Add a space after the link
        const space = document.createTextNode('\u00A0')
        range.setStartAfter(link)
        range.insertNode(space)
        range.setStartAfter(space)
        range.setEndAfter(space)
        selection.removeAllRanges()
        selection.addRange(range)

        onContentChange?.()
      }
    } else {
      // Insert as plain text
      document.execCommand('insertText', false, text)
      onContentChange?.()
    }
  }, [disabled, targetRef, onContentChange])

  // Handle Ctrl+Click to open links
  const handleClick = useCallback((e: MouseEvent) => {
    if (!targetRef?.current) return

    const target = e.target as HTMLElement

    // Check if clicked element is a link or inside a link
    const link = target.closest('a')

    if (link && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      const href = link.getAttribute('href')
      if (href) {
        window.open(href, '_blank', 'noopener,noreferrer')
      }
    }
  }, [targetRef])

  // Attach event listeners
  useEffect(() => {
    const editor = targetRef?.current
    if (!editor) return

    editor.addEventListener('paste', handlePaste as any)
    editor.addEventListener('click', handleClick as any)

    return () => {
      editor.removeEventListener('paste', handlePaste as any)
      editor.removeEventListener('click', handleClick as any)
    }
  }, [targetRef, handlePaste, handleClick])

  // Close pickers on outside click
  useEffect(() => {
    const close = (e: MouseEvent) => {
      const target = e.target as Element
      if (!target.closest('[data-popover-trigger]')) {
        setShowEmojiPicker(false)
        setShowTextColor(false)
      }
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])

  const handleLinkButtonClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)
      const isWithinEditor = !!targetRef.current && targetRef.current.contains(range.commonAncestorContainer)

      if (isWithinEditor) {
        setSavedSelection(range.cloneRange())

        const node =
          range.startContainer instanceof HTMLElement
            ? range.startContainer
            : range.startContainer.parentElement
        const linkEl = node?.closest?.('a') ?? null

        if (linkEl) {
          setLinkDisplayText(linkEl.textContent || '')
          setLinkUrl(linkEl.getAttribute('href') || '')
        } else {
          const selectedText = selection.toString()
          setLinkDisplayText(selectedText || '')
          if (!selectedText) {
            setLinkUrl('')
          }
        }
      } else {
        setSavedSelection(null)
        setLinkDisplayText('')
        setLinkUrl('')
      }
    } else {
      setSavedSelection(null)
      setLinkDisplayText('')
      setLinkUrl('')
    }

    setShowLinkDialog(true)
  }

  const handleInsertLink = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (linkUrl.trim()) {
      insertLink(linkUrl.trim(), linkDisplayText.trim())
      setLinkUrl('')
      setLinkDisplayText('')
      setShowLinkDialog(false)
    }
  }

  return (
    <TooltipProvider>
      <div className='mt-2 flex w-full items-center justify-between'>
        <div className='flex flex-row flex-wrap items-center gap-1'>
          {/* Bold */}
          <Tooltip>
            <TooltipTrigger asChild>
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
            </TooltipTrigger>
            <TooltipContent>
              <p>{t('richTextEditor.bold')}</p>
            </TooltipContent>
          </Tooltip>

          {/* Italic */}
          <Tooltip>
            <TooltipTrigger asChild>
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
            </TooltipTrigger>
            <TooltipContent>
              <p>{t('richTextEditor.italic')}</p>
            </TooltipContent>
          </Tooltip>

          {/* Underline */}
          <Tooltip>
            <TooltipTrigger asChild>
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
            </TooltipTrigger>
            <TooltipContent>
              <p>{t('richTextEditor.underline')}</p>
            </TooltipContent>
          </Tooltip>

          {/* Strike */}
          <Tooltip>
            <TooltipTrigger asChild>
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
            </TooltipTrigger>
            <TooltipContent>
              <p>{t('richTextEditor.strikethrough')}</p>
            </TooltipContent>
          </Tooltip>

          {/* Text Color */}
          <Popover open={showTextColor} onOpenChange={setShowTextColor}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <div data-popover-trigger>
                    <Button variant='ghost' size='icon' disabled={disabled} onClick={(e) => {
                      e.stopPropagation()
                      setShowTextColor(!showTextColor)
                    }}>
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
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('richTextEditor.textColor')}</p>
              </TooltipContent>
            </Tooltip>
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
          <Popover open={showAlignment} onOpenChange={setShowAlignment}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" disabled={disabled} onClick={(e) => {
                    e.stopPropagation();
                    setShowAlignment(!showAlignment)
                  }}>
                    <img src={AlignIcon} alt="Align" className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('richTextEditor.textAlignment')}</p>
              </TooltipContent>
            </Tooltip>

            <PopoverContent className="flex flex-col items-start p-2 w-40">
              <button
                className="flex items-center w-full px-2 py-1.5 text-sm hover:bg-accent rounded cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  exec("justifyLeft")
                }}
              >
                <AlignLeftIcon className="mr-2 h-4 w-4" />
                {t('richTextEditor.alignLeft')}
              </button>

              <button
                className="flex items-center w-full px-2 py-1.5 text-sm hover:bg-accent rounded cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  exec("justifyCenter")
                }}
              >
                <AlignCenterIcon className="mr-2 h-4 w-4" />
                {t('richTextEditor.center')}
              </button>

              <button
                className="flex items-center w-full px-2 py-1.5 text-sm hover:bg-accent rounded cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  exec("justifyRight")
                }}
              >
                <AlignRightIcon className="mr-2 h-4 w-4" />
                {t('richTextEditor.alignRight')}
              </button>
            </PopoverContent>
          </Popover>


          {/* Link */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={disabled}
                onMouseDown={handleLinkButtonClick}
                onClick={(e) => e.preventDefault()}
              >
                <img src={LinkIcon} alt="Link" className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{t('richTextEditor.insertLink')}</p>
            </TooltipContent>
          </Tooltip>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className='sm:max-w-md'>
              <DialogHeader>
                <DialogTitle>{t('richTextEditor.insertImage')}</DialogTitle>
              </DialogHeader>
              <div className='flex flex-col gap-4'>
                <Input
                  type='url'
                  placeholder={t('richTextEditor.enterImageUrl')}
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
                  {t('common.cancel')}
                </Button>
                <Button onClick={handleInsert}>{t('richTextEditor.insert')}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Attach File */}
          {showAttachmentButton && (
            <Tooltip>
              <TooltipTrigger asChild>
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
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('richTextEditor.attachFile')}</p>
              </TooltipContent>
            </Tooltip>
          )}

          {/* Emoji */}
          <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <div data-popover-trigger onClick={(e) => e.stopPropagation()}>
                    <Button variant='ghost' size='icon' disabled={disabled}>
                      <img src={SmileIcon} alt='Emoji' className='h-4 w-4' />
                    </Button>
                  </div>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('richTextEditor.insertEmoji')}</p>
              </TooltipContent>
            </Tooltip>
            <PopoverContent className='max-h-[345px] overflow-y-scroll w-full'>
              <div className='grid grid-cols-5 gap-2 p-2'>
                {emojis.map((emoji) => (
                  <button
                    key={emoji}
                    className='rounded p-2 text-lg transition-colors hover:bg-gray-100'
                    onClick={(e) => {
                      e.stopPropagation()
                      exec('insertText', emoji)
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div>
          {/* Remove Format */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant='ghost'
                size='icon'
                disabled={disabled}
                onClick={removeFormatting}
              >
                <Trash2 className='h-4 w-4 cursor-pointer hover:text-red-500' />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{t('richTextEditor.clearAllContent')}</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Enhanced Link Dialog */}
        <Dialog
          open={showLinkDialog}
          onOpenChange={(isOpen) => {
            setShowLinkDialog(isOpen);

            // when dialog is closing, reset fields
            if (!isOpen) {
              setLinkUrl('');
              setLinkDisplayText('');
            }
          }}
        >
          <DialogContent className='bg-white'>
            <DialogHeader>
              <DialogTitle>{t('richTextEditor.insertLink')}</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('richTextEditor.displayAs')}
                </label>
                <Input
                  type="text"
                  value={linkDisplayText}
                  onChange={(e) => setLinkDisplayText(e.target.value)}
                  placeholder={t('richTextEditor.textToDisplay')}
                  className="w-full rounded-md border p-3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('richTextEditor.webAddress')}
                </label>
                <Input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-md border p-3"
                  autoFocus
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowLinkDialog(false)
                    setLinkUrl('')
                    setLinkDisplayText('')
                  }}
                >
                  {t('common.cancel')}
                </Button>

                <Button onClick={handleInsertLink} disabled={!linkUrl.trim()}>
                  {t('richTextEditor.insert')}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </TooltipProvider >
  )
}