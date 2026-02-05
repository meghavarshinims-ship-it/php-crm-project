import React, { useEffect, useRef } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
// import { listTeamMembers } from '@/features/calendar/api/list-team-members'
import { listTeamMembersDropdown } from '@/features/calendar/api/list-team-members'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { useTranslation } from 'react-i18next'

// Types
interface User {
  id: string | number
  name: string
  calendar_appointments_count?: number
}

interface UserListProps {
  selectedUsers: string[]
  onUserToggle: (userId: string) => void
  searchQuery?: string
}

export const ScrollableUserList: React.FC<UserListProps> = ({
  selectedUsers,
  onUserToggle,
  searchQuery = '',
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const observerTarget = useRef<HTMLDivElement>(null)
  const { i18n } = useTranslation()
  const debouncedSearchQuery = useDebounce(searchQuery, 300)

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useInfiniteQuery({
    queryKey: ['teamMembers', debouncedSearchQuery, i18n.language],
    queryFn: ({ pageParam = 1 }) =>
      listTeamMembersDropdown({
        page: pageParam,
        limit: 20,
        is_active: 1,
        name: debouncedSearchQuery,
        lang: i18n.language,
        appointment_count: true,
      }),
    getNextPageParam: (lastPage) => {
      const { current_page, last_page } = lastPage.meta
      return current_page < last_page ? current_page + 1 : undefined
    },
    initialPageParam: 1,
  })

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      {
        root: scrollContainerRef.current,
        threshold: 0.1,
        rootMargin: '20px'
      }
    )

    const currentTarget = observerTarget.current
    if (currentTarget) {
      observer.observe(currentTarget)
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget)
      }
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  // Deduplicate users across pages
  const allUsers = React.useMemo(() => {
    if (!data?.pages) return []

    const userMap = new Map<string, User>()
    data.pages.forEach((page: any) => {
      page.data.forEach((user: User) => {
        const userId = user.id?.toString()
        if (!userMap.has(userId)) {
          userMap.set(userId, user)
        }
      })
    })

    return Array.from(userMap.values())
  }, [data])

  if (isLoading) {
    return (
      <div className='flex h-64 items-center justify-center'>
        <Loader2 className='h-6 w-6 animate-spin text-blue-600' />
      </div>
    )
  }

  if (isError) {
    return (
      <div className='flex h-64 items-center justify-center text-red-600'>
        Error loading users. Please try again.
      </div>
    )
  }

  return (
    <div
      ref={scrollContainerRef}
      className='overflow-y-auto rounded-lg bg-white py-2 md:max-h-[calc(100vh-475px)] max-h-[calc(100vh-400px)]'
      style={{ scrollBehavior: 'smooth' }}
    >
      <div className='space-y-3'>
        {allUsers.map((user) => {
          const userId = user.id?.toString()
          return (
            <div key={userId} className='flex items-center space-x-3'>
              <Checkbox
                id={userId}
                checked={selectedUsers.includes(userId)}
                onCheckedChange={() => onUserToggle(userId)}
              />
              <label
                htmlFor={userId}
                className='font-regular flex-1 cursor-pointer text-sm text-[#111322]'
              >
                {user.name}
              </label>

              <div className='text-xs text-[#111322] bg-[#F5F5F5] px-2 py-1 rounded-sm'>
                {user.calendar_appointments_count}
              </div>
            </div>
          )
        })}

        {/* Loading indicator for next page */}
        {isFetchingNextPage && (
          <div className='flex justify-center py-4'>
            <Loader2 className='h-5 w-5 animate-spin text-blue-600' />
          </div>
        )}

        {/* Intersection observer target */}
        <div ref={observerTarget} className='h-4' />

        {/* End of list message */}
        {/* {!hasNextPage && allUsers.length > 0 && (
          <div className='py-4 text-center text-sm text-gray-500'>
            No more users to load
          </div>
        )} */}

        {/* Empty state */}
        {allUsers.length === 0 && !isLoading && (
          <div className='py-8 text-center text-sm text-gray-500'>
            No users found
          </div>
        )}
      </div>
    </div>
  )
}
