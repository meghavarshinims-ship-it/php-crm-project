import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import OutlookIcon from '@/assets/softwareIntegration/facebook.png';
import { getFacebookIntegration, getFacebookAuthUrl } from '@/api/facebook';
import { Link2 } from "lucide-react"
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
  const [connected, setConnected] = useState(false)
  const [authUrl, setAuthUrl] = useState('');
  const [loading, setLoading] = useState(false)


  useEffect(() => {


    const getFacebookInfo = async () => {
      try {
        setLoading(true);

        const data = await getFacebookIntegration();
        if (data) {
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
    <div style={{ textAlign: 'left', display: 'flex' }}>


      {!connected ? (
        <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-left shadow-lg rounded-2xl py-3 gap-4">
          <CardContent className="flex flex-col items-left px-4 pt-3 pb-2 space-y-2">
            <div className="relative mb-4">
              <div className="text-white p-3 rounded-lg shadow-md w-16 h-16 flex items-center">
                <img src={OutlookIcon} alt="Facebook" className="" />
              </div>
              {/* <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white bg-gray-400`}>
              </div> */}
            </div>

            <div>
              <h2 className="text-xl font-semibold">{t('software_integration.facebook.title')}</h2>
              {/* <p className="text-sm mt-1 text-gray-600">Not Connected</p> */}
            </div>

            <p className="text-gray-600 text-sm leading-relaxed font-funnel text-left">
              {t('software_integration.facebook.description')}
            </p>

            <hr />

            <Button
              onClick={() => {
                if (!authUrl) return;
                window.location.href = authUrl;
              }}
              disabled={loading || !authUrl}
              className="w-fit py-2 rounded-md bg-background hover:bg-blue-700 text-black hover:text-white"
            >
              <Link2 className="w-5 h-5 mr-2" />
              {loading ? t('software_integration.connecting') : t('software_integration.connect')}
            </Button>


          </CardContent>
        </Card>
      ) : (
        <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-left shadow-lg rounded-2xl py-3 gap-4">
          <CardContent className="flex flex-col items-center px-4 pt-3 pb-2 space-y-2">
            <div className="relative mb-4">
              <div className="text-white p-3 rounded-lg shadow-md w-16 h-16 flex items-center">
                <img src={OutlookIcon} alt="Facebook" className="" />
              </div>
              {/* <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white bg-green-500">
              </div> */}
            </div>

            <div>
              <h2 className="text-xl font-semibold">{t('software_integration.facebook.title')}</h2>
              {/* <p className="text-sm mt-1 text-green-600">Connected</p> */}
            </div>

            {/* <div className="text-center">
              <h3 className="font-semibold">Facebook Account Connected</h3>
              
            </div> */}

            <hr />

            <Button
              onClick={() => alert()}
              className="w-fit py-2 rounded-md bg-gray-600 hover:bg-gray-700 text-white"
            >
              <Link2 className="w-5 h-5 mr-2" />
              {t('software_integration.disconnect')}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FacebookConnect;