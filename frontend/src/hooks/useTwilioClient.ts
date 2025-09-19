// src/hooks/useTwilioClient.ts
import { useEffect, useRef, useState } from "react";
import { Device } from "@twilio/voice-sdk";
import { getCallTwilioToken } from '@/api/contact';

export function useTwilioClient() {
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

    const makeCall = async (phoneNumber: string) => {
        if (!device) return;

        const connection = await device.connect({
            params: { To: phoneNumber },
        });

        activeConnection.current = connection;

        connection.on("accept", () => {
            console.log("Call connected ✅");
        });

        connection.on("disconnect", () => {
            console.log("Call disconnected ❌");
        });

        connection.on("error", (err: any) => {
            console.error("Call error", err);
        });
    };

    const hangUp = () => {
        activeConnection.current?.disconnect();
    };

    return { ready, makeCall, hangUp };
}
