// hooks/useSubdomain.ts
export const useSubdomain = () => {
  if (typeof window === "undefined") return null;

  const hostname = window.location.hostname;
  const parts = hostname.split(".");

  // Assuming your domain is like "client.example.com"
  if (parts.length > 2) {
    return parts[0]; // "client"
  }

  return null;
};
