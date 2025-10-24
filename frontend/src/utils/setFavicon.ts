export const setFavicon = (url: string) => {
  if (!url) return;

  // Remove any existing favicon links
  const existingFavicons = document.querySelectorAll("link[rel*='icon']");
  existingFavicons.forEach(fav => fav.parentNode?.removeChild(fav));

  // Create new favicon link
  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/png";
  link.href = url;
  document.head.appendChild(link);
};
