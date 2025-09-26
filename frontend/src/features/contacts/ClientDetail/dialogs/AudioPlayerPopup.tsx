import { useState } from "react"
import { Play } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface AudioPlayerProps {
    recording_url: string
}

const AudioPlayerPopup = ({ recording_url }: AudioPlayerProps) => {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            {/* Play button */}
            <Play
                className="w-4 h-4 text-[#8E8E8E] hover:text-[var(--crm-btn-color)] cursor-pointer hover:scale-110"
                onClick={() => setIsOpen(true)}
            />

            {/* Dialog */}
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="sm:max-w-md w-full p-6">
                    <DialogHeader className="flex justify-between items-center">
                        <DialogTitle>Recording Playback</DialogTitle>
                    </DialogHeader>

                    <div className="mt-4 flex justify-center">
                        <audio controls className="w-full" autoPlay={true}>
                            <source src={recording_url} type="audio/mpeg" />
                            Your browser does not support the audio element.
                        </audio>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}

export default AudioPlayerPopup
