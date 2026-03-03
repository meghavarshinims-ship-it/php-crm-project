const CommonLoader = ({ message }: { message?: string }) => {
    return (
        <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
            <p className="mt-2 text-gray-600 text-md">{message}</p>
        </div>
    )
}

export default CommonLoader