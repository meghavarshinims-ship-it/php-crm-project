const CommonLoader = ({ message }: { message?: string }) => {
    return (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-[10000] flex flex-col items-center justify-center p-6">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
            <p className="mt-4 text-gray-700 text-sm font-medium text-center max-w-sm leading-relaxed">{message}</p>
        </div>
    )
}

export default CommonLoader