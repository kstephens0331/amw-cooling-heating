// Cookieless GA4 configuration - Load after page interactive
// (Google Ads conversion config lives in src/utils/analytics.js initGA.)
window.dataLayer = window.dataLayer || [];
function gtag(){ dataLayer.push(arguments); }

var gaLoaded = false;

// Visitors arriving from a Google ad carry gclid/gbraid/wbraid in the URL. Load the
// tag right away for them, so the ad click is recorded before they move to another
// page. Everyone else keeps the 3s delay (optimizes TBT).
var fromAdClick = /[?&](gclid|gbraid|wbraid)=/.test(window.location.search);

if (fromAdClick) {
  loadGA();
} else if (document.readyState === 'complete') {
  setTimeout(loadGA, 3000);
} else {
  window.addEventListener('load', function() {
    setTimeout(loadGA, 3000);
  });
}

function loadGA() {
  if (gaLoaded) return;
  gaLoaded = true;
  var script = document.createElement('script');
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-PHMH5V5651';
  script.async = true;
  script.onload = function() {
    gtag('js', new Date());
    gtag('config', 'G-PHMH5V5651', {
      client_storage: 'none',
      anonymize_ip: true
    });
  };
  document.head.appendChild(script);
}

// Lets a call tap or form send load the tag immediately (see trackAdsConversion).
window.__amwLoadGtag = loadGA;
