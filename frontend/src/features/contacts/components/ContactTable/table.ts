import { ContactList, FormattedContact } from "@/types/contact";

function capitalize(str: string): string {
    return str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
}

function formatPhoneNumber(phone: string | undefined): string {
    if (!phone) return "N/A";
    // Simple formatting, you can customize it further
    return phone.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
}

// function formatDate(date: Date): string {
//     return date.toLocaleDateString("en-US", {
//         month: "short",
//         day: "2-digit",
//         year: "numeric",
//     });
// }


export function transformContactData(rawData: ContactList[]): FormattedContact[] {
    return rawData.map((raw, index) => ({
        id: raw.id ?? index + 1,
        name: `${capitalize(raw.first_name || "Unknown")} ${capitalize(raw.last_name || "")}`,
        email: raw.email ?? "",
        phone: formatPhoneNumber(raw.phone_no || raw.home_phone_no || raw.office_no || ""),
        tags: raw.tags && raw.tags.length > 0 ? raw.tags : [],
        agent: {
            name: raw.agent
                ? `${capitalize(raw.agent?.first_name || '')} ${capitalize(raw.agent?.last_name || '')}`
                : "N/A",
            // avatar: `https://i.pravatar.cc/40?u=${raw.id ?? index}`,
            avatar: raw?.agent?.profile_picture || '',
        },
        date: raw.formatted_created_at || '',
        privateProfile: raw.status === "PROTECT" ? true : false,
        priority: raw.priority,
        profile: raw.profile || '',
        lastContacted: raw.formatted_last_contacted_at || ''
    }));
}