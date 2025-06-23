import React from 'react'
import { cn } from '@/lib/utils'

interface SvgIconWrapperProps {
  src: string
  className?: string
  size?: number
  alt?: string
}

export const SvgIconWrapper: React.FC<SvgIconWrapperProps> = ({
  src,
  className,
  size = 20,
  alt = 'Icon',
}) => {
  return (
    <img
      src={src}
      alt={alt}
      className={cn('flex-shrink-0', className)}
      style={{ width: size, height: size }}
    />
  )
}