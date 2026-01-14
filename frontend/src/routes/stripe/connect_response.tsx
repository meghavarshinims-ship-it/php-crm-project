import { useEffect, useState, useRef } from 'react';
import { useSearch, createFileRoute } from '@tanstack/react-router';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from "react-i18next";

export const Route = createFileRoute('/stripe/connect_response')({
  component: StripeConnectResponse,
});

function StripeConnectResponse() {
  const search = useSearch({ from: '/stripe/connect_response' });
  const { code, state, error: errorParam } = search as any;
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
        // Construct the redirect URL (this generic page)
        const redirectUrl = window.location.origin + window.location.pathname;

        // Extract tenant identifier from state (format: identifier___random)
        let tenantIdentifier = null;
        if (state && typeof state === 'string') {
          const parts = state.split('___');
          if (parts.length > 1) {
            tenantIdentifier = parts[0];
          }
        }

        console.log("Stripe Connect attempting callback:", { code, state, tenantIdentifier });

        const res = await axios.get(`/stripe/connect/callback`, {
          params: {
            code,
            state,
            redirect_url: redirectUrl,
            tenantname: tenantIdentifier // explicit tenant selection for middleware
          }
        });

        setStatus('success');

        // Get return_url from backend response
        const returnUrl = res.data?.data?.return_url;

        // Redirect back to tenant dashboard
        setTimeout(() => {
          if (returnUrl) {
            window.location.href = returnUrl;
          } else {
            setErrorMessage("Connected, but lost return path. Please manually return to your dashboard.");
            setStatus('error');
          }
        }, 2000);

      } catch (error: any) {
        console.error('Stripe connection failed:', error);
        setStatus('error');
        setErrorMessage(error.response?.data?.message || 'Failed to complete connection');
      }
    };

    completeConnection();
  }, [code, state, errorParam]);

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
                <p className="text-sm text-gray-500">Redirecting back to your dashboard...</p>
              </div>
            </>
          )}

          {status === 'error' && (
            <>
              <XCircle className="h-12 w-12 text-red-500" />
              <div className="text-center">
                <h3 className="text-lg font-semibold text-red-600">Connection Failed</h3>
                <p className="text-sm text-gray-500">{errorMessage}</p>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
