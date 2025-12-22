// EmailRowSkeleton.tsx
export default function EmailRowSkeleton() {
    return (
        <div className="p-2 mb-2 border rounded-lg bg-white animate-pulse">
            {/* Header */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-gray-200" />
                    <div className="h-3 w-32 bg-gray-200 rounded" />
                </div>
                <div className="h-3 w-12 bg-gray-200 rounded" />
            </div>

            {/* Subject */}
            <div className="h-4 w-3/4 bg-gray-200 rounded mb-2" />

            {/* Body preview */}
            <div className="space-y-1">
                <div className="h-3 w-full bg-gray-200 rounded" />
                <div className="h-3 w-5/6 bg-gray-200 rounded" />
            </div>
        </div>
    );
}
