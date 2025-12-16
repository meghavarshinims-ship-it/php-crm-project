interface MeetingIconProps {
    type: "online" | "in-person"
    color: string
}

const MeetingIcon: React.FC<MeetingIconProps> = ({ type, color }) => {
    if (type === "online") {
        return (
            // <svg
            //     className="w-3.5 h-3.5 me-1 shrink-0"
            //     viewBox="0 0 24 24"
            //     fill="none"
            //     stroke={color}
            //     strokeWidth="2"
            //     strokeLinecap="round"
            //     strokeLinejoin="round"
            // >
            //     <rect x="2" y="7" width="14" height="10" rx="2" ry="2" />
            //     <polygon points="16 9 22 12 16 15 16 9" />
            // </svg>

            <svg id="fi_13588777" width="22px" height="22px" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" data-name="Layer 2"><g fill="none" stroke={color} stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="m39 31-8-7 8-7v8.86z"></path><rect height="18" rx="4.46" width="22" x="9" y="15"></rect></g></svg>
        )
    }

    return (
        <svg
            className="w-3 h-3 me-1 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M21 10c0 6-9 12-9 12s-9-6-9-12a9 9 0 1 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
        </svg>
    )
}

export default MeetingIcon