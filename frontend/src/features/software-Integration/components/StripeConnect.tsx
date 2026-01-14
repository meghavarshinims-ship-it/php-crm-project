import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import StripeIcon from '@/assets/stripe.svg';
import { Link2 } from "lucide-react";
import axios from 'axios';
import { useTranslation } from "react-i18next";


const StripeConnect: React.FC = () => {
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const { t } = useTranslation();
    const [connecting, setConnecting] = useState(false);
    const [disconnecting, setDisconnecting] = useState(false);

    useEffect(() => {
        checkStatus();
    }, []);

    const checkStatus = async () => {
        try {
            const res = await axios.get("/stripe/connect/status");
            setConnected(res.data?.data?.connected === 1);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const onConnect = async () => {
        try {
            setConnecting(true);
            // Dynamic redirect URL for the centralized callback page
            const redirectUrl = window.location.origin + '/stripe/connect_response';

            // Extract tenant identifier from path: /identifier/something...
            const pathParts = window.location.pathname.split("/");
            const identifier = pathParts[1]; // path starts with /, so index 1 is identifier

            // Return URL to send the user back to their tenant dashboard
            const returnUrl = window.location.origin + window.location.pathname.split("/").slice(0, 2).join("/") + '/integrations';

            const res = await axios.get("/stripe/connect", {
                params: {
                    redirect_url: redirectUrl,
                    return_url: returnUrl,
                    tenantname: identifier, // explicit tenant selection
                }
            });
            const url = res?.data?.data?.auth_url;
            if (url) window.location.href = url;
        } catch (e) {
            console.error(e);
        } finally {
            setConnecting(false);
        }
    };

    const onDisconnect = async () => {
        try {
            setDisconnecting(true);
            await axios.post("/stripe/connect/disconnect");
            setConnected(false);
        } catch (e) {
            console.error(e);
        } finally {
            setDisconnecting(false);
        }
    };

    return (
        <div style={{ textAlign: 'left', display: 'flex' }}>
            <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-left shadow-lg rounded-2xl py-3 gap-4">
                <CardContent className="flex flex-col items-left px-4 pt-3 pb-2 space-y-2">

                    <div className="relative mb-4">
                        <div className="text-white p-3 rounded-lg shadow-md w-16 h-16 flex items-center">
                            <img src={StripeIcon} alt="Stripe" />
                        </div>
                    </div>

                    <h2 className="text-xl font-semibold">{t('software_integration.stripe.name')}</h2>

                    <p className="text-gray-600 text-sm leading-relaxed font-funnel text-left">
                        {t('software_integration.stripe.description')}
                    </p>
                    <hr />
                    <Button
                        className={`w-fit font-medium py-2 rounded-md ${connected
                            ? "bg-red-600 hover:bg-red-700 text-white"
                            : "bg-background hover:bg-blue-700 text-black hover:text-white"
                            }`}
                        onClick={connected ? onDisconnect : onConnect}
                        disabled={loading || connecting || disconnecting}
                    >
                        <Link2 className="w-5 h-5 mr-2" />

                        {loading
                            ? t('software_integration.checking')
                            : connecting
                                ? t('software_integration.connecting')
                                : disconnecting
                                    ? t('software_integration.disconnecting')
                                    : connected
                                        ? t('software_integration.disconnect')
                                        : t('software_integration.connect')}
                    </Button>

                </CardContent>
            </Card>
        </div>
    );
};

export default StripeConnect;
