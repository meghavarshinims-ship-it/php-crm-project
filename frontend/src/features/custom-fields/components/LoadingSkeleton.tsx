// src/features/custom-fields/components/LoadingSkeleton.tsx
import { Skeleton } from '@/components/ui/skeleton';

export function TableLoadingSkeleton() {
    return (
        <div className="space-y-4">
            {/* Table Header */}
            <div className="rounded-md border">
                <div className="h-[50px] bg-[#F3F4F8] px-4 flex items-center gap-4">
                    <Skeleton className="h-4 w-[150px]" />
                    <Skeleton className="h-4 w-[100px]" />
                    <Skeleton className="h-4 w-[120px]" />
                    <Skeleton className="h-4 w-[200px]" />
                    <Skeleton className="h-4 w-[100px]" />
                </div>

                {/* Table Rows */}
                {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-[50px] px-4 flex items-center gap-4 border-t">
                        <Skeleton className="h-4 w-[150px]" />
                        <Skeleton className="h-4 w-[100px]" />
                        <Skeleton className="h-4 w-[120px]" />
                        <Skeleton className="h-4 w-[200px]" />
                        <Skeleton className="h-4 w-[100px]" />
                    </div>
                ))}
            </div>

            {/* Pagination Skeleton */}
            <div className="flex items-center justify-between px-4">
                <div className="flex gap-2">
                    <Skeleton className="h-10 w-24" />
                    <Skeleton className="h-10 w-10" />
                    <Skeleton className="h-10 w-10" />
                    <Skeleton className="h-10 w-10" />
                    <Skeleton className="h-10 w-24" />
                </div>
                <Skeleton className="h-4 w-[200px]" />
            </div>
        </div>
    );
}

export function DialogLoadingSkeleton() {
    return (
        <div className="space-y-4 p-6">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <div className="space-y-3 mt-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
            <div className="flex justify-end gap-2 mt-6">
                <Skeleton className="h-10 w-20" />
                <Skeleton className="h-10 w-20" />
            </div>
        </div>
    );
}