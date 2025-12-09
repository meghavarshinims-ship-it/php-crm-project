import { useState } from "react";
import EmailProviderModal from "./emailprovider";

export default function ParentComponent() {
  const [openProviderModal, setOpenProviderModal] = useState(false);

  return (
    <>
      <div className="flex justify-end mt-2">
  <button
    className="bg-blue-600 text-white px-10 py-2 text-sm rounded-md w-fit"
    onClick={() => setOpenProviderModal(true)}>
    Add Provider
  </button>
</div>


      {/* ✅ Show modal ONLY when openProviderModal is true */}
      {openProviderModal && (
        <EmailProviderModal
          open={openProviderModal}
          onClose={() => setOpenProviderModal(false)}
        />
      )}
    </>
  );
}
