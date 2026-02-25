// GroupedListRenderer.tsx
import React from "react";

interface GroupedListRendererProps<T> {
    data: Record<string, T[]>;
    search: string;
    searchFields: (keyof T)[];
    emptyAllMessage: React.ReactNode;
    renderItem: (item: T, index: number) => React.ReactNode;
    renderGroupHeader?: (group: string) => React.ReactNode;
}

export function GroupedListRenderer<T>({
    data,
    search,
    searchFields,
    emptyAllMessage,
    renderItem,
    renderGroupHeader = (group) => (
        <h4 className="text-sm font-medium text-gray-500">{group}</h4>
    ),
}: GroupedListRendererProps<T>) {
    // If no groups exist at all
    if (Object.keys(data).length === 0) {
        return <>{emptyAllMessage}</>;
    }

    // Helper to get nested values (e.g., "owner.first_name")
    const getNestedValue = (obj: any, path: string) => {
        return path.split('.').reduce((acc, part) => acc && acc[part], obj);
    };

    // 1. Filter all groups
    const filteredGroups = Object.entries(data)
        .map(([group, items]) => ({
            group,
            filteredItems: items.filter((item) =>
                searchFields.some((field) =>
                    String(getNestedValue(item, field as string) ?? "")
                        .toLowerCase()
                        .includes(search?.toLowerCase() ?? "")
                )
            ),
        }))
        // 2. Keep only groups with results
        .filter((g) => g.filteredItems.length > 0);

    // 3. If no group has results → show one empty message
    if (filteredGroups.length === 0) {
        return <>{emptyAllMessage}</>;
    }

    // 4. Render matched groups + matched items
    return (
        <>
            {filteredGroups.map(({ group, filteredItems }) => (
                <div key={group} className="space-y-3 mt-4">
                    {renderGroupHeader(group)}
                    {filteredItems.map((item, i) => renderItem(item, i))}
                </div>
            ))}
        </>
    );
}
