import { ReactNode } from 'react'
import React from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarGroupLabel,
  // SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { Badge } from '../ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import './nav-grp.css'
import { NavCollapsible, NavItem, NavLink, type NavGroup } from './types'
import { useIsMobile } from '@/hooks/use-mobile'

export function NavGroup({ items, title }: NavGroup) {
  const { state } = useSidebar()
  const href = useLocation({ select: (location) => location.href })
  return (
    <SidebarGroup>
      <SidebarGroupLabel className='text-[#B6B6B6]'>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          const key = `${item.title}-${item.url}`

          if (!item.items)
            return <SidebarMenuLink key={key} item={item} href={href} />

          if (state === 'collapsed')
            return (
              <SidebarMenuCollapsedDropdown key={key} item={item} href={href} />
            )

          return <SidebarMenuCollapsible key={key} item={item} href={href} />
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

const NavBadge = ({ children }: { children: ReactNode }) => (
  <Badge className='rounded-full px-1 py-0 text-xs'>{children}</Badge>
)

const SidebarMenuLink = ({ item, href }: { item: NavLink; href: string }) => {
  const { setOpenMobile } = useSidebar()
  console.log("Item:", item.title)
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={checkIsActive(href, item)}
        tooltip={item.title}
      >
        <Link
          target={`${item.title === 'Survey' || item.title === 'Tickets' || item.title === 'Arches Timely' || item.title === 'Sites' || item.title === 'Spendio' ? '_blank' : '_self'}`}
          to={item.url}
          onClick={() => setOpenMobile(false)}
          // className={`${
          //   checkIsActive(href, item)
          //     ? 'active-btn-left'
          //     : 'm-0 rounded-none border-l-4 border-transparent py-5 hover:border-l-4 hover:border-[var(--crm-btn-color)] hover:bg-[#EEF0FE] hover:text-[var(--crm-btn-hover)]'
          // }`}
          className={`m-0 rounded-md border-l-4 border-transparent py-5 hover:bg-white ${item.title === 'Product Hub' ? 'pl-2' : ''}`}
        >
          {item.icon && <item.icon />}
          <span className='text-black py-4'>
            {item.title}
          </span>
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
        </Link>
        {/* <Link
          to={item.url}
          onClick={() => setOpenMobile(false)}
          className="m-0 rounded-none group p-4 flex items-center gap-2"
        >
          {item.icon && <item.icon className="text-gray-500 group-hover:text-[var(--crm-btn-color)]" />}
          <span className="text-muted-foreground group-hover:text-[var(--crm-btn-color)]">
            {item.title}
          </span>
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
        </Link> */}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

// const SidebarMenuCollapsible = ({
//   item,
//   href,
// }: {
//   item: NavCollapsible
//   href: string
// }) => {
//   const { setOpenMobile } = useSidebar()
//   return (
//     <Collapsible
//       asChild
//       defaultOpen={checkIsActive(href, item, true)}
//       className='group/collapsible'
//     >
//       <SidebarMenuItem>
//         <CollapsibleTrigger asChild>
//           <SidebarMenuButton tooltip={item.title}>
//             {item.icon && <item.icon />}
//             <span className='text-muted-foreground'>{item.title}</span>
//             {item.badge && <NavBadge>{item.badge}</NavBadge>}
//             <ChevronRight className='ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
//           </SidebarMenuButton>
//         </CollapsibleTrigger>
//         <CollapsibleContent className='CollapsibleContent'>
//           <SidebarMenuSub>
//             {item.items.map((subItem) => (
//               <SidebarMenuSubItem key={subItem.title}>
//                 <SidebarMenuSubButton
//                   asChild
//                   isActive={checkIsActive(href, subItem)}
//                 >
//                   <Link to={subItem.url} onClick={() => setOpenMobile(false)}>
//                     {subItem.icon && <subItem.icon />}
//                     <span className='text-muted-foreground'>{subItem.title}</span>
//                     {subItem.badge && <NavBadge>{subItem.badge}</NavBadge>}
//                   </Link>
//                 </SidebarMenuSubButton>
//               </SidebarMenuSubItem>
//             ))}
//           </SidebarMenuSub>
//         </CollapsibleContent>
//       </SidebarMenuItem>
//     </Collapsible>
//   )
// }

const SidebarMenuCollapsible = ({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) => {
  const { setOpenMobile } = useSidebar()
  const ref = React.useRef<HTMLLIElement>(null)
  const [open, setOpen] = React.useState(false)
  React.useEffect(() => {
    if (open && ref.current) {
      const timeout = setTimeout(() => {
        ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 150) // match collapsible animation
      return () => clearTimeout(timeout)
    }
  }, [open])
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <SidebarMenuItem ref={ref}>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title} className=''>
            {item.icon && <item.icon className="ml-1" />}
            <span className='text-black'>{item.title}</span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
            <ChevronRight className='ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent className='CollapsibleContent'>
          <SidebarMenuSub>
            {item.items.map((subItem) => (
              <SidebarMenuSubItem key={subItem.title}>
                <SidebarMenuSubButton
                  asChild
                  isActive={checkIsActive(href, subItem)}
                >
                  <Link to={subItem.url} onClick={() => setOpenMobile(false)}

                    target={`${subItem.title === 'Report a Bug' ? '_blank' : '_self'}`}
                  >
                    {subItem.icon && <subItem.icon />}
                    <span className='text-black'>
                      {subItem.title}
                    </span>
                    {subItem.badge && <NavBadge>{subItem.badge}</NavBadge>}
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

const SidebarMenuCollapsedDropdown = ({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) => {
  const { state } = useSidebar()
  const isMobile = useIsMobile()

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild className='rounded-none flex items-center gap-2'>
          <SidebarMenuButton
            tooltip={item.title}
            isActive={checkIsActive(href, item)}
            className='ml-0 rounded-none border-l-4 border-transparent py-5 hover:border-l-4'
          >
            {item.icon && <item.icon />}
            {(state === 'expanded' || isMobile) && <span className='text-black'>{item.title}</span>}
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
            <ChevronRight className='ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' sideOffset={4}>
          <DropdownMenuLabel>
            {item.title} {item.badge ? `(${item.badge})` : ''}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {item.items.map((sub) => (
            <DropdownMenuItem key={`${sub.title}-${sub.url}`} asChild>
              <Link
                to={sub.url}
                className={`${checkIsActive(href, sub) ? 'bg-secondary' : ''} cursor-pointer`}
              >
                {sub.icon && <sub.icon />}
                <span className='max-w-52 text-wrap'>{sub.title}</span>
                {sub.badge && (
                  <span className='ml-auto text-xs'>{sub.badge}</span>
                )}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function checkIsActive(href: string, item: NavItem, mainNav = false) {
  href.split('/')[2] === item.url?.split('/')[2] ? mainNav = true : mainNav = false
  return (
    href === item.url || // /endpint?search=param
    href.split('?')[0] === item.url || // endpoint
    !!item?.items?.filter((i) => i.url === href).length || // if child nav is active
    (mainNav &&
      href.split('/')[1] !== '' &&
      href.split('/')[1] === item?.url?.split('/')[1])
  )
}
