import React from 'react'
import { useNavigate,useParams } from '@tanstack/react-router'
import {
  IconArrowRightDashed,
  IconChevronRight,
  IconDeviceLaptop,
  IconMoon,
  IconSun,
} from '@tabler/icons-react'
import { useSearch } from '@/context/search-context'
import { useTheme } from '@/context/theme-context'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { getSidebarData } from './layout/data/sidebar-data'
import { ScrollArea } from './ui/scroll-area'


export function CommandMenu() {

  const { identifier } = useParams({ strict: false })
  const sidebarData = getSidebarData(identifier)
  
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()

  // Helper function to parse URL and handle query parameters
  const navigateToUrl = React.useCallback((url: string) => {
    try {
      const [pathname, searchString] = url.split('?')
      
      const navigationOptions: any = {
        to: pathname
      }

      if (searchString) {
        navigationOptions.search = Object.fromEntries(
          new URLSearchParams(searchString)
        )
      }

      navigate(navigationOptions)
    } catch (error) {
      console.error('Navigation error:', error)
      // Fallback to simple navigation with type assertion
      navigate({ to: url as any })
    }
  }, [navigate])

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder='Type a command or search...' />
      <CommandList>
        <ScrollArea type='hover' className='h-72 pr-1'>
          <CommandEmpty>No results found.</CommandEmpty>
          {sidebarData.navGroups.map((group) => (
            <CommandGroup key={group.title} heading={group.title}>
              {group.items.map((navItem, i) => {
                if (navItem.url) {
                  const url = navItem.url; // Extract to variable for type narrowing
                  return (
                    <CommandItem
                      key={`${url}-${i}`}
                      value={navItem.title}
                      onSelect={() => {
                        runCommand(() => navigateToUrl(url))
                      }}
                    >
                      <div className='mr-2 flex h-4 w-4 items-center justify-center'>
                        <IconArrowRightDashed className='text-muted-foreground/80 size-2' />
                      </div>
                      {navItem.title}
                    </CommandItem>
                  )
                }

                return navItem.items?.map((subItem, i) => {
                  const url = subItem.url;
                  if (!url) return null; // Guard against undefined URLs
                  
                  return (
                    <CommandItem
                      key={`${navItem.title}-${url}-${i}`}
                      value={`${navItem.title}-${subItem.title}`}
                      onSelect={() => {
                        runCommand(() => navigateToUrl(url))
                      }}
                    >
                      <div className='mr-2 flex h-4 w-4 items-center justify-center'>
                        <IconArrowRightDashed className='text-muted-foreground/80 size-2' />
                      </div>
                      {navItem.title} <IconChevronRight /> {subItem.title}
                    </CommandItem>
                  )
                })
              })}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading='Theme'>
            <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
              <IconSun /> <span>Light</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
              <IconMoon className='scale-90' />
              <span>Dark</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('system'))}>
              <IconDeviceLaptop />
              <span>System</span>
            </CommandItem>
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}