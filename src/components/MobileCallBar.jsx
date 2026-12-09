import Link from 'next/link';
import { FaPhone, FaCalendarCheck } from 'react-icons/fa';
import { trackPhoneClick } from '../utils/analytics';

// Phones only: a call bar pinned to the bottom of every page, so calling is one
// tap away wherever the visitor scrolls. Desktop keeps the floating Call Now
// button (InstantContact).
const MobileCallBar = () => {
  return (
    <div
      className="fixed bottom-0 inset-x-0 z-50 md:hidden bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.12)] px-3 pt-2"
      style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}
      data-testid="mobile-call-bar"
    >
      <div className="flex gap-2">
        <a
          href="tel:+19363311339"
          onClick={() => trackPhoneClick('mobile_call_bar')}
          className="flex-[3] inline-flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-lg py-3 text-base"
          aria-label="Call AMW Cooling and Heating at (936) 331-1339"
        >
          <FaPhone className="w-4 h-4" aria-hidden="true" />
          Call (936) 331-1339
        </a>
        <Link
          href="/contact#book-a-service"
          className="flex-[2] inline-flex items-center justify-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-lg py-3 text-base"
        >
          <FaCalendarCheck className="w-4 h-4" aria-hidden="true" />
          Book
        </Link>
      </div>
    </div>
  );
};

export default MobileCallBar;
