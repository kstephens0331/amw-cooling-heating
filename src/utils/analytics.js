import { logger } from './logger';

export const pageview = (url) => {
  if (window.gtag) {
    window.gtag('config', 'G-PHMH5V5651', {
      page_path: url,
      client_storage: 'none',
    });
  } else {
    logger.debug('pageview', url);
  }
};

// Track a custom event (GA4 only). send_to keeps it from also going to Google
// Ads, which would turn it into a remarketing hit; Ads only gets conversions.
export const event = (action, params = {}) => {
  if (window.gtag) {
    window.gtag('event', action, { send_to: 'G-PHMH5V5651', ...params });
  } else {
    logger.debug('event', action, params);
  }
};

// GA4 Enhanced Measurement's automatic "outbound click" tracking does not fire on
// tel:/mailto: links (only on external http(s) links to other domains), so every
// click-to-call CTA needs to report this explicitly. `linkLocation` identifies which
// component/page the tap came from (e.g. "header", "hero_mobile", "footer").
export const trackPhoneClick = (linkLocation) => {
  event('phone_click', { link_location: linkLocation });
};

// Google Ads conversion tracking (account 805-067-5156).
// ADS_TAG_ID and the labels come from Google Ads > Goals > Conversions. Leave a
// value empty and that conversion simply is not sent.
//   lead:  contact form sent, or an online booking confirmed
//   phone: a tap on any tel: link (counted once per ad click in Google Ads)
export const ADS_TAG_ID = 'AW-18071760343';
const ADS_CONVERSION_LABELS = {
  lead: 'SHwNCOHk_cgdENfbpKlD', // "Website lead (form or booking)"
  phone: 'MuzMCOTk_cgdENfbpKlD', // "Website phone tap"
};

export const trackAdsConversion = (kind) => {
  if (typeof window === 'undefined') return;
  const label = ADS_CONVERSION_LABELS[kind];
  if (!ADS_TAG_ID || !label) return;
  // The Google tag normally loads 3s after the page; load it now so the
  // conversion is not lost if the visitor leaves right after.
  if (typeof window.__amwLoadGtag === 'function') window.__amwLoadGtag();
  if (window.gtag) {
    window.gtag('event', 'conversion', { send_to: `${ADS_TAG_ID}/${label}` });
  }
};

// A real lead (form sent or booking made): GA4 event plus the Google Ads conversion.
export const trackLead = (source) => {
  event('generate_lead', { lead_source: source });
  trackAdsConversion('lead');
};

export const initGA = () => {
  if (!window.gtag) return;
  window.gtag('js', new Date());
  window.gtag('config', 'G-PHMH5V5651', { client_storage: 'none' });
  // Google Ads: measurement only (no remarketing). Unlike GA4 this sets the
  // _gcl_aw cookie, which is how a later call or form is tied to the ad click.
  if (ADS_TAG_ID) {
    window.gtag('config', ADS_TAG_ID, {
      allow_ad_personalization_signals: false,
      send_page_view: false,
    });
  }
};