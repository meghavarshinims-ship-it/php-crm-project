import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import OutlookIcon from '@/assets/softwareIntegration/facebook.png';

declare global {
  interface Window {
    FB: any;
  }
}

interface FacebookUser {
  name: string;
  id: string;
  picture?: { data: { url: string } };
}

const FacebookConnect: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<FacebookUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get current domain for dynamic configuration
  const getCurrentDomain = () => {
    return window.location.origin;
  };

  useEffect(() => {
    const initFacebookSdk = () => {
      if (window.FB) {
        window.FB.init({
          appId: '1319998066231638',
          cookie: true,
          xfbml: true,
          version: 'v18.0',
        });
        console.log('Facebook SDK initialized for domain:', getCurrentDomain());
        window.FB.getLoginStatus(handleLoginStatus);
      }
    };

    if (window.FB) {
      initFacebookSdk();
    } else {
      const script = document.createElement('script');
      script.src = 'https://connect.facebook.net/en_US/sdk.js';
      script.async = true;
      script.defer = true;
      script.onload = initFacebookSdk;
      script.onerror = () => setError('Failed to load Facebook SDK');
      document.body.appendChild(script);
    }
  }, []);

  const handleLoginStatus = (response: any) => {
    console.log('Login status:', response);
    if (response.status === 'connected') {
      setIsLoggedIn(true);
      setAccessToken(response.authResponse.accessToken);
      fetchUserProfile();
    }
  };

  const fetchUserProfile = () => {
    window.FB.api('/me', { fields: 'name,picture' }, (response: any) => {
      if (!response.error) {
        setUserData(response);
      } else {
        console.error('Error fetching profile:', response.error);
      }
    });
  };

  const handleLogin = () => {
    setIsLoading(true);
    setError(null);
    
    window.FB.login((response: any) => {
      setIsLoading(false);
      console.log('Login response:', response);
      
      if (response.status === 'connected') {
        setIsLoggedIn(true);
        setAccessToken(response.authResponse.accessToken);
        fetchUserProfile();
      } else if (response.status === 'not_authorized') {
        setError('App not authorized. Please check Facebook App configuration.');
      } else {
        setError('Login cancelled or failed.');
      }
    }, { 
      scope: 'public_profile,email',
      return_scopes: true
    });
  };

  // Manual OAuth with proper redirect URI
  const handleManualLogin = () => {
    const appId = '1319998066231638';
    const redirectUri = encodeURIComponent(getCurrentDomain());
    const scope = encodeURIComponent('public_profile,email');
    
    const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${appId}&redirect_uri=${redirectUri}&scope=${scope}&response_type=token`;
    
    console.log('Redirecting to:', authUrl);
    window.location.href = authUrl;
  };

  const handleLogout = () => {
    window.FB.logout(() => {
      setIsLoggedIn(false);
      setUserData(null);
      setAccessToken(null);
      setError(null);
    });
  };

  return (
    <div style={{ textAlign: 'center', padding: '20px' }}>
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
          <div className="mt-2 text-sm">
            <p>Current domain: <strong>{getCurrentDomain()}</strong></p>
            <p className="mt-2">Make sure this domain is added to your Facebook App settings.</p>
            <Button 
              onClick={handleManualLogin}
              className="mt-2 bg-blue-600 hover:bg-blue-700 text-white"
            >
              Try Manual Login
            </Button>
          </div>
        </div>
      )}

      {!isLoggedIn ? (
        <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-center shadow-lg rounded-2xl">
          <CardContent className="flex flex-col items-center p-6 space-y-6">
            <div className="relative">
              <div className="text-white p-4 rounded-full shadow-md">
                <img src={OutlookIcon} alt="Outlook" className="w-12 h-12" />
              </div>
              <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white bg-gray-400`}>
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold">Facebook</h2>
              <p className="text-sm mt-1 text-gray-600">Not Connected</p>
            </div>
            
            <p className="text-gray-600 text-sm leading-relaxed font-funnel text-center">
              Connect your Facebook with Arches CRM to sync and manage all pages and leads seamlessly.
            </p>
            
            <Button
              onClick={handleLogin}
              disabled={isLoading}
              className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isLoading ? 'Connecting...' : 'Connect'}
            </Button>

            <div className="text-xs text-gray-500 mt-2">
              Having issues? <button onClick={handleManualLogin} className="text-blue-600 underline">Try alternative login</button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-center shadow-lg rounded-2xl">
          <CardContent className="flex flex-col items-center p-6 space-y-6">
            <div className="relative">
              {userData?.picture?.data?.url ? (
                <img
                  src={userData.picture.data.url}
                  alt="Profile"
                  className="w-12 h-12 rounded-full"
                />
              ) : (
                <div className="text-white p-4 rounded-full shadow-md">
                  <img src={OutlookIcon} alt="Outlook" className="w-12 h-12" />
                </div>
              )}
              <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white bg-green-500">
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold">Facebook</h2>
              <p className="text-sm mt-1 text-green-600">Connected</p>
            </div>

            <div className="text-center">
              <h3 className="font-semibold">Welcome, {userData?.name}</h3>
              <p className="text-sm text-gray-600 mt-1">Facebook Account Connected</p>
            </div>

            {accessToken && (
              <div className="w-full text-left">
                <p className="text-sm font-semibold mb-2">Access Token:</p>
                <code className="text-xs bg-gray-100 p-2 rounded block break-all">
                  {accessToken.substring(0, 50)}...
                </code>
              </div>
            )}

            <Button
              onClick={handleLogout}
              className="w-full py-2 rounded-xl bg-gray-600 hover:bg-gray-700 text-white"
            >
              Disconnect
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FacebookConnect;