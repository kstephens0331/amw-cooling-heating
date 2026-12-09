import '../src/index.css';
import Head from 'next/head';
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import Navbar from '../src/components/Navbar';
import ErrorBoundary from '../src/components/ErrorBoundary';
import IncentiveBanner from '../src/components/IncentiveBanner';
import MobileCallBar from '../src/components/MobileCallBar';
import { initGA, pageview, trackAdsConversion } from '../src/utils/analytics';

// Lazy load interactive components
const InstantContact = dynamic(() => import('../src/components/InstantContact'), { ssr: false });
const ChatBot = dynamic(() => import('../src/components/ChatBot'), { ssr: false });

function MyApp({ Component, pageProps }) {
  const router = useRouter();

  useEffect(() => {
    initGA("cookieless");
  }, []);

  // Every tel: link on the site (buttons, footer, blog posts) counts as a phone
  // lead in Google Ads. One listener here instead of one per link, so new
  // phone links are covered automatically.
  useEffect(() => {
    const handleClick = (e) => {
      const link = e.target && e.target.closest ? e.target.closest('a[href^="tel:"]') : null;
      if (link) trackAdsConversion('phone');
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  useEffect(() => {
    const handleRouteChange = (url) => {
      // Links like /contact#book-a-service jump to that section; don't undo it.
      if (!url.includes('#')) window.scrollTo(0, 0);
      pageview(url);
    };

    router.events.on('routeChangeComplete', handleRouteChange);
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange);
    };
  }, [router.events]);

  return (
    <ErrorBoundary>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:image" content="https://amwairconditioning.com/assets/images/DSC_2135-1920.webp" />
        <meta property="og:image:width" content="1920" />
        <meta property="og:image:height" content="1027" />
        <meta property="og:image:alt" content="AMW Cooling & Heating HVAC service truck in Conroe TX" />
        <meta property="og:site_name" content="AMW Cooling & Heating" />
        <meta property="og:locale" content="en_US" />
        <meta name="twitter:image" content="https://amwairconditioning.com/assets/images/DSC_2135-1920.webp" />
        <meta name="twitter:image:alt" content="AMW Cooling & Heating HVAC service truck in Conroe TX" />
      </Head>
      {/* pb-16 on phones keeps the fixed call bar from covering the footer */}
      <div className="bg-white text-gray-800 font-sans pb-16 md:pb-0">
        <Navbar />
        <IncentiveBanner />
        <Component {...pageProps} />
        <InstantContact />
        <ChatBot />
        <MobileCallBar />
      </div>
    </ErrorBoundary>
  );
}

export default MyApp;
