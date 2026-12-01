import { trackedUrl, outboundRel, SPONSORED_REL } from '../utils/outboundLink';
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { C } from '../data/config';
import { Footer, Navbar, GlobalStyles, compressImage } from '../components/Layout';
import { FadeIn, Btn } from '../components/Shared';
import SEOHead from '../components/SEOHead';
import { toSlug } from '../utils/slugify';
import { buildBusinessSchema, localityFromAddress, regionFromAddress, regionName } from '../utils/businessSchema';
import { formatServiceAreas } from '../data/serviceAreas';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function formatPhone(phone) {
  if (!phone) return phone;
  const d = phone.replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') return `${d.slice(1,4)}-${d.slice(4,7)}-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0,3)}-${d.slice(3,6)}-${d.slice(6)}`;
  return phone;
}

// ─── Schema type map ────────────────────────────────────────────────────────
const SCHEMA_TYPES = {
  'Restaurant': 'Restaurant', 'Bar': 'BarOrPub', 'Real Estate': 'RealEstateAgent', 'Insurance': 'InsuranceAgency',
  'Marina': 'Marina', 'Retail': 'Store', 'Hotel': 'LodgingBusiness',
  'Vacation Rental': 'LodgingBusiness', 'Food Truck': 'FoodEstablishment',
  'Winery': 'Winery', 'Art Gallery': 'ArtGallery', 'Bakery': 'Bakery',
  'Cafe': 'CafeOrCoffeeShop', 'Auto': 'AutoRepair', 'Beauty': 'BeautySalon',
  'Fitness': 'SportsActivityLocation',
};

// Maps needs a town. Only add Manitou Beach when the address has none of its own.
const mapsAddress = (address) => (/\b(MI|Michigan)\b/i.test(address) ? address : `${address}, Manitou Beach, MI`);

// ─── Category → accent colour ───────────────────────────────────────────────
const CAT_COLORS = {
  'Restaurant': C.sunset,   'Bar': C.driftwood,      'Real Estate': '#5B8A6E',
  'Marina': C.lakeBlue,     'Retail': '#C06FA0',     'Hotel': C.sageDark,
  'Vacation Rental': C.sageDark, 'Food Truck': '#E07B39', 'Winery': '#7D6EAA',
  'Art Gallery': '#C06FA0', 'Service': C.sage,        'Other': C.textMuted,
  'Electrician': C.lakeBlue, 'Contractor': '#8B7355', 'Beauty': '#C06FA0',
};

export default function BusinessProfilePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stickyVisible, setStickyVisible] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteForm, setQuoteForm] = useState({ name: '', phone: '', message: '' });
  const [quoteSent, setQuoteSent] = useState(false);

  // ── Setup mode (fresh signup redirect) ──────────────────────────────────
  const [setupMode, setSetupMode] = useState(false);

  // ── Claim flow ──────────────────────────────────────────────────────────
  const [claimToken, setClaimToken] = useState(null);
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimStep, setClaimStep] = useState('phone'); // 'phone' | 'code'
  const [claimPhone, setClaimPhone] = useState('');
  const [claimCode, setClaimCode] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimError, setClaimError] = useState('');

  // ── Demo tier comparison tabs ────────────────────────────────────────────
  const [demoTabs, setDemoTabs] = useState([]);

  // ── Google reviews ──────────────────────────────────────────────────────
  const [googleData, setGoogleData] = useState(null);

  // ── Profile report card (owner only) ────────────────────────────────────
  const [reportCard, setReportCard] = useState(null);
  const [reportCardDismissed, setReportCardDismissed] = useState(false);

  // ── Edit mode ───────────────────────────────────────────────────────────
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editHours, setEditHours] = useState({});
  const [heroFile, setHeroFile] = useState(null);
  const [heroPreview, setHeroPreview] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSaved, setEditSaved] = useState(false);
  const heroFileRef = useRef();
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const logoFileRef = useRef();
  const [gallerySlots, setGallerySlots] = useState(Array(6).fill(null).map(() => ({ url: null, file: null, preview: null })));
  const galleryFileRefs = useRef(Array(6).fill(null));
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const stored = localStorage.getItem(`mb-claim-${slug}`);
    if (stored) setClaimToken(stored);

    // Detect setup mode (fresh signup redirect from Stripe)
    const params = new URLSearchParams(window.location.search);

    // Monthly report card text: swap the signed link for the owner token, and keep it out of the address bar
    const ownerLink = params.get('owner');
    if (ownerLink) {
      window.history.replaceState({}, '', window.location.pathname);
      fetch('/api/verify-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, ownerLink }),
      })
        .then(r => r.json())
        .then(d => {
          if (!d.ok || !d.claimToken) return;
          localStorage.setItem(`mb-claim-${slug}`, d.claimToken);
          setClaimToken(d.claimToken);
        })
        .catch(() => {});
    }

    const isSetup = params.get('setup') === 'true';
    if (isSetup) {
      setSetupMode(true);
      window.history.replaceState({}, '', window.location.pathname);
    }

    let cancelled = false;
    let attempts = 0;

    const loadBusiness = () => {
      fetch('/api/businesses')
        .then(r => r.json())
        .then(data => {
          if (cancelled) return;
          const all = [
            ...(data.premium || []), ...(data.featured || []),
            ...(data.enhanced || []), ...(data.free || []),
            ...(data.samples || []),
          ];
          const biz = all.find(b => toSlug(b.name) === slug) || null;
          if (data.samples?.length > 1) {
            const tierOrder = ['enhanced', 'featured', 'premium'];
            setDemoTabs([...data.samples].sort((a, b) => tierOrder.indexOf(a.tier) - tierOrder.indexOf(b.tier)));
          }
          if (biz) {
            setBusiness(biz);
            if (biz.googlePlaceId) {
              fetch(`/api/google-places?placeId=${encodeURIComponent(biz.googlePlaceId)}`)
                .then(r => r.ok ? r.json() : null)
                .then(d => { if (d?.rating) setGoogleData(d); })
                .catch(() => {});
            }
            setEditForm({
              description: biz.description || '',
              phone: biz.phone || '',
              website: biz.website || '',
              address: biz.address || '',
              googlePlaceId: biz.googlePlaceId || '',
              socialInstagram: biz.socialInstagram || '',
              socialFacebook: biz.socialFacebook || '',
              tagline: biz.tagline || '',
              accentColor: biz.accentColor || '',
              emergency: biz.emergency || false,
            });
            setEditHours(biz.hours || {});
            if (biz.heroPhoto) setHeroPreview(biz.heroPhoto);
            if (biz.logo) setLogoPreview(biz.logo);
            const gal = biz.gallery || [];
            setGallerySlots(Array(6).fill(null).map((_, i) => ({ url: gal[i] || null, file: null, preview: gal[i] || null })));
            setLoading(false);
            // In setup mode, auto-open the claim modal after the page settles
            if (isSetup && !localStorage.getItem(`mb-claim-${slug}`)) {
              setTimeout(() => setClaimOpen(true), 900);
            }
          } else if (isSetup && attempts < 8) {
            // Webhook may not have fired yet - retry every 2s for up to 16s
            attempts++;
            setTimeout(loadBusiness, 2000);
          } else {
            setLoading(false);
          }
        })
        .catch(() => { if (!cancelled) setLoading(false); });
    };

    loadBusiness();
    return () => { cancelled = true; };
  }, [slug]);

  // Fetch report card when owner is verified
  useEffect(() => {
    if (!claimToken || !slug) return;
    const dismissed = sessionStorage.getItem(`mb-rc-dismissed-${slug}`);
    if (dismissed) { setReportCardDismissed(true); return; }
    fetch(`/api/profile-report-card?slug=${encodeURIComponent(slug)}&claimToken=${encodeURIComponent(claimToken)}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setReportCard(d); })
      .catch(() => {});
  }, [claimToken, slug]);

  // Captured on first render, before the ?owner= link is swapped out of the address bar,
  // so an owner opening their own page is left out of the visit count.
  const ownerVisitRef = useRef((() => {
    try {
      return new URLSearchParams(window.location.search).has('owner') || !!localStorage.getItem(`mb-claim-${slug}`);
    } catch { return false; }
  })());

  useEffect(() => {
    if (business?.id) {
      fetch('/api/track-view', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: 'business', slug, wd: !!navigator.webdriver, owner: ownerVisitRef.current }) }).catch(() => {});
    }
  }, [business?.id]);

  // Show sticky action bar after scrolling past hero
  useEffect(() => {
    const onScroll = () => setStickyVisible(window.scrollY > 320);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // ── Claim handlers ──────────────────────────────────────────────────────
  const handleClaimPhone = async e => {
    e.preventDefault();
    if (!claimPhone.trim()) return;
    setClaimLoading(true);
    setClaimError('');
    try {
      const res = await fetch('/api/claim-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, phone: claimPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send code');
      setClaimStep('code');
    } catch (err) {
      setClaimError(err.message);
    } finally {
      setClaimLoading(false);
    }
  };

  const handleClaimCode = async e => {
    e.preventDefault();
    if (!claimCode.trim()) return;
    setClaimLoading(true);
    setClaimError('');
    try {
      const res = await fetch('/api/verify-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, phone: claimPhone.trim(), code: claimCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Invalid code');
      localStorage.setItem(`mb-claim-${slug}`, data.claimToken);
      setClaimToken(data.claimToken);
      setClaimOpen(false);
      setClaimStep('phone');
      setClaimCode('');
      setEditOpen(true);
    } catch (err) {
      setClaimError(err.message);
    } finally {
      setClaimLoading(false);
    }
  };

  // ── Edit handlers ────────────────────────────────────────────────────────
  const handleHeroChange = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHeroFile(file);
    const { base64 } = await compressImage(file, 1400, 0.85);
    setHeroPreview(`data:image/jpeg;base64,${base64}`);
  };

  const handleLogoChange = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    const { base64 } = await compressImage(file, 600, 0.9);
    setLogoPreview(`data:image/jpeg;base64,${base64}`);
  };

  const handleEditSave = async e => {
    e.preventDefault();
    setEditLoading(true);
    setEditError('');
    try {
      let heroPhotoUrl = business?.heroPhoto || null;
      if (heroFile) {
        const { base64, filename } = await compressImage(heroFile, 1400, 0.85);
        const uploadRes = await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: base64, filename: `hero-${filename}`, contentType: 'image/jpeg', folder: 'business-photos' }),
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadData.error || 'Photo upload failed');
        heroPhotoUrl = uploadData.url;
      }
      let logoUrl = business?.logo || null;
      if (logoFile) {
        const { base64, filename } = await compressImage(logoFile, 600, 0.9);
        const uploadRes = await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: base64, filename: `logo-${filename}`, contentType: 'image/jpeg', folder: 'business-logos' }),
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadData.error || 'Logo upload failed');
        logoUrl = uploadData.url;
      }
      // Upload any new gallery images in parallel
      const galleryUploadResults = await Promise.all(
        gallerySlots.map(async (slot, i) => {
          if (slot.file) {
            const { base64, filename } = await compressImage(slot.file, 1200, 0.85);
            const uploadRes = await fetch('/api/upload-image', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ data: base64, filename: `gallery-${i}-${filename}`, contentType: 'image/jpeg', folder: 'business-gallery' }),
            });
            const uploadData = await uploadRes.json();
            return uploadRes.ok ? uploadData.url : slot.url;
          }
          return slot.url;
        })
      );
      const finalGallery = galleryUploadResults.filter(Boolean);

      const res = await fetch('/api/self-edit-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          claimToken,
          ...editForm,
          hours: Object.keys(editHours).length ? JSON.stringify(editHours) : undefined,
          heroPhotoUrl,
          logoUrl,
          gallery: JSON.stringify(finalGallery),
        }),
      });
      const data = await res.json();

      // Stale/expired claim token: don't just show the error text - there's no other
      // path back to phone verification once a token is stuck in localStorage (see
      // RUNBOOK-claim-tokens.md). Clear it and re-open the claim flow automatically
      // so the owner can re-verify without needing dev-tools instructions. Fixed 2026-07-01
      // after The Lakes Print Shop hit this with no way to recover via the UI.
      if (res.status === 403) {
        localStorage.removeItem(`mb-claim-${slug}`);
        setClaimToken(null);
        setEditOpen(false);
        setClaimPhone(business?.phone || '');
        setClaimStep('phone');
        setClaimError('Your verification expired. Please re-verify your phone number to continue editing.');
        setClaimOpen(true);
        setEditLoading(false);
        return;
      }

      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
      setEditSaved(true);
      setEditOpen(false);
      // Refresh business data
      const refresh = await fetch('/api/businesses').then(r => r.json());
      const all = [...(refresh.premium || []), ...(refresh.featured || []), ...(refresh.enhanced || []), ...(refresh.free || [])];
      const updated = all.find(b => toSlug(b.name) === slug);
      if (updated) setBusiness(updated);
      setTimeout(() => setEditSaved(false), 4000);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handleGalleryChange = (i, file) => {
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setGallerySlots(slots => { const next = [...slots]; next[i] = { ...next[i], file, preview }; return next; });
  };
  const removeGallerySlot = (i) => {
    setGallerySlots(slots => { const next = [...slots]; next[i] = { url: null, file: null, preview: null }; return next; });
  };

  const handleQuote = async e => {
    e.preventDefault();
    if (!quoteForm.name || !quoteForm.phone) return;
    if (business?.email) {
      window.location.href = `mailto:${business.email}?subject=Quote Request - ${business.name}&body=Name: ${quoteForm.name}%0APhone: ${quoteForm.phone}%0A%0A${quoteForm.message}`;
    }
    setQuoteSent(true);
    setQuoteOpen(false);
  };

  // A service-area business has no address the public should visit: contractors,
  // photographers, mobile vendors. It must never be offered directions, even when
  // its category would normally get them (a market honey seller is Shopping & Gifts).
  const isServiceArea = business
    ? business.businessType === 'Service Area' || business.businessType === 'Mobile & Markets'
    : false;

  // Schema comes from the shared builder so the client and the edge middleware
  // (which serves JS-less crawlers) can never drift apart again.
  const schema = buildBusinessSchema(business);

  const scrollTo = id => { window.location.href = '/#' + id; };
  const accent = business ? (business.accentColor || CAT_COLORS[business.category] || C.sage) : C.sage;

  // Category archetype → primary action. Services quote, hospitality books, retail/destination gets directions.
  const RETAIL_CATS = ['Food & Drink', 'Food Truck', 'Breweries & Wineries', 'Shopping & Gifts', 'Arts & Culture'];
  const HOSPITALITY_CATS = ['Places to Stay', 'Rentals & Recreation', 'Events & Venues', 'Activities', 'Health & Beauty'];
  const actionType = business
    ? (isServiceArea ? 'quote'
      : RETAIL_CATS.includes(business.category) ? 'directions'
      : HOSPITALITY_CATS.includes(business.category) ? 'book'
      : 'quote')
    : 'quote';
  const actionCopy = {
    quote:      { label: 'Get a Quote',  title: 'Get a Quote',  placeholder: 'Describe the job or service…',       toast: '✓ Quote request sent' },
    book:       { label: 'Book',         title: 'Request a Booking', placeholder: 'Dates, party size, or details…', toast: '✓ Booking request sent' },
    directions: { label: 'Directions' },
  }[actionType];
  const mapsHref = business?.address && !isServiceArea
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapsAddress(business.address))}`
    : null;
  // What sits under the business name: a street address for a storefront, or an
  // honest coverage statement for someone who travels.
  const locationLine = business
    ? (isServiceArea
        ? (formatServiceAreas(business.serviceAreas, business.serviceArea) || 'Serving Manitou Beach & the Irish Hills')
        : business.address)
    : '';

  const hasActions = business && (business.phone || business.email || business.website || (actionType === 'directions' && business.address));
  const autoDesc = business
    ? `${business.name} is a ${(business.category || 'local business').toLowerCase()} serving Manitou Beach, Devils Lake, and the Irish Hills area of Michigan.`
    : '';

  // -- Claimed / paid-tier gating ------------------------------------------
  // The API (api/businesses.js) does not return a per-listing "claimed" flag -
  // ownership is only ever known to the current browser via the HMAC claimToken
  // stored after phone verification (see handleClaimCode above). A listing on a
  // paid tier ('featured' | 'premium') only gets there via a completed Stripe
  // checkout (see api/stripe-webhook.js), which is itself proof the business is
  // real and being paid for - so paid tier doubles as a server-verified proxy
  // for "claimed" even when the current visitor's browser has no claimToken.
  // Ops/upsell/claim nag UI must never show to visitors of a claimed OR paid
  // listing (spec: premium-profiles-spec.md section A.2).
  const isPaidTier = business && ['featured', 'premium'].includes(business.tier);
  const isClaimed = Boolean(claimToken) || isPaidTier;
  const hasCoverImage = Boolean(business?.heroVideo || business?.heroPhoto);

  return (
    <div style={{ fontFamily: "'Libre Franklin', sans-serif", background: C.cream, color: C.text, overflowX: 'hidden', minHeight: '100vh' }}>
      <GlobalStyles />

      {/* ── Inline styles for profile-specific classes ── */}
      <style>{`
        .bp-hero-img { width: 100%; height: 380px; object-fit: cover; display: block; }
        @media (min-width: 640px) { .bp-hero-img { height: 540px; } }

        .bp-hero-identity {
          position: absolute; bottom: 0; left: 0; right: 0;
          padding: 0 20px 28px;
        }
        @media (min-width: 640px) { .bp-hero-identity { padding: 0 36px 40px; } }

        .bp-hero-logo { width: 140px; height: 140px; }
        @media (min-width: 640px) { .bp-hero-logo { width: 160px; height: 160px; } }

        .bp-cred-strip {
          display: flex; align-items: center; justify-content: space-between;
          flex-wrap: wrap; gap: 8px;
          padding: 13px 20px; background: #fff;
          border-bottom: 1px solid ${C.sand};
        }
        @media (min-width: 640px) { .bp-cred-strip { padding: 13px 36px; } }

        .bp-photo-strip {
          display: flex; gap: 8px; overflow-x: auto;
          padding: 0 16px 4px; scrollbar-width: none;
        }
        .bp-photo-strip::-webkit-scrollbar { display: none; }
        .bp-photo-strip-item {
          flex-shrink: 0; width: 200px; height: 140px;
          border-radius: 12px; overflow: hidden; cursor: pointer;
        }
        @media (min-width: 640px) { .bp-photo-strip-item { width: 260px; height: 178px; } }

        .bp-section-card {
          background: #fff; border-radius: 16px;
          box-shadow: 0 2px 20px rgba(0,0,0,0.06);
          padding: 24px; margin-bottom: 14px;
          border-top: 3px solid ${accent};
        }
        @media (min-width: 640px) { .bp-section-card { padding: 28px 32px; } }

        .bp-gallery-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
        @media (min-width: 640px) { .bp-gallery-grid { grid-template-columns: repeat(3, 1fr); } }
        .bp-gallery-slot { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }

        .bp-action-btn {
          flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center;
          gap: 8px; padding: 16px 14px; border-radius: 50px; font-size: 15px;
          font-weight: 700; font-family: "'Libre Franklin', sans-serif";
          text-decoration: none; border: none; cursor: pointer;
          transition: filter 0.15s, transform 0.12s, box-shadow 0.15s;
          box-shadow: 0 4px 14px rgba(0,0,0,0.14);
          letter-spacing: 0.2px;
        }
        .bp-action-btn:active { transform: scale(0.97); filter: brightness(0.93); }
        .bp-action-btn:hover { box-shadow: 0 6px 20px rgba(0,0,0,0.2); }

        .bp-hours-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        @media (min-width: 480px) { .bp-hours-grid { grid-template-columns: repeat(4, 1fr); } }

        .bp-review-card {
          background: ${C.warmWhite}; border-radius: 12px;
          padding: 16px 18px; border-left: 3px solid ${accent}60;
          font-size: 14px; line-height: 1.75; color: ${C.textLight};
          font-style: italic; font-family: "'Libre Baskerville', serif";
        }

        .bp-sticky {
          position: fixed; bottom: 0; left: 0; right: 0; z-index: 200;
          background: rgba(250,246,239,0.95); backdrop-filter: blur(16px);
          border-top: 1px solid ${C.sand};
          padding: 12px 16px calc(18px + env(safe-area-inset-bottom, 0px)); display: flex; gap: 10px;
          transform: translateY(100%); transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1);
          box-shadow: 0 -8px 32px rgba(0,0,0,0.12);
        }
        .bp-sticky.visible { transform: translateY(0); }
        /* Desktop: float as a centered pill instead of a full-bleed bar, and stop
           translating it off past its own height so it never overlaps the footer. */
        @media (min-width: 900px) {
          .bp-sticky {
            left: 50%; right: auto; bottom: 20px;
            width: calc(100% - 48px); max-width: 720px;
            transform: translate(-50%, calc(100% + 40px));
            border-top: none; border: 1px solid ${C.sand};
            border-radius: 100px; padding: 14px 22px;
            box-shadow: 0 12px 40px rgba(0,0,0,0.18);
          }
          .bp-sticky.visible { transform: translate(-50%, 0); }
        }

        .bp-section-label {
          font-size: 10px; font-weight: 800; letter-spacing: 2px;
          text-transform: uppercase; color: ${accent};
          margin-bottom: 16px; font-family: "'Libre Franklin', sans-serif";
        }

        .bp-quote-overlay {
          position: fixed; inset: 0; z-index: 300;
          background: rgba(10,18,24,0.65); backdrop-filter: blur(4px);
          display: flex; align-items: flex-end; justify-content: center;
        }
        @media (min-width: 640px) { .bp-quote-overlay { align-items: center; } }
        .bp-quote-sheet {
          background: #fff; width: 100%; max-width: 520px;
          border-radius: 20px 20px 0 0; padding: 28px 24px calc(40px + env(safe-area-inset-bottom, 0px));
          animation: slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1);
          overflow-y: auto; max-height: 90dvh;
        }
        @media (min-width: 640px) { .bp-quote-sheet { border-radius: 20px; margin: 0 16px; padding: 32px; max-height: none; } }
        @keyframes slideUp {
          from { transform: translateY(40px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .bp-input {
          width: 100%; padding: 12px 14px; border-radius: 8px;
          border: 1.5px solid ${C.sand}; background: ${C.warmWhite};
          font-family: "'Libre Franklin', sans-serif"; font-size: 15px;
          color: ${C.text}; box-sizing: border-box; outline: none;
          transition: border-color 0.15s;
        }
        .bp-input:focus { border-color: ${C.lakeBlue}; background: #fff; }

        .bp-claim-overlay {
          position: fixed; inset: 0; z-index: 300;
          background: rgba(10,18,24,0.65); backdrop-filter: blur(4px);
          display: flex; align-items: flex-end; justify-content: center;
        }
        @media (min-width: 640px) { .bp-claim-overlay { align-items: center; } }

        .bp-claim-sheet {
          background: #fff; width: 100%; max-width: 480px;
          border-radius: 20px 20px 0 0; padding: 28px 24px calc(44px + env(safe-area-inset-bottom, 0px));
          animation: slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1);
          overflow-y: auto; max-height: 90dvh;
        }
        @media (min-width: 640px) {
          .bp-claim-sheet { border-radius: 20px; margin: 0 16px; padding: 32px; max-height: none; }
        }

        .bp-edit-overlay {
          position: fixed; inset: 0; z-index: 300;
          background: rgba(10,18,24,0.72); backdrop-filter: blur(4px);
          display: flex; align-items: flex-end; justify-content: center;
        }
        @media (min-width: 640px) { .bp-edit-overlay { align-items: center; } }

        .bp-edit-sheet {
          background: #fff; width: 100%; max-width: 560px;
          border-radius: 20px 20px 0 0;
          padding: 28px 24px calc(52px + env(safe-area-inset-bottom, 0px));
          animation: slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1);
          margin-top: auto;
          overflow-y: auto;
          max-height: 92dvh;
        }
        @media (min-width: 640px) {
          .bp-edit-sheet { border-radius: 20px; margin: 24px 16px; padding: 32px; max-height: 90dvh; overflow-y: auto; }
        }

        .bp-hours-editor { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        @media (min-width: 440px) { .bp-hours-editor { grid-template-columns: repeat(3, 1fr); } }
        @media (min-width: 600px) { .bp-hours-editor { grid-template-columns: repeat(4, 1fr); } }
      `}</style>

      {business && (
        <SEOHead
          title={`${business.name} - ${business.category || 'Local Business'}, ${localityFromAddress(business.address)} ${regionName(regionFromAddress(business.address))}`}
          description={business.description ? business.description.substring(0, 155) : autoDesc}
          path={`/business/${slug}`}
          ogImage={business.logo || undefined}
          ogType="website"
          schema={[schema, ...(business.geoFaq ? [{ "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": business.geoFaq }] : [])].filter(Boolean)}
          breadcrumbs={[
            { name: 'Home', path: '/' },
            { name: 'Businesses', path: '/business' },
            { name: business.name, path: `/business/${slug}` },
          ]}
        />
      )}

      <Navbar activeSection="" scrollTo={scrollTo} isSubPage />

      {/* ── LOADING ── */}
      {loading && (
        <div style={{ paddingTop: 100, textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', border: `3px solid ${C.sand}`, borderTopColor: C.sage, animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: 16, color: C.textMuted }}>
              {setupMode ? 'Setting up your profile...' : 'Loading…'}
            </span>
            {setupMode && (
              <span style={{ fontSize: 14, color: C.textMuted, maxWidth: 280, lineHeight: 1.6 }}>
                This takes a few seconds the first time.
              </span>
            )}
          </div>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {/* ── NOT FOUND ── */}
      {!loading && !business && (
        <div style={{ paddingTop: 120, textAlign: 'center', padding: '120px 24px 80px' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🏖️</div>
          <h1 style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 24, color: C.dusk, marginBottom: 10 }}>
            Listing not found
          </h1>
          <p style={{ color: C.textMuted, fontSize: 17, marginBottom: 32, maxWidth: 360, margin: '0 auto 32px' }}>
            This listing may have been removed, or the URL has a typo. Head back to browse all businesses.
          </p>
          <button
            onClick={() => navigate('/business')}
            style={{ background: C.sage, color: '#fff', border: 'none', borderRadius: 10, padding: '13px 28px', cursor: 'pointer', fontSize: 17, fontWeight: 600, fontFamily: "'Libre Franklin', sans-serif" }}
          >
            Browse All Businesses
          </button>
        </div>
      )}

      {/* ── PROFILE ── */}
      {!loading && business && (
        <>
          {/* Setup welcome banner - shown after fresh signup */}
          {setupMode && !claimToken && (
            <div style={{
              background: C.sage, padding: '14px 20px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 12, flexWrap: 'wrap',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 18 }}>🎉</span>
                <div>
                  <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: 16, fontWeight: 700, color: '#fff' }}>
                    Your profile is live!
                  </span>
                  <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, color: 'rgba(255,255,255,0.8)', marginLeft: 8 }}>
                    Verify your number to start editing it.
                  </span>
                </div>
              </div>
              <button
                onClick={() => { setClaimOpen(true); setClaimStep('phone'); setClaimError(''); }}
                style={{
                  background: '#fff', color: C.sageDark, border: 'none', borderRadius: 8,
                  padding: '8px 18px', cursor: 'pointer', fontSize: 15, fontWeight: 700,
                  fontFamily: "'Libre Franklin', sans-serif", flexShrink: 0,
                }}
              >
                Verify my number
              </button>
            </div>
          )}
          {setupMode && claimToken && (
            <div style={{
              background: C.sageDark, padding: '12px 20px',
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <span style={{ fontSize: 16 }}>✓</span>
              <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, color: '#fff' }}>
                You're all set. Use the Edit button below to update your profile anytime.
              </span>
            </div>
          )}

          {/* ── Profile Report Card (owner only) ── */}
          {claimToken && reportCard && !reportCardDismissed && (
            <div style={{ background: '#fff', borderBottom: `1px solid ${C.sand}`, padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: 14, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.sage }}>Your Profile Report Card</span>
                    <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: 14, color: C.textMuted }}>{reportCard.score}% complete</span>
                  </div>
                  {/* Completion bar */}
                  <div style={{ background: C.sand, borderRadius: 4, height: 6, marginBottom: 10, overflow: 'hidden' }}>
                    <div style={{ width: `${reportCard.score}%`, height: '100%', background: reportCard.score >= 80 ? C.sage : reportCard.score >= 50 ? C.driftwood : C.sunset, borderRadius: 4, transition: 'width 0.6s ease' }} />
                  </div>
                  {/* Haiku nudge */}
                  {reportCard.nudge && (
                    <p style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, color: C.textLight, margin: '0 0 8px', lineHeight: 1.6 }}>
                      {reportCard.nudge}
                    </p>
                  )}
                  {/* Top 3 gaps: open the editor, or watch the how-to video when one is posted */}
                  {(reportCard.gaps?.length ? reportCard.gaps : reportCard.topGap ? [reportCard.topGap] : []).map(g => (
                    <div key={g.label} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 16, borderTop: `1px solid ${C.sand}` }}>
                      <button
                        onClick={() => setEditOpen(true)}
                        style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, color: C.lakeBlue, background: 'none', border: 'none', padding: 0, minHeight: 44, cursor: 'pointer', textAlign: 'left', flex: '1 1 auto' }}
                      >
                        Add {g.label} <span style={{ fontWeight: 400, color: C.textMuted }}>+{g.points} pts</span> →
                      </button>
                      {g.howto?.url && (
                        <a
                          href={g.howto.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, color: C.sage, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}
                        >
                          ▶ Watch how
                        </a>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => { setReportCardDismissed(true); sessionStorage.setItem(`mb-rc-dismissed-${slug}`, '1'); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.textMuted, fontSize: 18, lineHeight: 1, padding: 0, flexShrink: 0, width: 44, height: 44, margin: '-12px -12px 0 0' }}
                  aria-label="Dismiss report card"
                >×</button>
              </div>
            </div>
          )}

          {/* ── Hero ── */}
          <div style={{ position: 'relative', paddingTop: 64, background: C.dusk, borderTop: business.tier === 'premium' ? '3px solid #C9A84C' : 'none' }}>
            {business.heroVideo ? (
              <video
                src={business.heroVideo}
                autoPlay muted loop playsInline
                className="bp-hero-img"
                style={{ objectPosition: 'center center' }}
              />
            ) : business.heroPhoto ? (
              <img
                src={business.heroPhoto}
                alt={`${business.name} - ${business.category} in Manitou Beach, Michigan`}
                className="bp-hero-img"
                style={{ objectPosition: 'center center' }}
                fetchpriority="high"
                loading="eager"
              />
            ) : (
              // Branded fallback - never a flat void. Layered night->lakeDark
              // gradient over the existing Devils Lake texture image, with the
              // same slow Ken Burns drift used for other hero fallbacks across
              // the site (see .ken-burns-bg in components/Layout.jsx GlobalStyles -
              // it already no-ops under prefers-reduced-motion).
              <div className="bp-hero-img" style={{ position: 'relative', overflow: 'hidden' }}>
                <div
                  className="ken-burns-bg"
                  style={{
                    position: 'absolute', inset: '-4%', backgroundImage: 'url(/images/explore-devils-lake.webp)',
                    backgroundSize: 'cover', backgroundPosition: 'center 55%', opacity: 0.4,
                  }}
                />
                <div style={{
                  position: 'absolute', inset: 0,
                  background: `linear-gradient(145deg, ${accent}cc 0%, ${C.night}f2 55%, ${C.lakeDark}f2 100%)`,
                }} />
              </div>
            )}

            {/* Video hero upsell tag - only on demo profiles */}
            {business.heroVideo && demoTabs.length > 1 && demoTabs.some(t => t.id === business.id) && (
              <div style={{
                position: 'absolute', top: 112, right: 14, zIndex: 10,
                background: 'rgba(5,12,18,0.72)', backdropFilter: 'blur(14px)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 10, padding: '10px 14px', maxWidth: 210,
              }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 3, fontFamily: "'Libre Franklin', sans-serif" }}>
                  🎬 Want a video hero like this?
                </div>
                <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.65)', lineHeight: 1.5, fontFamily: "'Libre Franklin', sans-serif", marginBottom: 8 }}>
                  We film, edit, and host it for you. One-time.
                </div>
                <a
                  href="/business#contact"
                  style={{
                    display: 'block', textAlign: 'center',
                    background: '#C9A84C', color: '#1A2830',
                    borderRadius: 7, padding: '7px 0',
                    fontSize: 14, fontWeight: 800, textDecoration: 'none',
                    fontFamily: "'Libre Franklin', sans-serif", letterSpacing: 0.2,
                  }}
                >
                  $200 - Ask us about it →
                </a>
              </div>
            )}

            {/* Deep scrim for text legibility */}
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0, height: '80%',
              background: 'linear-gradient(to top, rgba(5,12,18,0.88) 0%, rgba(5,12,18,0.45) 45%, transparent 100%)',
              pointerEvents: 'none',
            }} />

            {/* Back button */}
            <button
              onClick={() => navigate('/business')}
              style={{
                position: 'absolute', top: 80, left: 16,
                background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.18)', color: '#fff',
                borderRadius: 20, padding: '7px 14px 7px 10px',
                cursor: 'pointer', fontSize: 15, fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: 5,
                fontFamily: "'Libre Franklin', sans-serif",
              }}
            >
              ← Businesses
            </button>

            {/* Identity overlay - name lives on the photo */}
            <div className="bp-hero-identity">
              {/* Logo thumbnail */}
              {business.logo && (
                <div className="bp-hero-logo" style={{
                  borderRadius: 24, marginBottom: 16,
                  border: '2.5px solid rgba(255,255,255,0.32)',
                  boxShadow: '0 0 0 6px rgba(255,255,255,0.08), 0 10px 30px rgba(0,0,0,0.35)',
                  background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)',
                  overflow: 'hidden', flexShrink: 0,
                }}>
                  <img src={business.logo} alt={business.name}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 14 }} />
                </div>
              )}

              {/* Category + tier chips */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                <span style={{
                  background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)',
                  color: '#fff', borderRadius: 20, padding: '4px 12px',
                  fontSize: 13, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase',
                  border: '1px solid rgba(255,255,255,0.2)',
                }}>
                  {business.category || 'Local Business'}
                </span>
                {business.tier === 'premium' && (
                  <span style={{
                    background: 'rgba(201,168,76,0.25)', backdropFilter: 'blur(10px)',
                    color: '#F5D98A', borderRadius: 20, padding: '4px 12px',
                    fontSize: 13, fontWeight: 700, letterSpacing: 0.5,
                    border: '1px solid rgba(245,217,138,0.35)',
                  }}>
                    ⭐ Front and Center
                  </span>
                )}
                {business.tier === 'featured' && (
                  <span style={{
                    background: 'rgba(91,126,149,0.3)', backdropFilter: 'blur(10px)',
                    color: '#A8D4EC', borderRadius: 20, padding: '4px 12px',
                    fontSize: 13, fontWeight: 700, letterSpacing: 0.5,
                    border: '1px solid rgba(168,212,236,0.3)',
                  }}>
                    ✓ Highlighted
                  </span>
                )}
              </div>

              {/* Business name - the hero moment */}
              <h1 style={{
                fontFamily: "'Libre Baskerville', serif",
                fontSize: 'clamp(2.5rem, 6vw, 4rem)',
                fontWeight: 700, color: '#fff', margin: '0 0 10px', lineHeight: 1.1,
                textShadow: '0 2px 16px rgba(0,0,0,0.5)',
              }}>
                {business.name}
              </h1>

              {/* Tagline */}
              {business.tagline && (
                <p style={{
                  margin: 0, fontSize: 'clamp(14px, 3.2vw, 17px)',
                  color: 'rgba(255,255,255,0.82)', fontStyle: 'italic',
                  fontFamily: "'Libre Baskerville', serif", lineHeight: 1.4,
                  textShadow: '0 1px 8px rgba(0,0,0,0.4)',
                }}>
                  {business.tagline}
                </p>
              )}
            </div>
          </div>

          {/* ── Credibility strip ── */}
          <div className="bp-cred-strip">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: C.textMuted, fontSize: 15 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                <span>{isServiceArea ? locationLine : `${localityFromAddress(business.address)}, ${regionFromAddress(business.address)}`}</span>
              </div>
              {/* Storefronts show the street address next to the locality. Skip it when
                  the address already repeats the locality, which read as
                  "Manitou Beach, MI · Manitou Beach, MI". */}
              {!isServiceArea && business.address && !/manitou beach/i.test(business.address.trim()) && (
                <>
                  <span style={{ color: C.sand, fontSize: 13 }}>·</span>
                  <span style={{ fontSize: 15, color: C.textMuted }}>{business.address}</span>
                </>
              )}
              {isServiceArea && (
                <span style={{
                  display: 'inline-flex', alignItems: 'center',
                  background: `${C.sage}12`, border: `1px solid ${C.sage}30`,
                  borderRadius: 20, padding: '3px 10px',
                  fontSize: 13, fontWeight: 700, color: C.sageDark,
                }}>
                  {business.businessType === 'Mobile & Markets' ? 'Markets & events' : 'We come to you'}
                </span>
              )}
              {business.emergency && (
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  background: '#FFF3F0', border: '1px solid #F5C6BB',
                  borderRadius: 20, padding: '3px 10px',
                  fontSize: 13, fontWeight: 700, color: '#C0392B',
                }}>
                  🔴 24/7 Emergency
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
              {googleData?.rating && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#FBBF24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                  <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{googleData.rating}</span>
                  {googleData.reviewCount > 0 && (
                    <span style={{ fontSize: 14, color: C.textMuted }}>({googleData.reviewCount})</span>
                  )}
                </div>
              )}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: `${C.sage}12`, border: `1px solid ${C.sage}30`,
                borderRadius: 20, padding: '4px 10px',
              }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.sage} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <span style={{ fontSize: 13, fontWeight: 700, color: C.sageDark, letterSpacing: 0.2 }}>Verified</span>
              </div>
            </div>
          </div>

          {/* ── Demo tier comparison strip ── */}
          {demoTabs.length > 1 && demoTabs.some(t => t.id === business.id) && (
            <div style={{
              background: C.warmWhite, borderBottom: `1px solid ${C.sand}`,
              padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
            }}>
              <span style={{
                fontSize: 13, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase',
                color: C.textMuted, flexShrink: 0, fontFamily: "'Libre Franklin', sans-serif",
              }}>
                Compare tiers
              </span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {demoTabs.map(t => {
                  const isActive = t.id === business.id;
                  const label = t.tier === 'enhanced' ? 'Showcased · $9/mo'
                    : t.tier === 'featured' ? 'Highlighted · $25/mo'
                    : 'Front and Center · $49/mo';
                  return (
                    <a
                      key={t.id}
                      href={`/business/${toSlug(t.name)}`}
                      style={{
                        padding: '6px 16px', borderRadius: 50, fontSize: 14, fontWeight: 700,
                        textDecoration: 'none', transition: 'all 0.15s',
                        fontFamily: "'Libre Franklin', sans-serif",
                        background: isActive ? C.dusk : C.sand,
                        color: isActive ? '#fff' : C.textMuted,
                        border: 'none',
                        pointerEvents: isActive ? 'none' : 'auto',
                      }}
                    >
                      {label}
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Main content ── */}
          <div style={{ maxWidth: 680, margin: '0 auto', padding: '24px 16px 120px' }}>

            {/* Action buttons */}
            {hasActions && (
              <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
                {business.phone && (
                  <a href={`tel:${business.phone}`} className="bp-action-btn"
                    style={{ background: C.sage, color: '#fff' }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13 19.79 19.79 0 0 1 1.61 4.4 2 2 0 0 1 3.6 2.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.06 6.06l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21.73 17z"/>
                    </svg>
                    Call Now
                  </a>
                )}
                {actionType === 'directions' && mapsHref && (
                  <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="bp-action-btn"
                    style={{ background: accent, color: '#fff' }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="3 11 22 2 13 21 11 13 3 11"/>
                    </svg>
                    Directions
                  </a>
                )}
                {actionType !== 'directions' && business.email && (
                  <button className="bp-action-btn"
                    onClick={() => setQuoteOpen(true)}
                    style={{ background: accent, color: '#fff' }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      {actionType === 'book' ? (
                        <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>
                      ) : (
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                      )}
                    </svg>
                    {actionCopy.label}
                  </button>
                )}
                {business.website && (
                  <a href={trackedUrl(business.website)} target="_blank" rel={outboundRel(business)} className="bp-action-btn"
                    style={{ background: C.warmWhite, color: C.text, border: `1.5px solid ${C.sand}`, boxShadow: 'none' }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                    </svg>
                    Website
                  </a>
                )}
              </div>
            )}

            <FadeIn>

              {/* -- About -- */}
              {business.description && (
                <FadeIn delay={0}>
                  <div className="bp-section-card">
                    <div className="bp-section-label">About</div>
                    <p style={{
                      fontSize: 17, lineHeight: 1.85,
                      color: C.text, margin: 0,
                      fontFamily: "'Libre Baskerville', serif",
                    }}>
                      {business.description}
                    </p>
                  </div>
                </FadeIn>
              )}

              {/* -- Hours -- */}
              <FadeIn delay={60}>
              {business.hours ? (
                <div className="bp-section-card">
                  <div className="bp-section-label">{isServiceArea ? 'When we\u2019re reachable' : 'Hours'}</div>
                  <div className="bp-hours-grid">
                    {DAYS.map(day => {
                      const h = business.hours?.[day];
                      const today = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date().getDay()];
                      const isToday = day === today;
                      return (
                        <div key={day} style={{
                          padding: '12px 12px', borderRadius: 10,
                          background: isToday ? `${accent}14` : C.warmWhite,
                          border: isToday ? `2px solid ${accent}50` : `1.5px solid ${C.sand}`,
                        }}>
                          <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: 1.2, textTransform: 'uppercase', color: isToday ? accent : C.textMuted, marginBottom: 4 }}>
                            {isToday ? `${day} · Today` : day}
                          </div>
                          <div style={{ fontSize: 15, fontWeight: isToday ? 700 : 600, color: h ? (isToday ? accent : C.text) : C.textMuted }}>
                            {h || 'Closed'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="bp-section-card" style={{ borderTop: `3px dashed ${C.sand}`, boxShadow: 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: `${C.sage}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.sage} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: C.text, marginBottom: 2 }}>Hours not listed yet</div>
                      <div style={{ fontSize: 15, color: C.textMuted }}>
                        Own this business?{' '}
                        <a href="/update-listing" style={{ color: C.lakeBlue, textDecoration: 'none', fontWeight: 600 }}>
                          Add your hours →
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              </FadeIn>

              {/* -- Reviews / Google upsell -- */}
              <FadeIn delay={120}>
              {googleData ? (
                <div className="bp-section-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <div className="bp-section-label" style={{ marginBottom: 0 }}>Reviews</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {/* Google G */}
                      <svg width="16" height="16" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                      <span style={{ fontSize: 15, color: C.textMuted }}>Google</span>
                    </div>
                  </div>
                  {/* Star rating */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <span style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 36, fontWeight: 700, color: C.dusk, lineHeight: 1 }}>
                      {googleData.rating}
                    </span>
                    <div>
                      <div style={{ display: 'flex', gap: 2, marginBottom: 4 }}>
                        {[1,2,3,4,5].map(i => (
                          <svg key={i} width="16" height="16" viewBox="0 0 24 24"
                            fill={i <= Math.round(googleData.rating) ? '#FBBF24' : C.sand}>
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                          </svg>
                        ))}
                      </div>
                      <div style={{ fontSize: 14, color: C.textMuted }}>
                        {googleData.reviewCount ? `${googleData.reviewCount} reviews` : 'on Google'}
                      </div>
                    </div>
                  </div>
                  {/* Review snippets */}
                  {googleData.reviews?.slice(0, 2).map((r, i) => (
                    <div key={i} className="bp-review-card" style={{ marginBottom: i < 1 ? 8 : 0 }}>
                      "{r.text}"
                      <div style={{ marginTop: 6, fontSize: 13, fontStyle: 'normal', color: C.textMuted, fontWeight: 600 }}>
                        - {r.author}
                      </div>
                    </div>
                  ))}
                </div>
              ) : isPaidTier && claimToken ? (
                // Owner-only nudge to set up Google Business Profile - never shown
                // to third-party visitors of a paid listing (see isClaimed above).
                <div className="bp-section-card" style={{ background: `linear-gradient(135deg, #fff 0%, ${C.warmWhite} 100%)` }}>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 10, flexShrink: 0,
                      background: '#FFF8E7', border: '1.5px solid #FBBF2440',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="#FBBF24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: C.dusk, marginBottom: 4 }}>
                        Get found when people search Google
                      </div>
                      <p style={{ margin: '0 0 12px', fontSize: 15, color: C.textLight, lineHeight: 1.6 }}>
                        When someone nearby Googles "{business.category?.toLowerCase() || 'your service'} near me", your name, phone number, and hours show up right in the results. No website needed. We handle the whole setup for you - your reviews then appear on this page automatically too.
                      </p>
                      <a
                        href={`/gbp-setup?business=${encodeURIComponent(business.name)}&slug=${encodeURIComponent(toSlug(business.name))}`}
                        style={{
                          fontSize: 14, fontWeight: 700, color: C.sage, background: 'none',
                          border: 'none', padding: 0, cursor: 'pointer',
                          fontFamily: "'Libre Franklin', sans-serif",
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          textDecoration: 'none',
                        }}
                      >
                        We'll set it up for you →
                      </a>
                    </div>
                  </div>
                </div>
              ) : isPaidTier ? (
                // Paid tier, no Google data yet, viewed by a third party - the spec
                // forbids showing claim/upsell ops UI here, so render nothing rather
                // than nagging a visitor on a listing that's already claimed/paid.
                null
              ) : (
                // Free/Enhanced - upsell to a paid tier
                <div className="bp-section-card" style={{ background: `linear-gradient(135deg, #fff 0%, ${C.warmWhite} 100%)` }}>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 10, flexShrink: 0,
                      background: '#FFF8E7', border: '1.5px solid #FBBF2440',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="#FBBF24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: C.dusk, marginBottom: 4 }}>
                        Show up when people search Google
                      </div>
                      <p style={{ margin: '0 0 12px', fontSize: 15, color: C.textLight, lineHeight: 1.6 }}>
                        Upgrade to Front and Center and we'll put your business on Google Maps - name, phone, hours, the works. When someone nearby searches "{business.category?.toLowerCase() || 'your service'} near me", you come up. Your reviews show here too. We handle everything, you just verify it's yours.
                      </p>
                      <a href="/business" style={{
                        fontSize: 14, fontWeight: 700, color: C.sage,
                        textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4,
                      }}>
                        See listing options →
                      </a>
                    </div>
                  </div>
                </div>
              )}
              </FadeIn>

              {/* -- Contact & Find Us (includes Get Directions - our Map touchpoint) -- */}
              <FadeIn delay={150}>
              <div className="bp-section-card">
                <div className="bp-section-label">Contact & Find Us</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {business.address && (
                    <ContactDetail
                      icon={<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>}
                      label={business.otherLocations?.length ? `${localityFromAddress(business.address)} office` : 'Address'}
                      accent={accent}
                    >
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(mapsAddress(business.address))}`}
                        target="_blank" rel="noopener noreferrer"
                        style={{ color: C.lakeBlue, textDecoration: 'none', fontWeight: 500 }}
                      >
                        {business.address}
                        <span style={{ marginLeft: 4, fontSize: 13, opacity: 0.7 }}>↗</span>
                      </a>
                      {/* With several offices, each card carries its own phone. */}
                      {business.otherLocations?.length > 0 && business.phone && (
                        <div style={{ marginTop: 4 }}>
                          <a href={`tel:${business.phone}`} style={{ color: C.lakeBlue, textDecoration: 'none', fontWeight: 500 }}>
                            {formatPhone(business.phone)}
                          </a>
                        </div>
                      )}
                    </ContactDetail>
                  )}
                  {/* Extra offices from "Other Locations": each with its own map link and phone. */}
                  {(business.otherLocations || []).map(loc => (
                    <ContactDetail
                      key={loc.address}
                      icon={<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>}
                      label={loc.name || localityFromAddress(loc.address)}
                      accent={accent}
                    >
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(mapsAddress(loc.address))}`}
                        target="_blank" rel="noopener noreferrer"
                        style={{ color: C.lakeBlue, textDecoration: 'none', fontWeight: 500 }}
                      >
                        {loc.address}
                        <span style={{ marginLeft: 4, fontSize: 13, opacity: 0.7 }}>↗</span>
                      </a>
                      {loc.phone && (
                        <div style={{ marginTop: 4 }}>
                          <a href={`tel:${loc.phone}`} style={{ color: C.lakeBlue, textDecoration: 'none', fontWeight: 500 }}>
                            {formatPhone(loc.phone)}
                          </a>
                        </div>
                      )}
                    </ContactDetail>
                  ))}
                  {business.phone && !(business.otherLocations?.length > 0 && business.address) && (
                    <ContactDetail
                      icon={<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13 19.79 19.79 0 0 1 1.61 4.4 2 2 0 0 1 3.6 2.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.06 6.06l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21.73 17z"/>}
                      label="Phone"
                      accent={accent}
                    >
                      <a href={`tel:${business.phone}`} style={{ color: C.lakeBlue, textDecoration: 'none', fontWeight: 500 }}>
                        {formatPhone(business.phone)}
                      </a>
                    </ContactDetail>
                  )}
                  {business.website && (
                    <ContactDetail
                      icon={<><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></>}
                      label="Website"
                      accent={accent}
                    >
                      <a href={trackedUrl(business.website)} target="_blank" rel={outboundRel(business)} style={{ color: C.lakeBlue, textDecoration: 'none', fontWeight: 500 }}>
                        {business.website.replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\/$/, '')}
                        <span style={{ marginLeft: 4, fontSize: 13, opacity: 0.7 }}>↗</span>
                      </a>
                    </ContactDetail>
                  )}
                  {business.email && (
                    <ContactDetail
                      icon={<><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></>}
                      label="Email"
                      accent={accent}
                    >
                      <a href={`mailto:${business.email}`} style={{ color: C.lakeBlue, textDecoration: 'none', fontWeight: 500 }}>
                        {business.email}
                      </a>
                    </ContactDetail>
                  )}
                  {/* Social links */}
                  {(business.socialInstagram || business.socialFacebook) && (
                    <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
                      {business.socialInstagram && (
                        <a href={business.socialInstagram.startsWith('http') ? business.socialInstagram : `https://instagram.com/${business.socialInstagram.replace(/^@/, '')}`}
                          target="_blank" rel="noopener noreferrer"
                          style={{
                            display: 'flex', alignItems: 'center', gap: 7,
                            background: C.warmWhite, borderRadius: 8, padding: '9px 14px',
                            border: `1.5px solid ${C.sand}`, textDecoration: 'none',
                            fontSize: 15, fontWeight: 600, color: C.text, flex: 1,
                          }}>
                          {/* Instagram icon */}
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C13584" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                            <circle cx="12" cy="12" r="4"/>
                            <circle cx="17.5" cy="6.5" r="0.5" fill="#C13584" stroke="none"/>
                          </svg>
                          Instagram
                        </a>
                      )}
                      {business.socialFacebook && (
                        <a href={business.socialFacebook.startsWith('http') ? business.socialFacebook : `https://facebook.com/${business.socialFacebook}`}
                          target="_blank" rel="noopener noreferrer"
                          style={{
                            display: 'flex', alignItems: 'center', gap: 7,
                            background: C.warmWhite, borderRadius: 8, padding: '9px 14px',
                            border: `1.5px solid ${C.sand}`, textDecoration: 'none',
                            fontSize: 15, fontWeight: 600, color: C.text, flex: 1,
                          }}>
                          {/* Facebook icon */}
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="#1877F2">
                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                          </svg>
                          Facebook
                        </a>
                      )}
                    </div>
                  )}

                  {/* Map CTA */}
                  {business.lat && business.lng && (
                    <a
                      href={`https://maps.google.com/?q=${business.lat},${business.lng}`}
                      target="_blank" rel="noopener noreferrer"
                      style={{
                        marginTop: 4, display: 'flex', alignItems: 'center', gap: 10,
                        background: C.warmWhite, borderRadius: 10,
                        padding: '13px 16px', textDecoration: 'none', color: C.text,
                        border: `1.5px solid ${C.sand}`, transition: 'border-color 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = C.lakeBlue}
                      onMouseLeave={e => e.currentTarget.style.borderColor = C.sand}
                    >
                      <span style={{ fontSize: 20 }}>🗺️</span>
                      <span style={{ flex: 1, fontSize: 16, fontWeight: 500 }}>Get Directions</span>
                      <span style={{ fontSize: 14, color: C.textMuted }}>Google Maps ↗</span>
                    </a>
                  )}
                </div>
              </div>
              </FadeIn>

              {/* -- Photos (premium gallery, if any) - content order per spec:
                   About -> Hours & Contact -> Photos -> related offers/events
                   (no offers/events data exists on the business object today) -> Map
                   (Map is the Get Directions link inside Contact & Find Us above). -- */}
              {business.tier === 'premium' && business.gallery?.length > 0 && (
                <FadeIn delay={150}>
                  <div className="bp-section-card" style={{ padding: '20px 0 24px' }}>
                    <div className="bp-section-label" style={{ margin: '0 24px 16px' }}>Photo Gallery</div>
                    <div style={{ position: 'relative' }}>
                      <div className="bp-photo-strip">
                        {business.gallery.map((url, i) => (
                          <div key={i} className="bp-photo-strip-item" onClick={() => setLightboxIndex(i)}>
                            <img src={url} alt={`${business.name} photo ${i + 1}`}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.3s' }}
                              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                            />
                          </div>
                        ))}
                      </div>
                      <div style={{ position: 'absolute', right: 0, top: 0, bottom: 4, width: 40, background: 'linear-gradient(to left, #fff, transparent)', pointerEvents: 'none' }} />
                    </div>
                  </div>
                </FadeIn>
              )}

              {/* -- Loves / testimonials chips: parity with food truck profiles is not
                   possible yet - businesses have no loves/testimonials data source
                   (food truck loves come from a dedicated api/food-truck-loves.js with
                   no business equivalent, and no testimonial field exists on the
                   business object from api/businesses.js). Nothing to render here
                   today; wire this up if/when that data exists. -- */}

              <FadeIn delay={150}>
              {/* ── Community badge ── */}
              <div style={{
                borderRadius: 18, overflow: 'hidden',
                background: `linear-gradient(140deg, ${C.lakeDark} 0%, ${C.dusk} 60%, #0A1A24 100%)`,
                padding: '28px 24px', marginBottom: 14,
                position: 'relative',
              }}>
                {/* Subtle wave texture */}
                <div style={{ position: 'absolute', inset: 0, opacity: 0.05, backgroundImage: 'radial-gradient(circle at 20% 80%, #fff 1px, transparent 1px), radial-gradient(circle at 80% 20%, #fff 1px, transparent 1px)', backgroundSize: '28px 28px', pointerEvents: 'none' }} />
                {/* Accent glow */}
                <div style={{ position: 'absolute', top: -40, right: -40, width: 180, height: 180, borderRadius: '50%', background: `${C.lakeBlue}20`, pointerEvents: 'none' }} />
                <div style={{ position: 'relative' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🏖️</div>
                    <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', color: 'rgba(255,255,255,0.75)' }}>
                      Manitou Beach, Michigan
                    </div>
                  </div>
                  <div style={{
                    fontFamily: "'Libre Baskerville', serif",
                    fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 8, lineHeight: 1.3,
                  }}>
                    Featured on the Devils Lake community guide
                  </div>
                  <p style={{ margin: '0 0 16px', fontSize: 16, color: 'rgba(255,255,255,0.75)', lineHeight: 1.7 }}>
                    {business.name} is part of a curated local directory for Devils Lake, the Irish Hills, and everyone who loves this corner of Michigan.
                  </p>
                  <a href="/" style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    fontSize: 15, fontWeight: 700, color: 'rgba(255,255,255,0.65)',
                    textDecoration: 'none', letterSpacing: 0.3,
                    transition: 'color 0.15s',
                  }}
                    onMouseEnter={e => e.currentTarget.style.color = '#fff'}
                    onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.65)'}
                  >
                    Explore Manitou Beach →
                  </a>
                </div>
              </div>
              </FadeIn>

              {/* -- GBP Setup CTA (premium + claimed, no Place ID yet) -- */}
              {claimToken && isPaidTier && business.tier === 'premium' && !business.googlePlaceId && (
                <div style={{
                  borderRadius: 16, overflow: 'hidden',
                  background: `linear-gradient(135deg, ${C.lakeBlue}12 0%, ${C.lakeDark}08 100%)`,
                  border: `1.5px solid ${C.lakeBlue}30`,
                  padding: '22px 24px', marginBottom: 14,
                }}>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: `${C.lakeBlue}18`, border: `1.5px solid ${C.lakeBlue}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="22" height="22" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: C.dusk, marginBottom: 4 }}>
                        Google Business Profile setup - included with your plan
                      </div>
                      <p style={{ margin: '0 0 14px', fontSize: 15, color: C.textLight, lineHeight: 1.65 }}>
                        We'll set it up for you. Show up on Google Maps, pull in your reviews automatically, and get the verified badge.
                      </p>
                      <a
                        href={`/gbp-setup?business=${encodeURIComponent(business.name)}&slug=${encodeURIComponent(toSlug(business.name))}`}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          background: C.lakeBlue, color: '#fff',
                          borderRadius: 50, padding: '10px 20px',
                          fontSize: 15, fontWeight: 700,
                          fontFamily: "'Libre Franklin', sans-serif",
                          textDecoration: 'none',
                          boxShadow: `0 4px 12px ${C.lakeBlue}40`,
                        }}
                      >
                        Request setup
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* -- Owner panel: edit button (claimed listings only) -- */}
              {claimToken && (
                <div style={{
                  borderRadius: 16, background: `${C.sage}10`,
                  border: `1.5px solid ${C.sage}35`, padding: '20px 22px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: C.sageDark, marginBottom: 2 }}>Your listing</div>
                    <div style={{ fontSize: 14, color: C.textMuted }}>Changes go live right away</div>
                  </div>
                  <button
                    onClick={() => setEditOpen(true)}
                    style={{
                      background: C.sage, color: '#fff', border: 'none', borderRadius: 50,
                      padding: '11px 22px', cursor: 'pointer', fontSize: 16, fontWeight: 700,
                      fontFamily: "'Libre Franklin', sans-serif", flexShrink: 0,
                      boxShadow: `0 4px 14px ${C.sage}50`,
                    }}
                  >
                    Edit listing
                  </button>
                </div>
              )}

              {/* -- Claim nudge: unclaimed FREE listings only. Paid tiers (isPaidTier)
                   are proof-of-legitimacy on their own and must never show this to a
                   visitor (spec: premium-profiles-spec.md section A.2). Already the
                   last card in the FadeIn content flow, i.e. bottom, above the footer. -- */}
              {!claimToken && !isPaidTier && (
                <div style={{
                  borderRadius: 16, background: `${accent}07`,
                  border: `1.5px dashed ${accent}35`, padding: '20px 22px',
                }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: C.dusk, marginBottom: 5 }}>
                    Is this your business?
                  </div>
                  <p style={{ margin: '0 0 14px', fontSize: 16, color: C.textLight, lineHeight: 1.65 }}>
                    Verify your phone number to update hours, photos, and details yourself.
                  </p>
                  <button
                    onClick={() => { setClaimOpen(true); setClaimStep('phone'); setClaimError(''); }}
                    style={{
                      background: accent, color: '#fff', border: 'none', borderRadius: 50,
                      padding: '12px 22px', cursor: 'pointer', fontSize: 16, fontWeight: 700,
                      fontFamily: "'Libre Franklin', sans-serif",
                      boxShadow: `0 4px 14px ${accent}45`,
                    }}
                  >
                    Claim This Listing
                  </button>
                </div>
              )}

            </FadeIn>
          </div>

          {/* ── Sticky action bar ── */}
          {hasActions && (
            <div className={`bp-sticky${stickyVisible ? ' visible' : ''}`}>
              {business.phone && (
                <a href={`tel:${business.phone}`} className="bp-action-btn"
                  style={{ background: C.sage, color: '#fff' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13 19.79 19.79 0 0 1 1.61 4.4 2 2 0 0 1 3.6 2.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.06 6.06l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21.73 17z"/>
                  </svg>
                  Call Now
                </a>
              )}
              {actionType === 'directions' && mapsHref && (
                <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="bp-action-btn"
                  style={{ background: accent, color: '#fff' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="3 11 22 2 13 21 11 13 3 11"/>
                  </svg>
                  Directions
                </a>
              )}
              {actionType !== 'directions' && business.email && (
                <button className="bp-action-btn"
                  onClick={() => setQuoteOpen(true)}
                  style={{ background: accent, color: '#fff' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    {actionType === 'book' ? (
                      <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>
                    ) : (
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    )}
                  </svg>
                  {actionCopy.label}
                </button>
              )}
            </div>
          )}

          {/* ── Quote modal ── */}
          {quoteOpen && (
            <div className="bp-quote-overlay" onClick={e => { if (e.target === e.currentTarget) setQuoteOpen(false); }}>
              <div className="bp-quote-sheet">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                  <div>
                    <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 20, fontWeight: 700, color: C.dusk }}>
                      {actionCopy.title}
                    </div>
                    <div style={{ fontSize: 15, color: C.textMuted, marginTop: 3 }}>from {business.name}</div>
                  </div>
                  <button onClick={() => setQuoteOpen(false)}
                    style={{ background: C.warmWhite, border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: C.textMuted }}>
                    ×
                  </button>
                </div>
                <form onSubmit={handleQuote} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, display: 'block', marginBottom: 6 }}>Your Name *</label>
                    <input className="bp-input" required placeholder="First and last name"
                      value={quoteForm.name} onChange={e => setQuoteForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, display: 'block', marginBottom: 6 }}>Phone Number *</label>
                    <input className="bp-input" type="tel" required placeholder="Best number to reach you"
                      value={quoteForm.phone} onChange={e => setQuoteForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, display: 'block', marginBottom: 6 }}>What do you need? (optional)</label>
                    <textarea className="bp-input" rows={3} placeholder={actionCopy.placeholder}
                      value={quoteForm.message} onChange={e => setQuoteForm(f => ({ ...f, message: e.target.value }))}
                      style={{ resize: 'vertical', minHeight: 80 }} />
                  </div>
                  <button type="submit" style={{
                    background: accent, color: '#fff', border: 'none', borderRadius: 10,
                    padding: '14px', fontSize: 17, fontWeight: 700, cursor: 'pointer',
                    fontFamily: "'Libre Franklin', sans-serif", marginTop: 4,
                  }}>
                    Send Request
                  </button>
                  <p style={{ margin: 0, fontSize: 13, color: C.textMuted, textAlign: 'center' }}>
                    Your info goes directly to {business.name}.
                  </p>
                </form>
              </div>
            </div>
          )}

          {/* Quote sent toast */}
          {quoteSent && (
            <div style={{
              position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)',
              background: C.dusk, color: '#fff', borderRadius: 30, padding: '12px 24px',
              fontSize: 16, fontWeight: 600, zIndex: 400, whiteSpace: 'nowrap',
              boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
              animation: 'fadeInUp 0.3s ease-out',
            }}>
              {actionCopy.toast}
            </div>
          )}

          {/* Edit saved toast */}
          {editSaved && (
            <div style={{
              position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)',
              background: C.sageDark, color: '#fff', borderRadius: 30, padding: '12px 24px',
              fontSize: 16, fontWeight: 600, zIndex: 400, whiteSpace: 'nowrap',
              boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
            }}>
              ✓ Listing updated
            </div>
          )}

          {/* ── Claim modal ── */}
          {claimOpen && (
            <div className="bp-claim-overlay" onClick={e => { if (e.target === e.currentTarget) setClaimOpen(false); }}>
              <div className="bp-claim-sheet">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                  <div>
                    <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 20, fontWeight: 700, color: C.dusk }}>
                      {claimStep === 'phone' ? 'Claim This Listing' : 'Enter your code'}
                    </div>
                    <div style={{ fontSize: 15, color: C.textMuted, marginTop: 3 }}>
                      {claimStep === 'phone'
                        ? 'Enter the phone number on file for this business'
                        : `We sent a 6-digit code to ${claimPhone}`}
                    </div>
                  </div>
                  <button onClick={() => setClaimOpen(false)}
                    style={{ background: C.warmWhite, border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: C.textMuted }}>
                    ×
                  </button>
                </div>

                {claimStep === 'phone' && (
                  <form onSubmit={handleClaimPhone} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <input
                      type="tel" required autoFocus
                      placeholder="Your phone number"
                      value={claimPhone}
                      onChange={e => setClaimPhone(e.target.value)}
                      className="bp-input"
                    />
                    {claimError && (
                      <p style={{ margin: 0, fontSize: 15, color: '#C0392B', background: '#FDF0F0', border: '1px solid #F5C6C6', borderRadius: 6, padding: '10px 14px' }}>{claimError}</p>
                    )}
                    <button type="submit" disabled={claimLoading} style={{
                      background: accent, color: '#fff', border: 'none', borderRadius: 10,
                      padding: '14px', fontSize: 17, fontWeight: 700, cursor: 'pointer',
                      fontFamily: "'Libre Franklin', sans-serif", opacity: claimLoading ? 0.7 : 1,
                    }}>
                      {claimLoading ? 'Sending code...' : 'Send verification code'}
                    </button>
                    <p style={{ margin: 0, fontSize: 13, color: C.textMuted, textAlign: 'center' }}>
                      We send a code to the phone number we have on file for this business.
                    </p>
                  </form>
                )}

                {claimStep === 'code' && (
                  <form onSubmit={handleClaimCode} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <input
                      type="text" inputMode="numeric" pattern="[0-9]*" maxLength={6}
                      required autoFocus
                      placeholder="6-digit code"
                      value={claimCode}
                      onChange={e => setClaimCode(e.target.value.replace(/\D/g, ''))}
                      className="bp-input"
                      style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center' }}
                    />
                    {claimError && (
                      <p style={{ margin: 0, fontSize: 15, color: '#C0392B', background: '#FDF0F0', border: '1px solid #F5C6C6', borderRadius: 6, padding: '10px 14px' }}>{claimError}</p>
                    )}
                    <button type="submit" disabled={claimLoading} style={{
                      background: C.sage, color: '#fff', border: 'none', borderRadius: 10,
                      padding: '14px', fontSize: 17, fontWeight: 700, cursor: 'pointer',
                      fontFamily: "'Libre Franklin', sans-serif", opacity: claimLoading ? 0.7 : 1,
                    }}>
                      {claimLoading ? 'Verifying...' : 'Verify and unlock editing'}
                    </button>
                    <button type="button" onClick={() => { setClaimStep('phone'); setClaimError(''); setClaimCode(''); }}
                      style={{ background: 'none', border: 'none', fontSize: 15, color: C.textMuted, cursor: 'pointer', fontFamily: "'Libre Franklin', sans-serif" }}>
                      Use a different number
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* ── Edit panel ── */}
          {editOpen && (
            <div className="bp-edit-overlay" onClick={e => { if (e.target === e.currentTarget) setEditOpen(false); }}>
              <div className="bp-edit-sheet">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
                  <div>
                    <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 20, fontWeight: 700, color: C.dusk }}>
                      Edit Listing
                    </div>
                    <div style={{ fontSize: 15, color: C.textMuted, marginTop: 3 }}>{business.name}</div>
                  </div>
                  <button onClick={() => setEditOpen(false)}
                    style={{ background: C.warmWhite, border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: C.textMuted }}>
                    ×
                  </button>
                </div>

                {import.meta.env.VITE_AD_INTAKE_OPEN === '1' && (
                  <a href={`/ad-photos?slug=${encodeURIComponent(slug)}`} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, marginBottom: 20,
                    borderRadius: 12, background: C.sageDark, color: '#fff', textDecoration: 'none',
                    fontFamily: "'Libre Franklin', sans-serif", fontSize: 16, fontWeight: 700,
                  }}>
                    Send photos for your free ads
                  </a>
                )}

                <form onSubmit={handleEditSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                  {/* Logo */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 8 }}>Logo / Profile Picture</div>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                      {logoPreview && (
                        <div style={{ width: 100, height: 100, borderRadius: 12, border: `1px solid ${C.sand}`, background: '#fff', overflow: 'hidden', flexShrink: 0 }}>
                          <img src={logoPreview} alt="Logo preview" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 6 }} />
                        </div>
                      )}
                      <div>
                        <input ref={logoFileRef} type="file" accept="image/*" onChange={handleLogoChange} style={{ display: 'none' }} />
                        <button type="button" onClick={() => logoFileRef.current?.click()} style={{
                          fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600,
                          padding: '8px 16px', borderRadius: 6, border: `1.5px solid ${C.sage}`,
                          background: 'transparent', color: C.sage, cursor: 'pointer',
                        }}>
                          {logoPreview ? 'Change logo' : 'Upload logo'}
                        </button>
                        <p style={{ fontSize: 13, color: C.textMuted, margin: '5px 0 0', fontFamily: "'Libre Franklin', sans-serif" }}>
                          Square image, 400x400px or larger. PNG with transparent background works best.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Hero photo */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 8 }}>Cover Photo</div>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                      {heroPreview && (
                        <img src={heroPreview} alt="Cover preview" style={{ width: 80, height: 52, objectFit: 'cover', borderRadius: 8, border: `1px solid ${C.sand}` }} />
                      )}
                      <div>
                        <input ref={heroFileRef} type="file" accept="image/*" capture="environment" onChange={handleHeroChange} style={{ display: 'none' }} />
                        <button type="button" onClick={() => heroFileRef.current?.click()} style={{
                          fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600,
                          padding: '8px 16px', borderRadius: 6, border: `1.5px solid ${C.sage}`,
                          background: 'transparent', color: C.sage, cursor: 'pointer',
                        }}>
                          {heroPreview ? 'Change cover photo' : 'Upload cover photo'}
                        </button>
                        <p style={{ fontSize: 13, color: C.textMuted, margin: '5px 0 0', fontFamily: "'Libre Franklin', sans-serif" }}>
                          Wide landscape photo, 1400x500px or larger. Storefront, interior, or scenery.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Photo Gallery - Premium only */}
                  {business.tier === 'premium' && (
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: accent, marginBottom: 10 }}>
                        Photo Gallery <span style={{ fontWeight: 400, color: C.textMuted, textTransform: 'none', letterSpacing: 0, fontSize: 13 }}>· up to 6 photos</span>
                      </div>
                      <div className="bp-gallery-slot">
                        {gallerySlots.map((slot, i) => (
                          <div key={i}
                            style={{ position: 'relative', aspectRatio: '4/3', borderRadius: 8, overflow: 'hidden', border: `1.5px dashed ${slot.preview ? 'transparent' : C.sand}`, background: slot.preview ? 'transparent' : C.warmWhite, cursor: slot.preview ? 'default' : 'pointer' }}
                            onClick={() => { if (!slot.preview) galleryFileRefs.current[i]?.click(); }}
                          >
                            <input
                              ref={el => galleryFileRefs.current[i] = el}
                              type="file" accept="image/*" style={{ display: 'none' }}
                              onChange={e => handleGalleryChange(i, e.target.files?.[0])}
                            />
                            {slot.preview ? (
                              <>
                                <img src={slot.preview} alt={`Gallery ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                                <button type="button" onClick={e => { e.stopPropagation(); removeGallerySlot(i); }}
                                  style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 17, lineHeight: '22px', textAlign: 'center', padding: 0 }}>
                                  ×
                                </button>
                                <button type="button" onClick={e => { e.stopPropagation(); galleryFileRefs.current[i]?.click(); }}
                                  style={{ position: 'absolute', bottom: 4, left: '50%', transform: 'translateX(-50%)', fontSize: 13, fontWeight: 700, background: 'rgba(0,0,0,0.55)', color: '#fff', border: 'none', borderRadius: 4, padding: '2px 7px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                  Change
                                </button>
                              </>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 2 }}>
                                <div style={{ fontSize: 20, color: C.textMuted, lineHeight: 1 }}>+</div>
                                <div style={{ fontSize: 12, color: C.textMuted, fontWeight: 600, letterSpacing: 0.5 }}>Add photo</div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <p style={{ fontSize: 13, color: C.textMuted, margin: '6px 0 0' }}>Tap any slot to add a photo. Visitors can click to view full size.</p>
                    </div>
                  )}

                  {/* Tagline */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 6 }}>Tagline</div>
                    <input type="text" className="bp-input"
                      placeholder="One line that captures what makes you special"
                      maxLength={80}
                      value={editForm.tagline || ''}
                      onChange={e => setEditForm(f => ({ ...f, tagline: e.target.value }))}
                    />
                    <p style={{ fontSize: 13, color: C.textMuted, margin: '5px 0 0' }}>Shows under your business name on your profile</p>
                  </div>

                  {/* Emergency availability - service categories only */}
                  {['Home Services', 'Electrician', 'Contractor', 'Service', 'Auto', 'Plumber', 'HVAC'].includes(business.category) && (
                    <label style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      background: editForm.emergency ? '#FFF3F0' : C.warmWhite,
                      border: `1.5px solid ${editForm.emergency ? '#F5C6BB' : C.sand}`,
                      borderRadius: 10, padding: '14px 16px', cursor: 'pointer',
                      transition: 'background 0.15s, border-color 0.15s',
                    }}>
                      <input
                        type="checkbox"
                        checked={!!editForm.emergency}
                        onChange={e => setEditForm(f => ({ ...f, emergency: e.target.checked }))}
                        style={{ width: 18, height: 18, accentColor: '#C0392B', cursor: 'pointer', flexShrink: 0 }}
                      />
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: C.dusk }}>Available for after-hours emergencies</div>
                        <div style={{ fontSize: 14, color: C.textMuted, marginTop: 2 }}>Shows a badge on your profile so customers know they can call in a pinch</div>
                      </div>
                    </label>
                  )}

                  {/* Accent colour */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 10 }}>Profile Colour</div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      {[
                        { hex: '#7A8E72', label: 'Sage' },
                        { hex: '#5B7E95', label: 'Lake' },
                        { hex: '#D4845A', label: 'Sunset' },
                        { hex: '#B8956A', label: 'Driftwood' },
                        { hex: '#7D6EAA', label: 'Grape' },
                        { hex: '#5B8A6E', label: 'Forest' },
                        { hex: '#C06FA0', label: 'Rose' },
                        { hex: '#2D3B45', label: 'Dusk' },
                      ].map(({ hex, label }) => {
                        const selected = (editForm.accentColor || '') === hex;
                        return (
                          <button
                            key={hex}
                            type="button"
                            title={label}
                            onClick={() => setEditForm(f => ({ ...f, accentColor: selected ? '' : hex }))}
                            style={{
                              width: 36, height: 36, borderRadius: '50%',
                              background: hex, border: 'none', cursor: 'pointer', flexShrink: 0,
                              outline: selected ? `3px solid ${hex}` : '3px solid transparent',
                              outlineOffset: 2,
                              boxShadow: selected ? `0 0 0 2px #fff, 0 0 0 4px ${hex}` : '0 1px 4px rgba(0,0,0,0.2)',
                              transform: selected ? 'scale(1.15)' : 'scale(1)',
                              transition: 'transform 0.15s, box-shadow 0.15s',
                            }}
                          />
                        );
                      })}
                    </div>
                    {editForm.accentColor && (
                      <button type="button"
                        onClick={() => setEditForm(f => ({ ...f, accentColor: '' }))}
                        style={{ background: 'none', border: 'none', fontSize: 14, color: C.textMuted, cursor: 'pointer', padding: '4px 0', fontFamily: "'Libre Franklin', sans-serif" }}
                      >
                        Reset to default
                      </button>
                    )}
                    <p style={{ fontSize: 13, color: C.textMuted, margin: '6px 0 0' }}>Sets the colour used throughout your profile page</p>
                  </div>

                  {/* Description */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 6 }}>Description</div>
                    <textarea
                      className="bp-input" rows={3}
                      placeholder="Brief description of your business (2-3 sentences)"
                      value={editForm.description || ''}
                      onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                      style={{ resize: 'vertical', minHeight: 72 }}
                    />
                  </div>

                  {/* Phone + Website side by side on wide screens */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 6 }}>Phone</div>
                      <input type="tel" className="bp-input" placeholder="Phone number"
                        value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 6 }}>Website</div>
                      <input type="text" className="bp-input" placeholder="yoursite.com"
                        value={editForm.website || ''} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))} />
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 6 }}>Address</div>
                    <input type="text" className="bp-input" placeholder="Street address"
                      value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
                  </div>

                  {/* Social links */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 6 }}>Instagram</div>
                      <input type="text" className="bp-input" placeholder="@handle or full URL"
                        value={editForm.socialInstagram || ''} onChange={e => setEditForm(f => ({ ...f, socialInstagram: e.target.value }))} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 6 }}>Facebook</div>
                      <input type="text" className="bp-input" placeholder="Page URL or name"
                        value={editForm.socialFacebook || ''} onChange={e => setEditForm(f => ({ ...f, socialFacebook: e.target.value }))} />
                    </div>
                  </div>

                  {/* Google Place ID - featured/premium only */}
                  {['featured', 'premium'].includes(business.tier) && (
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 6 }}>Google Place ID</div>
                      <input type="text" className="bp-input"
                        placeholder="ChIJ..."
                        value={editForm.googlePlaceId || ''}
                        onChange={e => setEditForm(f => ({ ...f, googlePlaceId: e.target.value }))}
                      />
                      <p style={{ fontSize: 13, color: C.textMuted, margin: '5px 0 0', lineHeight: 1.5 }}>
                        Find yours at{' '}
                        <a href="https://developers.google.com/maps/documentation/javascript/examples/places-placeid-finder" target="_blank" rel="noopener noreferrer" style={{ color: C.lakeBlue }}>
                          Google's Place ID Finder
                        </a>
                        {' '}- search your business name and copy the ID.
                      </p>
                    </div>
                  )}

                  {/* Hours */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 10 }}>Hours</div>
                    <div className="bp-hours-editor">
                      {DAYS.map(day => (
                        <div key={day}>
                          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', color: C.textMuted, marginBottom: 4 }}>{day}</div>
                          <input
                            type="text"
                            className="bp-input"
                            placeholder="e.g. 9am-5pm"
                            value={editHours[day] || ''}
                            onChange={e => setEditHours(h => ({ ...h, [day]: e.target.value }))}
                            style={{ fontSize: 14, padding: '8px 10px' }}
                          />
                        </div>
                      ))}
                    </div>
                    <p style={{ fontSize: 13, color: C.textMuted, margin: '6px 0 0' }}>Leave blank for Closed</p>
                  </div>

                  {editError && (
                    <p style={{ margin: 0, fontSize: 15, color: '#C0392B', background: '#FDF0F0', border: '1px solid #F5C6C6', borderRadius: 6, padding: '10px 14px' }}>{editError}</p>
                  )}

                  <button type="submit" disabled={editLoading} style={{
                    background: C.sage, color: '#fff', border: 'none', borderRadius: 10,
                    padding: '15px', fontSize: 17, fontWeight: 700, cursor: 'pointer',
                    fontFamily: "'Libre Franklin', sans-serif", marginTop: 4,
                    opacity: editLoading ? 0.7 : 1,
                  }}>
                    {editLoading ? 'Saving...' : 'Save changes'}
                  </button>
                </form>
              </div>
            </div>
          )}

        </>
      )}

      {/* ── Lightbox ── */}
      {lightboxIndex !== null && business?.gallery?.length > 0 && (
        <div
          onClick={() => setLightboxIndex(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(0,0,0,0.93)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <img
            src={business.gallery[lightboxIndex]}
            alt={`Gallery photo ${lightboxIndex + 1}`}
            style={{ maxWidth: '90vw', maxHeight: '88vh', objectFit: 'contain', borderRadius: 10, boxShadow: '0 8px 48px rgba(0,0,0,0.5)' }}
            onClick={e => e.stopPropagation()}
          />
          {lightboxIndex > 0 && (
            <button onClick={e => { e.stopPropagation(); setLightboxIndex(i => i - 1); }}
              style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', fontSize: 28, width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              ‹
            </button>
          )}
          {lightboxIndex < business.gallery.length - 1 && (
            <button onClick={e => { e.stopPropagation(); setLightboxIndex(i => i + 1); }}
              style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', fontSize: 28, width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              ›
            </button>
          )}
          <button onClick={() => setLightboxIndex(null)}
            style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', fontSize: 20, width: 36, height: 36, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            ×
          </button>
          {business.gallery.length > 1 && (
            <div style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 6 }}>
              {business.gallery.map((_, i) => (
                <div key={i} onClick={e => { e.stopPropagation(); setLightboxIndex(i); }}
                  style={{ width: 8, height: 8, borderRadius: '50%', background: i === lightboxIndex ? '#fff' : 'rgba(255,255,255,0.35)', cursor: 'pointer', transition: 'background 0.2s' }} />
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && <Footer />}
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ContactDetail({ icon, label, children, accent }) {
  return (
    <div style={{
      display: 'flex', gap: 12, alignItems: 'flex-start',
      background: C.warmWhite, borderRadius: 10,
      padding: '12px 14px', border: `1.5px solid ${C.sand}`,
    }}>
      <div style={{
        width: 34, height: 34, borderRadius: 8, flexShrink: 0,
        background: `${accent}15`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {icon}
        </svg>
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: C.textMuted, marginBottom: 2 }}>
          {label}
        </div>
        <div style={{ fontSize: 16, color: C.text }}>
          {children}
        </div>
      </div>
    </div>
  );
}
