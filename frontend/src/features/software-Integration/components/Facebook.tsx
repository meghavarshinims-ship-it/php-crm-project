import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import OutlookIcon from '@/assets/softwareIntegration/facebook.png';
import { getFacebookIntegration,getFacebookAuthUrl } from '@/api/facebook';

declare global {
  interface Window {
    FB: any;
  }
}

interface FacebookConnect {
  name: string;
  id: string;
  picture?: { data: { url: string } };
}

const FacebookConnect: React.FC = () => {
  const [connected, setConnected] = useState(false)
   const [authUrl, setAuthUrl] = useState('');
  const [loading, setLoading] = useState(false)


  useEffect(() => {

    
    const getFacebookInfo = async () => {
try {
      setLoading(true);
      
     const data = await getFacebookIntegration();
     if(data){
      setConnected(true)

     } else {

      setConnected(false)
        const url = await getFacebookAuthUrl();
        setAuthUrl(url)
  
     }
     
      
    } catch (error) {
     console.log(error);
    } finally {
      setLoading(false);
    
    }

    }

    getFacebookInfo()
    
  }, []);



  return (
    <div style={{ textAlign: 'center', padding: '20px' }}>
 

      {!connected ? (
        <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-center shadow-lg rounded-2xl">
          <CardContent className="flex flex-col items-center p-6 space-y-6">
            <div className="relative">
              <div className="text-white p-4 rounded-full shadow-md">
                <img src={OutlookIcon} alt="Facebook" className="w-12 h-12" />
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
              onClick={() => {
                if (!authUrl) return;
                window.location.href = authUrl;
              }}
              disabled={loading || !authUrl}
              className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
            >
              {loading ? 'Connecting...' : 'Connect'}
            </Button>

      
          </CardContent>
        </Card>
      ) : (
        <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-center shadow-lg rounded-2xl">
          <CardContent className="flex flex-col items-center p-6 space-y-6">
            <div className="relative">
              <div className="text-white p-4 rounded-full shadow-md">
                <img src={OutlookIcon} alt="Facebook" className="w-12 h-12" />
              </div>
              <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white bg-green-500">
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold">Facebook</h2>
              <p className="text-sm mt-1 text-green-600">Connected</p>
            </div>

            <div className="text-center">
              <h3 className="font-semibold">Facebook Account Connected</h3>
              
            </div>

          
            <Button
              onClick={() => alert()}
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