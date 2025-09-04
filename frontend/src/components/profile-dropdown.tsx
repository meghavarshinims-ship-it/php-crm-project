import { toast } from 'sonner'
import { useNavigate } from '@tanstack/react-router'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  LogOut,
  ChevronDown
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Badge } from '@/components/ui/badge'
import { useParams } from '@tanstack/react-router'

export function ProfileDropdown() {
  const { identifier } = useParams({ strict: false })
  const { user, company, logout } = useAuth()
  // const { role } = user as any
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()

      // Navigate to sign-in page
      navigate({ to: `/${identifier}/sign-in` })

    } catch (error) {
      console.error('Logout error:', error)
      toast.error('Logout failed', {
        description: 'There was an error signing you out. Please try again.',
        duration: 3000,
      })
    }
  }

  // If user is null, don't render the dropdown
  if (!user) {
    return null
  }

  const handleProfile = async () => {
    console.log("Navigating to profile page...", identifier);

    try {
      navigate({ to: `/${identifier}/my-profile` })

    } catch (error) {
      console.error('Profile error:', error)
    }
  }
  if (!user) {
    return null
  }
  // console.log("Rendering ProfileDropdown for user:", user);
  // console.log("Rendering ProfileDropdown for role:", role);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' className='flex items-center gap-2 px-3 py-2 h-auto'>
          <Avatar className='h-8 w-8'>
            <AvatarImage src='/avatars/01.png' alt={user.name || 'User'} />
            <AvatarFallback>
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium">{user.name}</span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-56' align='end' forceMount>
        <DropdownMenuLabel className='font-normal'>
          <div className='flex flex-col space-y-1'>
            <p className='text-sm leading-none font-medium'>{user.name}</p>
            <p className='text-muted-foreground text-xs leading-none'>
              {user.email}
            </p>
            <div className="flex items-center gap-1 mt-1">
              {user.role && (
                <Badge variant="secondary" className="text-xs px-1 py-0">
                  {user?.role?.name}
                </Badge>
              )}
              {company && (
                <span className="text-xs text-muted-foreground">
                  @ {company.name}
                </span>
              )}
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuGroup>
          {/* Commented out menu items */}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {user?.role?.name === 'Employee' && (
          <>
            <DropdownMenuItem
              onClick={handleProfile}
              className="text-dark-600 focus:text-dark-600 focus:bg-gray-50"
            >
              My Profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>

        )

        }
        <DropdownMenuItem
          onClick={handleLogout}
          className="text-red-600 focus:text-red-600 focus:bg-red-50"
        >
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}