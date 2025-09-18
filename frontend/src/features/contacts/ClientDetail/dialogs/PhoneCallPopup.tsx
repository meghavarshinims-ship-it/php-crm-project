import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Mic, MicOff, PhoneOff, PhoneCall, Radio } from "lucide-react"
import { endCall, muteCall, unMuteCall } from "@/api/contact"
import { toast } from "sonner"

export function PhoneCallPopup({
    open,
    setOpen,
    callId,
    number,
    refreshData
}: {
    open: boolean
    setOpen: (v: boolean) => void
    callId: number
    number: string
    refreshData?: () => void
}) {
    const [isMuted, setIsMuted] = useState(false)
    const [isRecording, setIsRecording] = useState(true)
    const [status, setStatus] = useState<"ringing" | "ongoing" | "ended">("ongoing")
    const [minimized, setMinimized] = useState(false)

    const handleEndCall = async () => {
        try {
            await endCall(callId)
            toast.success("Call ended successfully")
            refreshData?.()
        } catch (error) {
            
        } finally {
            setStatus("ended")
            setTimeout(() => {
                setOpen(false)
                setMinimized(false)
                setStatus("ringing")
            }, 300) // small delay for transition
        }
    }

    const handleMute = async () => {
        try {
            await muteCall(callId)
            setIsMuted(!isMuted)
        } catch (error) {
            
        }
    }

    const handleUnmute = async () => {
        try {
            await unMuteCall(callId)
            setIsMuted(!isMuted)
        } catch (error) {
            
        }
    }


    const handleMinimize = () => {
        setOpen(false)
        setMinimized(true)
    }

    return (
        <>
            {/* Full Popup */}
            <Dialog open={open} onOpenChange={setOpen} modal>
                <DialogContent
                    className="bg-white rounded-2xl shadow-xl p-6 w-[380px] [&>button.absolute.top-4.right-4]:hidden"
                    onInteractOutside={(e) => e.preventDefault()} 
                    onEscapeKeyDown={(e) => e.preventDefault()}
                >
                    <DialogHeader>
                        <DialogTitle className="text-lg font-semibold text-center">
                            {status === "ringing" && "Incoming Call..."}
                            {status === "ongoing" && "Ongoing Call"}
                            {status === "ended" && "Call Ended"}
                        </DialogTitle>
                    </DialogHeader>

                    {/* Call Animation */}
                    <div className="flex justify-center my-4">
                        {status === "ringing" && (
                            <div
                                className="w-20 h-20 rounded-full flex items-center justify-center text-white animate-pulse"
                                style={{ backgroundColor: "var(--crm-btn-color)" }}
                            >
                                <PhoneCall className="w-8 h-8" />
                            </div>
                        )}

                        {status === "ongoing" && (
                            <div
                                className="w-20 h-20 rounded-full flex items-center justify-center text-white animate-bounce"
                                style={{ backgroundColor: "var(--crm-btn-color)" }}
                            >
                                <PhoneCall className="w-8 h-8" />
                            </div>
                        )}

                        {status === "ended" && (
                            <div className="w-20 h-20 rounded-full flex items-center justify-center bg-gray-400 text-white transition-all duration-700">
                                <PhoneOff className="w-8 h-8" />
                            </div>
                        )}
                    </div>

                    {/* Call Number */}
                    <div className="flex justify-center">
                        <p className="text-sm text-gray-600">{number}</p>
                    </div>

                    {/* Action Buttons */}
                    {status !== "ended" && (
                        <div className="flex justify-center gap-4 mt-6">
                            {/* Mute/Unmute */}
                            <Button
                                variant="outline"
                                onClick={isMuted ? handleUnmute : handleMute}
                                className="rounded-full w-14 h-14 flex items-center justify-center border border-gray-300 hover:scale-105 transition-transform"
                            >
                                {isMuted ? (
                                    <MicOff className="w-6 h-6 text-gray-600" />
                                ) : (
                                    <Mic className="w-6 h-6 text-gray-600" />
                                )}
                            </Button>

                            {/* Record */}
                            <Button
                                variant="outline"
                                onClick={() => setIsRecording(!isRecording)}
                                className="rounded-full w-14 h-14 flex items-center justify-center border border-gray-300 hover:scale-105 transition-transform"
                                disabled
                            >
                                <Radio
                                    className={`w-6 h-6 ${isRecording ? "text-red-500 animate-ping" : "text-gray-600"
                                        }`}
                                />
                            </Button>

                            {/* End Call */}
                            <Button
                                onClick={handleEndCall}
                                className="rounded-full w-14 h-14 flex items-center justify-center text-white hover:scale-105 transition-transform"
                                style={{ backgroundColor: "var(--crm-btn-color)" }}
                            >
                                <PhoneOff className="w-6 h-6" />
                            </Button>
                        </div>
                    )}

                    {/* Minimize Button */}
                    {status !== "ended" && (
                        <div className="flex justify-center mt-6">
                            <Button
                                variant="ghost"
                                className="text-sm text-gray-500 hover:text-black"
                                onClick={handleMinimize}
                            >
                                Minimize
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Minimized Bubble */}
            {minimized && (
                <div
                    onClick={() => {
                        setOpen(true)
                        setMinimized(false)
                    }}
                    className="fixed bottom-4 right-4 bg-white border shadow-lg rounded-full p-3 w-16 h-16 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
                    style={{ borderColor: "var(--crm-btn-color)" }}
                >
                    {status === "ongoing" ? (
                        <PhoneCall
                            className="w-8 h-8"
                            style={{ color: "var(--crm-btn-color)" }}
                        />
                    ) : (
                        <PhoneOff className="w-8 h-8 text-gray-500" />
                    )}
                </div>
            )}
        </>
    )
}
