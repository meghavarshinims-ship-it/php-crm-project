import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

type SharedCountry = {
  isoCode: string;   // e.g. "in"
  dialCode: string;  // e.g. "91" (no +)
};

type PhoneCountrySyncContextValue = {
  shared: SharedCountry;
  publish: (next: Partial<SharedCountry>) => void;
};

const PhoneCountrySyncContext = createContext<PhoneCountrySyncContextValue | null>(null);

export function PhoneCountrySyncProvider({
  children,
  initialIsoCode = "",
  initialDialCode = "",
}: {
  children: React.ReactNode;
  initialIsoCode?: string;
  initialDialCode?: string;
}) {
  const [shared, setShared] = useState<SharedCountry>({
    isoCode: initialIsoCode,
    dialCode: initialDialCode,
  });

  const publish = useCallback((next: Partial<SharedCountry>) => {
    setShared((prev) => {
      const isoCode = (next.isoCode ?? prev.isoCode ?? "").toLowerCase();
      const dialCode = (next.dialCode ?? prev.dialCode ?? "").replace(/\D/g, "");

      if (isoCode === prev.isoCode && dialCode === prev.dialCode) return prev;
      return { isoCode, dialCode };
    });
  }, []);

  // Sync with initial props if they change externally (e.g. after API load)
  useEffect(() => {
    if (initialIsoCode || initialDialCode) {
      publish({ isoCode: initialIsoCode, dialCode: initialDialCode });
    }
  }, [initialIsoCode, initialDialCode, publish]);

  const value = useMemo<PhoneCountrySyncContextValue>(() => ({ shared, publish }), [shared, publish]);

  return <PhoneCountrySyncContext.Provider value={value}>{children}</PhoneCountrySyncContext.Provider>;
}

export function usePhoneCountrySync() {
  return useContext(PhoneCountrySyncContext);
}

function toDigits(value: string) {
  return (value ?? "").replace(/\D/g, "");
}

function isDialCodeOnly(value: string, dialCodeCandidates: string[]) {
  const digits = toDigits(value);
  if (!digits) return true;
  const candidates = dialCodeCandidates.map((d) => (d ?? "").replace(/\D/g, "")).filter(Boolean);
  return candidates.some((d) => digits === d);
}


/**
 * Sync helper:
 * - Call `onCountryChange` inside your PhoneInput onChange when you receive (isoCode, dialCode)
 * - Use `getSyncedCountryProp` as the `country` prop when the field is still empty (dial code only)
 * - This will auto-apply the shared dial code to THIS field only when it is empty.
 */
export function usePhoneCountrySyncField(opts: {
  value: string;
  /** dialCode last observed for this field (no +) */
  getLocalDialCode: () => string;
  /** isoCode last observed for this field (lowercase) */
  getLocalIsoCode: () => string;
  setLocalCountry: (next: { isoCode?: string; dialCode?: string }) => void;
  /** Set the phone input value (string that includes dialCode as prefix) */
  setValue: (nextValue: string) => void;
  defaultCountry: string;
}) {
  const sync = usePhoneCountrySync();
  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  }, [opts]);

  useEffect(() => {
    const sharedDial = (sync?.shared?.dialCode ?? "").replace(/\D/g, "");
    if (!sharedDial) return;

    const { value, getLocalDialCode, setLocalCountry, setValue } = optsRef.current;
    const localDial = (getLocalDialCode?.() ?? "").replace(/\D/g, "");
    const isEmpty = (value ?? "").trim() === "" || isDialCodeOnly(value ?? "", [localDial, sharedDial]);
    if (!isEmpty) return;

    // Check if we actually need to change the value (digits only comparison)
    if (sharedDial === (value ?? "").replace(/\D/g, "")) return;
    //if (sharedDial === localDial) return;

    setLocalCountry?.({ dialCode: sharedDial, isoCode: sync?.shared?.isoCode });
    setValue?.(sharedDial);
  }, [sync?.shared?.dialCode, sync?.shared?.isoCode, opts.value]);

  const onCountryChange = useCallback(
    (next: { isoCode?: string; dialCode?: string }) => {
      if (!sync) return;
      sync.publish({
        isoCode: next.isoCode?.toLowerCase(),
        dialCode: next.dialCode?.replace(/\D/g, ""),
      });
    },
    [sync]
  );

  const getSyncedCountryProp = useCallback(() => {
    const localDial = (opts.getLocalDialCode() ?? "").replace(/\D/g, "");
    const current = (opts.value ?? "").toString();
    const sharedDial = (sync?.shared?.dialCode ?? "").replace(/\D/g, "");
    const isEmpty = current.trim() === "" || isDialCodeOnly(current, [localDial, sharedDial]);
    if (!isEmpty) return undefined;

    const sharedIso = sync?.shared?.isoCode;
    return (sharedIso || opts.defaultCountry || "in").toLowerCase();
  }, [opts.value, opts.defaultCountry, opts.getLocalDialCode, sync]);

  return { onCountryChange, getSyncedCountryProp, shared: sync?.shared };
}

