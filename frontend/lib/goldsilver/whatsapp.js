// Every "buying"/"selling" action on the Gold & Silver page (point 11 of the brief: Request
// Current Price, Reserve This Design, Get Jewellery Evaluated, Submit an Enquiry, Book a Visit...)
// resolves to a real WhatsApp deep link using the store's actual, admin-configurable WhatsApp
// number (the same one already used by ProductQuickActions.jsx via Context), not a fake form that
// pretends to submit somewhere no backend exists for.
export function buildGoldSilverWhatsAppUrl(storeNumber, message) {
  if (!storeNumber) return null;
  return `https://wa.me/${storeNumber.replace(/^\+/, "")}?text=${encodeURIComponent(message)}`;
}
