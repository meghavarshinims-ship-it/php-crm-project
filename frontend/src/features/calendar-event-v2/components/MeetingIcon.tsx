interface MeetingIconProps {
    type: "online" | "in-person"
    color: string
    source?: string
}

const MeetingIcon: React.FC<MeetingIconProps> = ({ type, color, source }) => {
    if (source === "Task Creation") {
        return (
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3 h-3 me-1 shrink-0"
            >
                <path d="M8 2v4"></path>
                <path d="M12 2v4"></path>
                <path d="M16 2v4"></path>
                <rect width="16" height="18" x="4" y="4" rx="2"></rect>
                <path d="M8 10h6"></path>
                <path d="M8 14h8"></path>
                <path d="M8 18h5"></path>
            </svg>
        )
    }

    if (type === "online") {
        return (
            <svg id="fi_13588777" width="16px" height="16px" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" data-name="Layer 2" className="me-1 shrink-0"><g fill="none" stroke={color} stroke-linecap="round" stroke-linejoin="round" stroke-width="3.4"><path d="m39 31-8-7 8-7v8.86z"></path><rect height="18" rx="4.46" width="22" x="9" y="15"></rect></g></svg>
        )
    }

    return (
        <svg
            className="w-3 h-3 me-1 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M21 10c0 6-9 12-9 12s-9-6-9-12a9 9 0 1 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
        </svg>
    )
}

export default MeetingIcon