import React from 'react'
import { cn } from '@/lib/utils'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger, useSidebar } from '../ui/sidebar'
import { useIsMobile } from '@/hooks/use-mobile'
// import { SidebarTrigger } from '@/components/ui/sidebar'

interface HeaderProps extends React.HTMLAttributes<HTMLElement> {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
  hideSidebar?: boolean
}

export const Header = ({
  className,
  fixed,
  children,
  hideSidebar = false,
  ...props
}: HeaderProps) => {
  const [offset, setOffset] = React.useState(0)

  React.useEffect(() => {
    const onScroll = () => {
      setOffset(document.body.scrollTop || document.documentElement.scrollTop)
    }

    // Add scroll listener to the body
    document.addEventListener('scroll', onScroll, { passive: true })

    // Clean up the event listener on unmount
    return () => document.removeEventListener('scroll', onScroll)
  }, [])
  const { state } = useSidebar()
  const ismobile = useIsMobile()

  return (
    <header
      className={cn(
        'flex h-16 items-center gap-3 p-4 sm:gap-4 headerShadow rounded-none',
        fixed && 'header-fixed peer/header fixed z-50 w-[inherit] rounded-md',
        offset > 10 && fixed ? 'shadow-sm' : 'shadow-sm',
        className
      )}
      {...props}
    >
      {!hideSidebar && (
        <>
          {(state === "collapsed" || ismobile) && <SidebarTrigger variant='outline' className='scale-125 sm:scale-100' />}
          {state === "collapsed" && <Separator orientation='vertical' className='h-6' />}
        </>
      )}
      {children}
    </header>
  )
}

Header.displayName = 'Header'
