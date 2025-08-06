import React, { useRef, useState } from 'react';
import Clientdetailform from './ClientDetailform';
import ClientAdditionalInfo from './ClientAdditionalInfo';
import ClientActivity from './ClientActivity';


function ClientDetail() {

  return (
    <div className="grid grid-cols-12 gap-4 p-4 text-sm h-screen overflow-hidden">
      <div className="col-span-3 h-full overflow-hidden">
        <Clientdetailform />
      </div>

      <div className="col-span-6 h-full overflow-hidden flex flex-col">
        <ClientAdditionalInfo />
      </div>

      <div className="col-span-3 h-full overflow-hidden flex flex-col space-y-4">
        <ClientActivity />
      </div>
    </div>
  );
}

export default ClientDetail;