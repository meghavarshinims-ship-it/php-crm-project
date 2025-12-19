import React, { useEffect, useRef } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { listTeamMembers } from '../calendar/api/list-team-members'
import { useDebounce } from '../media-storage/hooks/useDebounce'
import { useTranslation } from 'react-i18next'

// Types
interface User {
  id: string | number
  first_name: string
  last_name: string
}

interface UserListProps {
  selectedUsers: string[]
  onUserToggle: (userId: string) => void
  searchQuery?: string
}

// Checkbox component (replace with your UI library's checkbox)
const Checkbox = ({ id, checked, onCheckedChange }: any) => (
  <input
    type='checkbox'
    id={id}
    checked={checked}
    onChange={(e) => onCheckedChange(e.target.checked)}
    className='h-4 w-4 rounded border-gray-300'
  />
)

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
    queryKey: ['teamMembers', searchQuery, i18n.language],
    queryFn: ({ pageParam = 1 }) =>
      listTeamMembers({
        page: pageParam,
        limit: 20,
        name: debouncedSearchQuery,
        lang: i18n.language,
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
      { threshold: 0.1 }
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
    data.pages.forEach((page) => {
      page.data.forEach((user) => {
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
      className='h-[450px] overflow-y-auto rounded-lg border border-gray-200 bg-white p-4'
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
                className='flex-1 cursor-pointer text-sm leading-none font-medium'
              >
                {user.first_name} {user.last_name}
              </label>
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
