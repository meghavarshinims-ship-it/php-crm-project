import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { RotateCcw, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface RouteInsightCardProps {
  insight: string | null
  onReOptimize: () => void
}

export function RouteInsightCard({ insight, onReOptimize }: RouteInsightCardProps) {
  const { t } = useTranslation()
  if (!insight) return null

  return (
    <Card className='mb-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg rounded-xl overflow-hidden relative'>
      {/* Decorative gradient overlay */}
      <div className='absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/5 to-transparent rounded-bl-full -z-0'></div>
      
      <CardHeader className='pb-3 relative z-10'>
        <CardTitle className='text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5'>
          <div className='h-6 w-6 rounded-lg bg-primary/10 flex items-center justify-center'>
            <Sparkles className='h-3.5 w-3.5 text-primary' />
          </div>
          <span>{t("route_planner.smart_schedule")}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-4 relative z-10'>
        <div className='flex items-start gap-2'>
          <div className='h-1.5 w-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0'></div>
          <p className='text-sm text-slate-700 dark:text-slate-300 leading-relaxed flex-1'>{insight}</p>
        </div>
        <button
          onClick={onReOptimize}
          className='flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-all duration-200 group px-3 py-2 rounded-lg hover:bg-primary/5 w-fit'
        >
          <div className='h-6 w-6 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors'>
            <RotateCcw className='h-3.5 w-3.5 group-hover:rotate-180 transition-transform duration-500' />
          </div>
          <span>{t("route_planner.re_optimize")}</span>
        </button>
      </CardContent>
    </Card>
  )
}

