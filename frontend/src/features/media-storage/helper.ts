/**
 * Get file type label based on mimetype or extension
 */
export function getFileType(
  mimetypeOrExt?: string
): 'Image' | 'Video' | 'Audio' | 'Document' {
  if (!mimetypeOrExt) return 'Document'

  const lower = mimetypeOrExt.toLowerCase()

  // Handle standard mimetypes
  if (lower.startsWith('image/')) return 'Image'
  if (lower.startsWith('video/')) return 'Video'
  if (lower.startsWith('audio/')) return 'Audio'

  // Handle raw extensions (png, jpg, mp4, mp3, pdf, etc.)
  if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(lower)) {
    return 'Image'
  }
  if (['mp4', 'mkv', 'mov', 'avi', 'webm'].includes(lower)) {
    return 'Video'
  }
  if (['mp3', 'wav', 'ogg', 'aac', 'flac'].includes(lower)) {
    return 'Audio'
  }

  return 'Document'
}
