import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useTranslation } from 'react-i18next'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function SearchBar({
  value,
  onChange,
  placeholder,
}: SearchBarProps) {
  const { t } = useTranslation()
  return (
    <div className='relative group'>
      <Search className='absolute left-3 sm:left-4 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors' />
      <Input
        type='text'
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || t('route_planner.search_placeholder')}
        className='pl-10 sm:pl-11 pr-3 sm:pr-4 h-10 sm:h-11 border-2 border-slate-200 dark:border-slate-700 focus:border-primary focus:ring-2 focus:ring-primary/20 bg-white dark:bg-slate-800 rounded-xl text-sm font-medium placeholder:text-slate-400 transition-all duration-200 shadow-sm hover:shadow-md'
      />
    </div>
  )
}

