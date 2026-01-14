// Trigger rebuild
import { useEffect, useState, useRef } from 'react';
import { useSearch, useNavigate } from '@tanstack/react-router';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from "react-i18next";

export const Route = createFileRoute('/$identifier/_authenticated/stripe/connect_response')({
    component: StripeConnectResponse,
});

function StripeConnectResponse() {
    const search = useSearch({ from: '/$identifier/_authenticated/stripe/connect_response' });
    const params = Route.useParams();
    const navigate = useNavigate();
    const { code, state, error: errorParam } = search as any;
    const { identifier } = params;
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const { t } = useTranslation();
    const hasCalled = useRef(false);

    useEffect(() => {
        if (errorParam) {
            setStatus('error');
            setErrorMessage(errorParam);
            return;
        }

        if (!code || !state) {
            setStatus('error');
            setErrorMessage('Missing required parameters');
            return;
        }

        // Prevent double call in Strict Mode
        if (hasCalled.current) return;
        hasCalled.current = true;

        const completeConnection = async () => {
            try {
                // Construct the same redirect URL used in the connect step
                const redirectUrl = window.location.origin + window.location.pathname;

                await axios.get(`/stripe/connect/callback`, {
                    params: {
                        code,
                        state,
                        redirect_url: redirectUrl
                    }
                });
                setStatus('success');
                // Redirect back to integrations page after short delay
                setTimeout(() => {
                    navigate({ to: '/$identifier/integrations', params: { identifier } });
                }, 3000);
            } catch (error: any) {
                console.error('Stripe connection failed:', error);

                // If the error is 'invalid_grant', and we have already succeeded locally (unlikely) or it's a race condition...
                // But generally, handle error.

                setStatus('error');
                setErrorMessage(error.response?.data?.message || 'Failed to complete connection');
            }
        };

        completeConnection();
    }, [code, state, errorParam, navigate, identifier]);

    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle className="text-center">
                        {t('software_integration.stripe.name')}
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center space-y-4">
                    {status === 'loading' && (
                        <>
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                            <p className="text-muted-foreground">{t('software_integration.connecting')}...</p>
                        </>
                    )}

                    {status === 'success' && (
                        <>
                            <CheckCircle2 className="h-12 w-12 text-green-500" />
                            <div className="text-center">
                                <h3 className="text-lg font-semibold text-green-600">Connected Successfully!</h3>
                                <p className="text-sm text-gray-500">Redirecting back to integrations...</p>
                            </div>
                            <Button onClick={() => navigate({ to: '/$identifier/integrations', params: { identifier } })}>
                                Return to Integrations
                            </Button>
                        </>
                    )}

                    {status === 'error' && (
                        <>
                            <XCircle className="h-12 w-12 text-red-500" />
                            <div className="text-center">
                                <h3 className="text-lg font-semibold text-red-600">Connection Failed</h3>
                                <p className="text-sm text-gray-500">{errorMessage}</p>
                            </div>
                            <Button variant="outline" onClick={() => navigate({ to: '/$identifier/integrations', params: { identifier } })}>
                                Return to Integrations
                            </Button>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
