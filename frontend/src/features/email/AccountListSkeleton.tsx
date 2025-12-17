import { Skeleton } from "@/components/ui/skeleton";

export function AccountListSkeleton() {
    return (
        <div className="w-[340px] bg-white rounded-xl shadow-lg border overflow-hidden">
            {/* Account rows */}
            {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                    <Skeleton className="h-9 w-9 rounded-full" />

                    <div className="flex-1 space-y-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-44" />
                    </div>

                    <Skeleton className="h-4 w-10" />
                </div>
            ))}

            {/* Footer */}
            <div className="border-t">
                <Skeleton className="h-10 w-full rounded-none" />
                <Skeleton className="h-10 w-full rounded-none" />
            </div>
        </div>
    );
}
