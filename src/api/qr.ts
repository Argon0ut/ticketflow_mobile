// Admission QR payload: `BFT1.<ticket_id>.<signature>`.
// The real signature is an HMAC computed by the backend; the app never
// verifies it. These helpers exist for the mock backend and demo codes.

export const TICKET_QR_PREFIX = 'BFT1';

export function parseTicketPayload(payload: string): { ticketId: string; signature: string } | null {
  const parts = payload.trim().split('.');
  if (parts.length !== 3 || parts[0] !== TICKET_QR_PREFIX || !parts[1] || !parts[2]) return null;
  return { ticketId: parts[1], signature: parts[2] };
}

// Campaign QR codes are http(s) event links with an opaque promo token (SRS 4.14).
// They must never admit anyone.
// Regex rather than `URL`: React Native's URL implementation is partial.
const CAMPAIGN_LINK = /^https?:\/\/[^\s?#]+\?(?:[^#\s]*&)?c=[^&#\s]+/i;

export function isCampaignLink(payload: string): boolean {
  return CAMPAIGN_LINK.test(payload.trim());
}

// FNV-1a; good enough to make forged mock codes fail. Not cryptographic.
export function mockSign(ticketId: string, secret: string): string {
  let h = 0x811c9dc5;
  for (const ch of `${secret}:${ticketId}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).toUpperCase();
}
