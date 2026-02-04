import React, { useEffect, useState } from 'react';
import IntegrationCard from './IntegrationCard';
import StripeIcon from '@/assets/stripe.svg';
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
        <IntegrationCard
            name={t('software_integration.stripe.name')}
            icon={<img src={StripeIcon} alt="Stripe" className="w-10 h-10" />}
            description={t('software_integration.stripe.description')}
            isConnected={connected}
            isLoading={loading}
            isConnecting={connecting}
            isDisconnecting={disconnecting}
            onConnect={onConnect}
            onDisconnect={onDisconnect}
            integrationId="stripe"
        />
    );
};

export default StripeConnect;
