import { useEffect, useRef, useState } from "react";
import { Device } from "@twilio/voice-sdk";
import { getCallTwilioToken } from '@/api/contact';

export function useTwilioClient(setOpen?: any) {
    const [device, setDevice] = useState<Device | null>(null);
    const [ready, setReady] = useState(false);
    const activeConnection = useRef<any>(null);

    useEffect(() => {
        async function init() {
            try {
                const token = await getCallTwilioToken();

                const twilioDevice = new Device(token, {
                    logLevel: "debug",
                });

                twilioDevice.on("ready", () => {
                    console.log("Twilio Device Ready");
                    setReady(true);
                });

                twilioDevice.on("error", (err) => {
                    console.error("Twilio Device Error:", err);
                });

                setDevice(twilioDevice);
            } catch (err) {
                console.error("Error initializing Twilio", err);
            }
        }

        init();
    }, []);

    const makeCall = async (phoneNumber: string, identifier: any, refreshData?: any, contact_id?: any, from_no?: any) => {
        if (!device || from_no.length === 0) return;

        const connection = await device.connect({
            params: {
                To: phoneNumber,
                'tenant': identifier,
                contact_id,
                record: 'true',
                from_no
            },
        });

        activeConnection.current = connection;

        connection.on("accept", () => {
            console.log("Call connected ✅");
            refreshData?.()
        });

        connection.on("disconnect", () => {
            setOpen(false)
            refreshData?.()
        });

        connection.on('reject', () => {
            setOpen(false)
            refreshData?.()
        });

        connection.on('cancel', () => {
            setOpen(false)
            refreshData?.()
        });

        connection.on("error", (err: any) => {
            console.error("Call error", err);
        });
    };

    const hangUp = () => {
        activeConnection.current?.disconnect();
    };

    const toggleMute = (type: string) => {
        activeConnection.current?.mute(type === 'mute' ? true : false);
    };

    return { ready, makeCall, hangUp, toggleMute };
}
