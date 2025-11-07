import React from 'react';

export const EmailListSkeleton = () => {
    return (
        <div className="space-y-2 p-3">
            {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="animate-pulse p-4 border-b border-gray-200">
                    <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-gray-200" />
                        <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="h-4 w-32 bg-gray-200 rounded" />
                                <div className="h-3 w-16 bg-gray-200 rounded" />
                            </div>
                            <div className="h-4 w-48 bg-gray-200 rounded" />
                            <div className="h-3 w-full bg-gray-200 rounded" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export const EmailViewerSkeleton = () => {
    return (
        <div className="animate-pulse p-6 space-y-6">
            {/* Header */}
            <div className="space-y-3 border-b pb-4">
                <div className="flex items-center justify-between">
                    <div className="h-6 w-64 bg-gray-200 rounded" />
                    <div className="flex gap-2">
                        <div className="h-8 w-8 bg-gray-200 rounded" />
                        <div className="h-8 w-8 bg-gray-200 rounded" />
                        <div className="h-8 w-8 bg-gray-200 rounded" />
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gray-200" />
                    <div className="space-y-2 flex-1">
                        <div className="h-4 w-40 bg-gray-200 rounded" />
                        <div className="h-3 w-56 bg-gray-200 rounded" />
                    </div>
                </div>
            </div>

            {/* Body */}
            <div className="space-y-3">
                <div className="h-4 w-full bg-gray-200 rounded" />
                <div className="h-4 w-full bg-gray-200 rounded" />
                <div className="h-4 w-3/4 bg-gray-200 rounded" />
                <div className="h-4 w-full bg-gray-200 rounded" />
                <div className="h-4 w-5/6 bg-gray-200 rounded" />
            </div>
        </div>
    );
};

export const ChatListSkeleton = () => {
    return (
        <div className="space-y-1">
            {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="animate-pulse p-4 hover:bg-gray-50">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <div className="h-10 w-10 rounded-full bg-gray-200" />
                            <div className="absolute bottom-0 right-0 h-4 w-4 rounded-full bg-gray-300" />
                        </div>
                        <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="h-4 w-28 bg-gray-200 rounded" />
                                <div className="h-3 w-12 bg-gray-200 rounded" />
                            </div>
                            <div className="h-3 w-full bg-gray-200 rounded" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

const ChatMessagesSkeleton = () => {
    return (
        <div className="flex-1 space-y-4 px-6 py-4">
            {[1, 2, 3, 4].map((i) => (
                <div
                    key={i}
                    className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}
                >
                    <div className="animate-pulse">
                        <div
                            className={`h-16 rounded-2xl bg-gray-200 ${i % 2 === 0 ? 'w-64' : 'w-72'
                                }`}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
};

export const EmailPageSkeleton = () => {
    return (
        <div className="flex flex-col h-screen">
            {/* Header */}
            <div className="animate-pulse border-b border-gray-200 bg-white p-4">
                <div className="h-8 w-32 bg-gray-200 rounded" />
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar */}
                <div className="w-[428px] border-r border-gray-200 bg-white">
                    {/* Tabs */}
                    <div className="p-3">
                        <div className="animate-pulse flex gap-2 rounded-lg bg-gray-100 p-1">
                            <div className="h-10 flex-1 bg-gray-200 rounded-md" />
                            <div className="h-10 flex-1 bg-gray-200 rounded-md" />
                        </div>
                    </div>

                    {/* Search */}
                    <div className="px-3 pt-3">
                        <div className="animate-pulse h-10 w-full bg-gray-200 rounded-lg" />
                    </div>

                    {/* List */}
                    <div className="mt-3">
                        <EmailListSkeleton />
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 bg-gray-50">
                    <EmailViewerSkeleton />
                </div>
            </div>
        </div>
    );
};

export const ChatPageSkeleton = () => {
    return (
        <div className="flex flex-col h-screen">
            {/* Header */}
            <div className="animate-pulse border-b border-gray-200 bg-white p-4">
                <div className="h-8 w-32 bg-gray-200 rounded" />
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar */}
                <div className="w-[428px] border-r border-gray-200 bg-white">
                    {/* Tabs */}
                    <div className="p-3">
                        <div className="animate-pulse flex gap-2 rounded-lg bg-gray-100 p-1">
                            <div className="h-10 flex-1 bg-gray-200 rounded-md" />
                            <div className="h-10 flex-1 bg-gray-200 rounded-md" />
                        </div>
                    </div>

                    {/* Search */}
                    <div className="p-4 border-b border-gray-200">
                        <div className="animate-pulse h-10 w-full bg-gray-200 rounded-lg" />
                    </div>

                    {/* Chat List Header */}
                    <div className="px-5 py-3 border-b border-gray-200">
                        <div className="animate-pulse h-5 w-24 bg-gray-200 rounded" />
                    </div>

                    {/* List */}
                    <ChatListSkeleton />
                </div>

                {/* Chat Area */}
                <div className="flex-1 bg-gray-50 flex flex-col">
                    {/* Chat Header */}
                    <div className="border-b bg-white p-4 shadow-sm">
                        <div className="animate-pulse flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-full bg-gray-200" />
                                <div className="h-5 w-32 bg-gray-200 rounded" />
                            </div>
                            <div className="space-y-2">
                                <div className="h-3 w-20 bg-gray-200 rounded ml-auto" />
                                <div className="h-4 w-32 bg-gray-200 rounded" />
                            </div>
                        </div>
                    </div>

                    {/* Messages */}
                    <ChatMessagesSkeleton />

                    {/* Input */}
                    <div className="border-t bg-white p-4">
                        <div className="animate-pulse flex items-center gap-2">
                            <div className="h-10 flex-1 bg-gray-200 rounded-full" />
                            <div className="h-10 w-10 bg-gray-200 rounded-full" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Combined Skeleton with Tab Support
export const EmailChatSkeleton = ({ activeTab = 'email' }: { activeTab?: 'email' | 'chat' }) => {
    return activeTab === 'email' ? <EmailPageSkeleton /> : <ChatPageSkeleton />;
};

// Demo Component
export default function SkeletonDemo() {
    const [activeTab, setActiveTab] = React.useState<'email' | 'chat'>('email');

    return (
        <div className="h-screen flex flex-col">
            <div className="bg-gray-800 text-white p-4 flex gap-4">
                <button
                    onClick={() => setActiveTab('email')}
                    className={`px-4 py-2 rounded ${activeTab === 'email' ? 'bg-blue-600' : 'bg-gray-700'
                        }`}
                >
                    Email Skeleton
                </button>
                <button
                    onClick={() => setActiveTab('chat')}
                    className={`px-4 py-2 rounded ${activeTab === 'chat' ? 'bg-blue-600' : 'bg-gray-700'
                        }`}
                >
                    Chat Skeleton
                </button>
            </div>
            <EmailChatSkeleton activeTab={activeTab} />
        </div>
    );
}