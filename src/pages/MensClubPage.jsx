import { trackedUrl, outboundRel, SPONSORED_REL } from '../utils/outboundLink';
import React, { useState, useEffect } from 'react';
import { ShareBar, SectionLabel, SectionTitle, FadeIn, ScrollProgress, WaveDivider, DiagonalDivider, CommunityDonationForm } from '../components/Shared';
import { Footer, GlobalStyles, Navbar, NewsletterInline } from '../components/Layout';
import { C } from '../data/config';
import { MENS_CLUB_YEARLY_SPONSORS } from '../data/mensClubSponsors';
import SEOHead from '../components/SEOHead';
import EventPhotoWall from '../components/EventPhotoWall';
import { Lightbox } from '../components/PhotoGallery';

// ============================================================
// 🏛️  MEN'S CLUB PAGE (/mens-club)
// ============================================================

// --- Golf Outing 2026 ---
// Hero flips to golf mode until the event has passed, then reverts automatically.
const GOLF_OUTING = {
  date: new Date("2026-09-13T08:30:00-04:00"),
  heroUntil: new Date("2026-09-14T00:00:00-04:00"),
  venue: "Devils Lake Golf Course",
  address: "14600 U.S. 223, Manitou Beach, MI 49253",
  phone: "(517) 547-3653",
  video: "/images/mens-club/video/golf-hero-loop.mp4",
  poster: "/images/mens-club/golf.webp",
};

// --- Halloween Hot Dog Roast 2026 ---
// Animated-flyer hero replaces the standard hero until the roast has passed, then reverts automatically.
const HOT_DOG_ROAST = {
  date: new Date("2026-10-31T18:00:00-04:00"),
  heroUntil: new Date("2026-11-01T00:00:00-04:00"),
  venue: "Sterling Market & Pizzeria",
  address: "860 Manitou Rd, Manitou Beach, MI 49253",
  video: "/images/mens-club/video/hot-dog-roast-loop.mp4",
  poster: "/images/mens-club/hot-dog-roast-2026-flyer.webp",
  eventPath: "/events/3f48c729-eb59-8101-a355-dc89b75d01fd",
};

const GOLF_SPONSOR_TIERS = [
  {
    tier: "Gold",
    accent: "#C9A227",
    sponsors: [
      { name: "National Transportation Associates", sub: "NTA Truck Team · Independent Insurance Agent", logo: "/images/mens-club/sponsors/nta-logo.png", url: "https://www.ntains.com/" },
    ],
  },
  {
    tier: "Silver",
    accent: "#9BA3AD",
    sponsors: [
      { name: "Scotty's Body Shop", sub: "Quality Autobody Repair Since 1990 · 2410 East US 223, Adrian · (517) 265-3711", logo: "/images/mens-club/sponsors/scottys-logo.png", url: "https://scottysbodyshopmi.com/" },
    ],
  },
  {
    tier: "Bronze",
    accent: "#A87243",
    sponsors: [
      { name: "Edison Builders LLC", sub: "Licensed & Insured · (517) 448-8653", logo: "/images/mens-club/sponsors/edison-logo.jpg", url: null },
    ],
  },
];

function useCountdown(target) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, target.getTime() - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor(diff / 3600000) % 24,
    mins: Math.floor(diff / 60000) % 60,
    secs: Math.floor(diff / 1000) % 60,
    done: diff === 0,
  };
}

const MENS_CLUB_STATS = [
  { label: "Founded", value: "501(c)(3)", sub: "IRS Ruling 2016" },
  { label: "EIN", value: "46-4087550", sub: "Tax-exempt nonprofit" },
  { label: "Tip-Up Festival", value: "70+", sub: "Years running" },
  { label: "Toys for Tots", value: "$8,000+", sub: "In donations" },
  { label: "Yearly Sponsors", value: "48", sub: "Businesses & families" },
  { label: "Annual Events", value: "6+", sub: "Community events" },
];

const MENS_CLUB_EVENTS = [
  {
    title: "Tip-Up Festival",
    date: "First weekend of February",
    desc: "The crown jewel - 70+ years of ice fishing, snowmobile racing, outhouse races, hovercraft rides, poker runs, and the benefit auction. Held on frozen Devils Lake, it's the longest-running winter festival in the Irish Hills.",
    image: "/images/mens-club/tip-up-1.webp",
  },
  {
    title: "Firecracker 7K Run/Walk",
    date: "July 4th - 8:00 AM",
    desc: "A Fourth of July tradition starting at 3171 Round Lake Hwy. Choose the 7K run/walk or 1-mile family fun run. Proceeds fund the Devils Lake fireworks display.",
    image: "/images/mens-club/firecracker-7k.webp",
  },
  {
    title: "Golf Outing",
    date: "September 13, 2026 - Shotgun start 8:30 AM",
    desc: "18 holes plus cart at Devils Lake Golf Course - $75 per person or $300 per foursome. Check in at 8:00 am, hot dogs at the turn, a chance at a Yeti cooler, and a hole-in-one contest where an ace wins a 2-year lease on a Ford Bronco Sport. All proceeds benefit the club's charitable programs.",
    image: "/images/mens-club/golf.webp",
  },
  {
    title: "Halloween Hot Dog Roast",
    date: "October 31, 2026 - 6 to 8 PM at Sterling's Market",
    desc: "A fall tradition for the whole family - hot dogs over the fire, costumes, and neighbors gathering one more time before the lake freezes and Tip-Up season begins.",
    image: "/images/mens-club/halloween-hot-dog-roast.webp",
  },
  {
    title: "Benefit Auction & Raffle",
    date: "During Tip-Up Festival",
    desc: "The auction is the club's biggest fundraiser - local businesses and community members donate items. Proceeds support laptops for students, Toys for Tots, Shop with a Hero, and food pantries.",
    image: "/images/mens-club/auction.webp",
  },
  {
    title: "Fireworks Display",
    date: "July 4th & Special Events",
    desc: "Working with the Devils & Round Lake Fireworks Association, the club helps fund and organize the summer fireworks display over Devils Lake.",
    image: "/images/mens-club/fireworks.webp",
  },
  {
    title: "Community Service Days",
    date: "Year-round",
    desc: "Throughout the year, club members volunteer for lake cleanups, food drives, Christmas gift baskets, and support for families in need through the Community for People in Need program.",
    image: "/images/mens-club/shop-with-a-hero.webp",
  },
];

const MENS_CLUB_PROGRAMS = [
  { icon: "🎓", title: "Laptops for Students", desc: "Donating laptops to college-bound high school graduates from the local community." },
  { icon: "🎄", title: "Toys for Tots", desc: "Over $8,000 contributed to ensure every child in the area has a gift under the tree." },
  { icon: "🦸", title: "Shop with a Hero", desc: "Partnering with local law enforcement and first responders to give kids a positive holiday shopping experience." },
  { icon: "🍞", title: "Food Pantry Support", desc: "Collecting pantry items for the Kiwanis Club and Community for People in Need." },
  { icon: "🎁", title: "Christmas Gift Baskets", desc: "Delivering holiday gift baskets to families facing hardship, and supplying the hams for the Kiwanis Christmas Baskets." },
  { icon: "🛡️", title: "Catherine Cobb Domestic Violence Center", desc: "Supporting the Lenawee County shelter that helps survivors of domestic violence rebuild their lives." },
  { icon: "🌊", title: "Lakes Preservation", desc: "Backing the Lakes Preservation League's work to keep Devils Lake and Round Lake healthy for the next generation." },
  { icon: "🎆", title: "Fireworks Fund", desc: "Funding the annual July 4th fireworks display over Devils Lake for the entire community." },
];

function Countdown({ target }) {
  const { days, hours, mins, secs } = useCountdown(target);
  const units = [
    { label: "Days", value: days },
    { label: "Hours", value: hours },
    { label: "Min", value: mins },
    { label: "Sec", value: secs },
  ];
  return (
    <div style={{ display: "flex", gap: "clamp(8px, 2vw, 14px)", justifyContent: "center", flexWrap: "wrap", marginBottom: 32 }}>
      {units.map((u) => (
        <div key={u.label} style={{
          minWidth: "clamp(64px, 16vw, 92px)", padding: "clamp(10px, 2vw, 16px) 8px",
          background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
          borderRadius: 12, backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
        }}>
          <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: "clamp(26px, 5vw, 40px)", color: C.cream, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            {String(u.value).padStart(2, "0")}
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.sunsetLight, marginTop: 6, fontFamily: "'Libre Franklin', sans-serif" }}>
            {u.label}
          </div>
        </div>
      ))}
    </div>
  );
}

function HotDogRoastHero() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setTimeout(() => setLoaded(true), 80); }, []);
  const eventUrl = `https://manitoubeachmichigan.com${HOT_DOG_ROAST.eventPath}`;

  return (
    <section style={{ backgroundColor: C.night, padding: "110px 24px 90px", position: "relative", overflow: "hidden", textAlign: "center" }}>
      <div style={{ position: "absolute", inset: -40, backgroundImage: `url(${HOT_DOG_ROAST.poster})`, backgroundSize: "cover", backgroundPosition: "center", filter: "blur(28px) saturate(1.2)", opacity: 0.55 }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(10,18,24,0.55) 0%, rgba(10,18,24,0.7) 60%, rgba(10,18,24,0.92) 100%)" }} />
      <div style={{ maxWidth: 900, margin: "0 auto", position: "relative", zIndex: 1, opacity: loaded ? 1 : 0, transform: loaded ? "translateY(0)" : "translateY(20px)", transition: "all 0.8s ease" }}>
        <div style={{ fontFamily: "'Caveat', cursive", fontSize: 22, color: C.sunsetLight, marginBottom: 14 }}>
          Devils Lake & Round Lake Men's Club presents
        </div>
        <a href={HOT_DOG_ROAST.eventPath} aria-label="Halloween Hot Dog Roast event details" style={{ display: "block", borderRadius: 14, overflow: "hidden", boxShadow: "0 18px 60px rgba(0,0,0,0.55)", border: "1px solid rgba(255,255,255,0.12)", aspectRatio: "16 / 9", background: C.night }}>
          <video
            autoPlay muted loop playsInline
            poster={HOT_DOG_ROAST.poster}
            aria-label="Annual Hot Dog Roast, October 31, 6 to 8 PM at Sterling's Market"
            style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
          >
            <source src={HOT_DOG_ROAST.video} type="video/mp4" />
          </video>
        </a>
        <h1 style={{ fontFamily: "'Libre Baskerville', serif", fontSize: "clamp(28px, 4.5vw, 46px)", fontWeight: 400, color: C.cream, lineHeight: 1.1, margin: "32px 0 12px 0" }}>
          Halloween Hot Dog Roast
        </h1>
        <p style={{ fontSize: "clamp(14px, 1.6vw, 18px)", color: "rgba(255,255,255,0.75)", lineHeight: 1.6, maxWidth: 600, margin: "0 auto 28px" }}>
          Saturday, October 31 · 6 to 8 PM · Free<br />
          {HOT_DOG_ROAST.venue} · {HOT_DOG_ROAST.address}
        </p>
        <Countdown target={HOT_DOG_ROAST.date} />
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <a href={HOT_DOG_ROAST.eventPath} className="btn-animated" style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "12px 28px", borderRadius: 8,
            background: C.sunset, color: C.cream,
            fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
          }}>
            Event Details
          </a>
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${HOT_DOG_ROAST.venue}, ${HOT_DOG_ROAST.address}`)}`} target="_blank" rel="noopener noreferrer" className="btn-animated" style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "12px 28px", borderRadius: 8,
            background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", color: C.cream,
            fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
          }}>
            Get Directions
          </a>
          <ShareBar url={eventUrl} title="Men's Club Halloween Hot Dog Roast - Oct 31 at Sterling's Market - Manitou Beach" />
        </div>
      </div>
    </section>
  );
}

function MensClubHero() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setTimeout(() => setLoaded(true), 80); }, []);
  const golfMode = Date.now() < GOLF_OUTING.heroUntil.getTime();

  return (
    <section style={{
      backgroundImage: golfMode ? `url(${GOLF_OUTING.poster})` : "url(/images/mens-club-hero.webp)",
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundColor: C.night,
      padding: golfMode ? "160px 24px 110px" : "180px 24px 140px",
      position: "relative", overflow: "hidden", textAlign: "center",
    }}>
      {golfMode && (
        <video
          autoPlay muted loop playsInline
          poster={GOLF_OUTING.poster}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
        >
          <source src={GOLF_OUTING.video} type="video/mp4" />
        </video>
      )}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(170deg, rgba(10,18,24,0.72) 0%, rgba(10,18,24,0.45) 50%, rgba(10,18,24,0.85) 100%)" }} />
      <div style={{ maxWidth: 800, margin: "0 auto", position: "relative", zIndex: 1, opacity: loaded ? 1 : 0, transform: loaded ? "translateY(0)" : "translateY(20px)", transition: "all 0.8s ease" }}>
        <img src="/images/mens_club_logo.webp" alt="Men's Club Logo" style={{ width: golfMode ? 180 : 96, height: golfMode ? 180 : 96, borderRadius: "50%", objectFit: "cover", marginBottom: 20, border: `3px solid rgba(255,255,255,0.18)`, boxShadow: "0 4px 24px rgba(0,0,0,0.4)" }} />
        {golfMode ? (
          <>
            <div style={{ fontFamily: "'Caveat', cursive", fontSize: 22, color: C.sunsetLight, marginBottom: 12 }}>
              Devils Lake & Round Lake Men's Club presents
            </div>
            <h1 style={{ fontFamily: "'Libre Baskerville', serif", fontSize: "clamp(34px, 6vw, 62px)", fontWeight: 400, color: C.cream, lineHeight: 1.05, margin: "0 0 14px 0" }}>
              Golf Outing 2026
            </h1>
            <p style={{ fontSize: "clamp(14px, 1.6vw, 18px)", color: "rgba(255,255,255,0.75)", lineHeight: 1.6, maxWidth: 560, margin: "0 auto 28px" }}>
              September 13, 2026 · Shotgun start 8:30 am<br />
              {GOLF_OUTING.venue} · Manitou Beach
            </p>
            <Countdown target={GOLF_OUTING.date} />
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <a href="#golf-outing" className="btn-animated" style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "12px 28px", borderRadius: 8,
                background: C.sunset, color: C.cream,
                fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
              }}>
                Event Details
              </a>
              <a href={`tel:${GOLF_OUTING.phone.replace(/[^0-9]/g, "")}`} className="btn-animated" style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "12px 28px", borderRadius: 8,
                background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", color: C.cream,
                fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
              }}>
                Call to Sign Up
              </a>
              <ShareBar title="Men's Club Golf Outing 2026 - Devils Lake Golf Course - Manitou Beach" />
            </div>
          </>
        ) : (
          <>
            <div style={{ fontFamily: "'Caveat', cursive", fontSize: 20, color: C.sunsetLight, marginBottom: 12 }}>
              501(c)(3) Nonprofit
            </div>
            <h1 style={{ fontFamily: "'Libre Baskerville', serif", fontSize: "clamp(32px, 6vw, 64px)", fontWeight: 400, color: C.cream, lineHeight: 1.05, margin: "0 0 20px 0" }}>
              Devils Lake & Round Lake<br />Men's Club
            </h1>
            <p style={{ fontSize: "clamp(14px, 1.5vw, 17px)", color: "rgba(255,255,255,0.75)", lineHeight: 1.7, maxWidth: 560, margin: "0 auto 32px" }}>
              Service, leadership, tradition, fellowship, and fun. Supporting needy families and community events across Manitou Beach since the days our grandfathers fished these lakes.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <a href="https://www.facebook.com/profile.php?id=100064837808733" target="_blank" rel="noopener noreferrer" className="btn-animated" style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "12px 28px", borderRadius: 8,
                background: C.sunset, color: C.cream,
                fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
              }}>
                Follow on Facebook
              </a>
              {Date.now() < CHRISTMAS_RECAPS_UNTIL.getTime() && (
                <a href="#christmas-baskets" className="btn-animated" style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "12px 28px", borderRadius: 8,
                  background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", color: C.cream,
                  fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
                }}>
                  Christmas 2026 Photos
                </a>
              )}
              <a href="#mens-club-events" className="btn-animated" style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "12px 28px", borderRadius: 8,
                background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", color: C.cream,
                fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
              }}>
                View Events
              </a>
              <ShareBar title="Devils Lake & Round Lake Men's Club - Manitou Beach" />
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function MensClubSponsorTicker() {
  // Two identical halves so the -50% marquee loop is seamless.
  const items = [{ name: "Thank You · 2026-27 Yearly Sponsors", badge: true }, ...MENS_CLUB_YEARLY_SPONSORS];
  const repeated = [...items, ...items];
  return (
    <a href="#sponsors" aria-label="See all 2026-2027 yearly sponsors" style={{ textDecoration: "none", display: "block" }}>
      <div style={{
        background: `linear-gradient(90deg, ${C.night} 0%, ${C.dusk} 50%, ${C.night} 100%)`,
        padding: "13px 0", overflow: "hidden", position: "relative",
        borderBottom: `1px solid ${C.sage}20`,
      }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 80, background: `linear-gradient(90deg, ${C.night}, transparent)`, zIndex: 2, pointerEvents: "none" }} />
        <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 80, background: `linear-gradient(270deg, ${C.night}, transparent)`, zIndex: 2, pointerEvents: "none" }} />
        <div className="marquee-track ticker-crawl" style={{ whiteSpace: "nowrap" }}>
          {repeated.map((s, i) => (
            <span key={i} style={{
              fontFamily: "'Libre Franklin', sans-serif",
              fontSize: 14, fontWeight: s.badge ? 700 : 500, letterSpacing: 1,
              textTransform: "uppercase", color: s.badge ? C.sunsetLight : "rgba(255,255,255,0.75)",
              padding: "0 20px", display: "inline-flex", alignItems: "center", gap: 20,
            }}>
              {s.name}
              <span style={{ width: 4, height: 4, borderRadius: "50%", background: C.sage, display: "inline-block", opacity: 0.5 }} />
            </span>
          ))}
        </div>
      </div>
    </a>
  );
}

function GolfOutingSection() {
  const details = [
    { label: "When", value: "September 13, 2026" },
    { label: "Check-In", value: "8:00 am" },
    { label: "Shotgun Start", value: "8:30 am" },
    { label: "Cost", value: "$75 / person" },
    { label: "Foursome", value: "$300 / team" },
    { label: "At the Turn", value: "Hot dogs" },
  ];

  return (
    <section id="golf-outing" style={{ background: C.warmWhite, padding: "80px 24px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <FadeIn>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <SectionLabel>September 13, 2026</SectionLabel>
            <SectionTitle center>Golf Outing at Devils Lake Golf Course</SectionTitle>
            <p style={{ fontSize: 17, color: C.textLight, lineHeight: 1.8, maxWidth: 560, margin: "0 auto" }}>
              Grab your foursome and join us for 18 holes, cart included, on the shore of Devils Lake. Every dollar raised goes right back into the community through the club's charitable programs.
            </p>
          </div>
        </FadeIn>

        <div className="mens-club-stats" style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16, marginBottom: 28 }}>
          {details.map((d, i) => (
            <FadeIn key={d.label} delay={i * 60} direction="scale">
              <div style={{ background: C.cream, borderRadius: 12, padding: "20px 12px", textAlign: "center", border: `1px solid ${C.sand}`, height: "100%" }}>
                <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.sage, marginBottom: 6, fontFamily: "'Libre Franklin', sans-serif" }}>
                  {d.label}
                </div>
                <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 17, color: C.text }}>{d.value}</div>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn delay={100}>
          <div style={{
            display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", justifyContent: "center",
            background: C.dusk, borderRadius: 16, padding: "28px 28px", marginBottom: 28, textAlign: "center",
          }}>
            <span className="mono-icon" style={{ fontSize: 36, lineHeight: 1 }}>🏌️</span>
            <div style={{ flex: "1 1 320px" }}>
              <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 20, color: C.cream, marginBottom: 6 }}>
                Hole-in-One: Win a 2-Year Lease on a Ford Bronco Sport
              </div>
              <div style={{ fontSize: 15, color: "rgba(255,255,255,0.7)", lineHeight: 1.6 }}>
                Hole-in-one prize packages courtesy of Ford / Lincoln and Bell. Ace the contest hole and drive home a Bronco Sport. Plus a chance to win a Yeti cooler on the course.
              </div>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={150}>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <SectionLabel>Thank You</SectionLabel>
            <SectionTitle center>2026 Golf Outing Sponsors</SectionTitle>
          </div>
        </FadeIn>
        <div style={{ display: "grid", gap: 14, marginBottom: 28 }}>
          {GOLF_SPONSOR_TIERS.map((tier, ti) => (
            <FadeIn key={tier.tier} delay={ti * 80}>
              <div style={{ background: C.cream, borderRadius: 14, border: `1px solid ${C.sand}`, padding: "20px 22px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: tier.accent, flexShrink: 0 }} />
                  <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.textLight, fontFamily: "'Libre Franklin', sans-serif" }}>
                    {tier.tier} Sponsor
                  </span>
                </div>
                <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
                  {tier.sponsors.map((s) => {
                    const Tag = s.url ? "a" : "div";
                    return (
                    <Tag
                      key={s.name}
                      href={s.url ? trackedUrl(s.url, 'sponsor') : undefined}
                      target={s.url ? "_blank" : undefined}
                      rel={s.url ? SPONSORED_REL : undefined}
                      style={{ display: "flex", alignItems: "center", gap: 14, flex: "1 1 280px", textDecoration: "none", color: "inherit" }}
                    >
                      {s.logo && (
                        <img src={s.logo} alt={s.name} style={{ width: 72, height: 72, objectFit: "contain", borderRadius: 8, background: "#fff", border: `1px solid ${C.sand}`, flexShrink: 0, padding: 4, boxSizing: "border-box" }} />
                      )}
                      <div>
                        <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 16, color: C.text }}>{s.name}</div>
                        {s.sub && <div style={{ fontSize: 14, color: C.textMuted, lineHeight: 1.5, marginTop: 2 }}>{s.sub}</div>}
                      </div>
                    </Tag>
                  );})}
                </div>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn delay={180}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <a href="#become-a-sponsor" className="btn-animated" style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "14px 32px", borderRadius: 8,
              background: C.sunset, color: C.cream,
              fontFamily: "'Libre Franklin', sans-serif", fontSize: 16, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
            }}>
              Put Your Business on the Course
            </a>
            <div style={{ fontSize: 15, color: C.textMuted, marginTop: 10 }}>
              Join these sponsors and support the club's charitable programs
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={200}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 32 }}>
            <div style={{ background: C.cream, borderRadius: 14, border: `1px solid ${C.sand}`, padding: "26px 26px" }}>
              <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 18, color: C.text, marginBottom: 10 }}>
                ⛳ Sign Up Your Team
              </div>
              <p style={{ fontSize: 13.5, color: C.textLight, lineHeight: 1.75, margin: "0 0 14px 0" }}>
                $300 per foursome or $75 per person. Reservations must be accompanied by a check payable to <strong>Men's Club</strong> - mail your registration and payment to 3171 Round Lake Highway, Manitou Beach, MI 49253. Flying solo? Ask to be placed on a team.
              </p>
              <a href={`tel:${GOLF_OUTING.phone.replace(/[^0-9]/g, "")}`} className="btn-animated" style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "11px 22px", borderRadius: 8,
                background: C.sage, color: C.cream,
                fontFamily: "'Libre Franklin', sans-serif", fontSize: 14, fontWeight: 700, letterSpacing: 0.5, textDecoration: "none",
              }}>
                Call {GOLF_OUTING.venue} · {GOLF_OUTING.phone}
              </a>
            </div>
            <div style={{ background: C.cream, borderRadius: 14, border: `1px solid ${C.sand}`, padding: "26px 26px" }}>
              <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 18, color: C.text, marginBottom: 10 }}>
                🚩 Sponsor a Hole - $50
              </div>
              <p style={{ fontSize: 13.5, color: C.textLight, lineHeight: 1.75, margin: "0 0 14px 0" }}>
                A sign with your business name at one of the 18 holes, seen by every golfer on the course - plus a thank-you in the golf day program. Email your name and logo to get on a hole.
              </p>
              <a href="mailto:jborton1031@gmail.com?subject=Golf%20Outing%20Hole%20Sponsorship" className="btn-animated" style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "11px 22px", borderRadius: 8,
                background: C.sunset, color: C.cream,
                fontFamily: "'Libre Franklin', sans-serif", fontSize: 14, fontWeight: 700, letterSpacing: 0.5, textDecoration: "none",
              }}>
                Email jborton1031@gmail.com
              </a>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={240}>
          <div style={{ textAlign: "center" }}>
            <p style={{ fontSize: 15, color: C.textMuted, lineHeight: 1.7, marginBottom: 12 }}>
              {GOLF_OUTING.venue} · {GOLF_OUTING.address}
            </p>
            <p style={{ fontFamily: "'Caveat', cursive", fontSize: 19, color: C.sage, margin: 0 }}>
              Save the date: Tip-Up 2027 · February 5, 6 & 7
            </p>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

function MensClubStatsSection() {
  return (
    <section style={{ background: C.cream, padding: "80px 24px" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <FadeIn>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <SectionLabel>At a Glance</SectionLabel>
            <SectionTitle center>By the Numbers</SectionTitle>
          </div>
        </FadeIn>
        <div className="mens-club-stats" style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16 }}>
          {MENS_CLUB_STATS.map((stat, i) => (
            <FadeIn key={i} delay={i * 60} direction="scale">
              <div style={{
                background: C.warmWhite, borderRadius: 12, padding: "22px 16px", textAlign: "center",
                border: `1px solid ${C.sand}`,
              }}>
                <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.sage, marginBottom: 6, fontFamily: "'Libre Franklin', sans-serif" }}>
                  {stat.label}
                </div>
                <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 16, fontWeight: 400, color: C.text, whiteSpace: "nowrap" }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: 13, color: C.textMuted, marginTop: 2 }}>{stat.sub}</div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

function MensClubMissionSection() {
  return (
    <section style={{ background: C.warmWhite, padding: "80px 24px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <FadeIn>
          <SectionLabel>Our Mission</SectionLabel>
          <SectionTitle>Serving the Community Since Day One</SectionTitle>
        </FadeIn>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 32, marginTop: 40 }}>
          <FadeIn delay={100} direction="left">
            <div>
              <p style={{ fontSize: 17, color: C.textLight, lineHeight: 1.8, margin: "0 0 18px 0" }}>
                The Devils Lake & Round Lake Men's Club is a 501(c)(3) nonprofit dedicated to improving life in the Manitou Beach community. Through the legendary Tip-Up Festival, the Fourth of July Firecracker 7K, the September Golf Outing, and the Halloween Hot Dog Roast, the club raises funds that go directly back to the people who need it most.
              </p>
              <p style={{ fontSize: 17, color: C.textLight, lineHeight: 1.8, margin: 0 }}>
                From buying laptops for college-bound students to donating thousands in toys through Toys for Tots, partnering with law enforcement for Shop with a Hero, and delivering Christmas gift baskets to families in need - the Men's Club is the backbone of Manitou Beach's charitable community.
              </p>
            </div>
          </FadeIn>
          <FadeIn delay={200} direction="right">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {MENS_CLUB_PROGRAMS.map((p, i) => (
                <div key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: "14px 16px", background: C.cream, borderRadius: 10, border: `1px solid ${C.sand}` }}>
                  <span className="mono-icon" style={{ fontSize: 24, lineHeight: 1, flexShrink: 0 }}>{p.icon}</span>
                  <div>
                    <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 16, fontWeight: 400, color: C.text }}>{p.title}</div>
                    <div style={{ fontSize: 14, color: C.textMuted, lineHeight: 1.5, marginTop: 2 }}>{p.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

function MensClubEventsSection() {
  return (
    <section id="mens-club-events" style={{ background: C.dusk, padding: "80px 24px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <FadeIn>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <SectionLabel light style={{ color: C.sunsetLight }}>Annual Calendar</SectionLabel>
            <SectionTitle center light>Events & Fundraisers</SectionTitle>
          </div>
        </FadeIn>
        <div style={{ display: "grid", gap: 16 }}>
          {MENS_CLUB_EVENTS.map((evt, i) => (
            <FadeIn key={i} delay={i * 80}>
              <div style={{
                display: "flex", gap: 0, alignItems: "stretch",
                background: "rgba(255,255,255,0.04)", borderRadius: 14, overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.06)",
              }}>
                {evt.image ? (
                  <div style={{ width: 130, flexShrink: 0 }}>
                    <img src={evt.image} alt={evt.title} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  </div>
                ) : (
                  <div style={{ width: 130, flexShrink: 0, background: "rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                  </div>
                )}
                <div style={{ flex: 1, padding: "22px 22px" }}>
                  <h3 style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 18, fontWeight: 400, color: C.cream, margin: "0 0 4px 0" }}>{evt.title}</h3>
                  <div style={{ fontSize: 14, color: C.sunsetLight, fontWeight: 600, letterSpacing: 0.5, marginBottom: 8, fontFamily: "'Libre Franklin', sans-serif" }}>{evt.date}</div>
                  <p style={{ fontSize: 15, color: "rgba(255,255,255,0.78)", lineHeight: 1.7, margin: 0 }}>{evt.desc}</p>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

// --- Event recaps: Kiwanis Christmas Baskets 2026, Shop with a Hero 2026 ---
// Each recap: the club's own words, its Facebook photos graded pixel-only (no AI regeneration),
// an uncropped masonry grid and the shared Lightbox. Each has its own deep-link key
// (?basket=NN, ?hero=NN) so it never collides with the crowd photo wall's ?photo= links on
// this page (middleware resolves those).
const recapThumb = (src) => src.replace(/\/([^/]+)$/, "/thumbs/$1");
const recapPhotos = (slug, suffix, alts) => alts.map((alt, i) => ({
  src: `/images/mens-club/${slug}/${slug}-${String(i + 1).padStart(2, "0")}.webp`,
  alt: `${alt}, ${suffix}`,
}));
const recapStrong = { color: C.text };

// the hero button points at the Christmas recaps until the end of January
const CHRISTMAS_RECAPS_UNTIL = new Date("2027-02-01T00:00:00-05:00");

// Delivered the Saturday before Christmas (Dec 19 2026). Text: the club's Facebook post of Dec 20
// plus a club member's reply to Yeti the same day. Everyone pictured is a volunteer: alt text
// describes what they are doing, never who received a basket.
// Source + graded masters: ~/MB-Assets/_Mens-Club/2026-12-20-christmas-baskets
const CHRISTMAS_BASKETS = {
  id: "christmas-baskets",
  gridId: "basket-photos",
  key: "basket",
  title: "Kiwanis Christmas Baskets 2026",
  badge: "Delivered Saturday, December 19, 2026",
  lead: 2, // photo 03: the whole volunteer crew at the warehouse door
  photos: recapPhotos("christmas-baskets-2026", "Kiwanis Christmas Baskets 2026, Lenawee County", [
    "A volunteer at the Christmas basket packing day",
    "Volunteers with a pallet stacked with boxes for the Christmas baskets",
    "The volunteer crew together at the warehouse door, some in Santa hats",
    "Three volunteers in the warehouse",
    "A volunteer carrying a tray over crates of bread",
    "A volunteer pushing a cart past stacked boxes",
    "A volunteer at the packing table",
    "A volunteer holding oranges beside a crate of oranges",
    "A volunteer loading bread and milk into a cart",
    "Volunteers filling boxes in shopping carts",
    "Two volunteers packing boxes in shopping carts",
    "A volunteer in the warehouse",
    "A volunteer pushing a cart loaded with a box",
    "A volunteer in the back of a delivery truck",
    "Two volunteers packing boxes",
    "A volunteer in a Santa dress carrying loaves of bread past sacks of produce",
    "Three volunteers smiling together",
    "Volunteers in Santa hats in front of the Kiwanis banners",
    "A volunteer with a hand truck at the delivery truck",
  ]),
  body: [
    <>Another heartwarming weekend! The Kiwanis Christmas baskets were assembled and delivered on the Saturday before Christmas to <strong style={recapStrong}>local families in need</strong>, recommended by school staff and community members.</>,
    <>The Kiwanis organizes it and provides the perishable food, and the Men's Club provides the <strong style={recapStrong}>hams</strong>. The Land &amp; Lake Ladies Club and the Lakes Preservation League pitch in too, so many local families receive a wonderful supply of food and everyday goods.</>,
    <>The perishable goods were assembled at McAuliffe's Meats, a key part of providing the hams and perishables. Thank you, Pat, for all you do for the community. Merry Christmas!</>,
  ],
  openLabel: "Open the Kiwanis Christmas Baskets photos",
  shareText: "The Kiwanis Christmas baskets went out to local families the Saturday before Christmas, with hams from the Devils Lake & Round Lake Men's Club. See the photos:",
};

// Saturday Dec 12 2026 at Meijer. Recap text is from the club's own Facebook post (Dec 18).
// Kids' names and schools from the FB captions are deliberately left off this public page.
// Source + graded masters: ~/MB-Assets/_Mens-Club/2026-12-18-shop-with-a-hero
const SHOP_WITH_A_HERO = {
  id: "shop-with-a-hero",
  gridId: "swah-photos",
  key: "hero",
  title: "Shop with a Hero 2026",
  badge: "Saturday, December 12, 2026 · Meijer",
  lead: 8, // photo 09: student + officer with the sign at their cart
  photos: recapPhotos("shop-with-a-hero-2026", "Shop with a Hero 2026 at Meijer, Lenawee County", [
  "A uniformed local hero at the register",
  "Students and local heroes together at the front of the store, one student holding the Shopping with a Hero sign",
  "A student holding the I'm Shopping with a Hero Today sign beside a uniformed hero",
  "A student and a uniformed hero holding the I'm Shopping with a Hero Today sign",
  "Local heroes and a volunteer in a Santa hat by the front windows",
  "A smiling uniformed hero with a shopping cart",
  "A young shopper holding the sign with two volunteers at the registers",
  "A young shopper holding the sign and a bunch of red roses at the checkout",
  "A student holding the I'm Shopping with a Hero Today sign beside an officer leaning on their cart in the toy aisle",
  "Two students and a uniformed hero by the front windows",
  "Two Meijer team members who helped at the registers",
  "A Men's Club volunteer in a Santa hat holding up the Shopping with a Hero sign",
  "A student smiling with a shopping cart near the front windows",
  "Two students with their sign and cart at the checkout",
  "A student holding the sign beside a uniformed hero",
  "A student holding the sign in front of a uniformed hero",
  "A young shopper holding the sign beside a volunteer carrying Meijer bags",
  "Local heroes searching the toy department",
  "A volunteer in a Santa hat with two uniformed heroes",
  "A student holding the sign with a uniformed hero crouching alongside",
  "A student holding the sign beside a uniformed hero",
  "A student holding the sign behind a shopping cart",
  "A group of local heroes with a volunteer in a Christmas sweater",
  ]),
  body: [
    <>What a weekend. On Saturday, <strong style={recapStrong}>44 students</strong> from the Addison, Onsted and Hudson schools went Christmas shopping at Meijer with local heroes from law enforcement and first responders.</>,
    <>The day before, the club did its Toys for Tots shopping at Meijer: <strong style={recapStrong}>$10,522.59</strong> in toys and goodies, with $1,546.93 saved thanks to Santa Bucks, mPerks and sales.</>,
    <>A big thank you to the Meijer team for all your help, especially Lisa, Nikki, Kortnie and Liz. So proud of what the Men's Club does for local families. Merry Christmas!</>,
  ],
  extraLink: { href: "https://cmrphotography15.pixieset.com/shopwithahero/", label: "Full gallery by CMR Photography ↗" },
  openLabel: "Open the Shop with a Hero photos",
  shareText: "44 local kids went Christmas shopping with local heroes at Shop with a Hero 2026, with the Devils Lake & Round Lake Men's Club. See the photos:",
};

function EventRecapSection({ recap: r }) {
  const [open, setOpen] = useState(null); // index | null
  const tag = (i) => String(i + 1).padStart(2, "0");

  // Deep link ?<key>=NN opens that photo
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get(r.key)?.match(/^(\d{1,2})$/);
    if (!m) return;
    const idx = Number(m[1]) - 1;
    if (idx >= 0 && idx < r.photos.length) setOpen(idx);
  }, [r]);
  useEffect(() => {
    if (open !== null) {
      window.history.replaceState(null, "", `${window.location.pathname}?${r.key}=${tag(open)}`);
    } else if (new URLSearchParams(window.location.search).has(r.key)) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [open, r]);

  const lead = r.photos[r.lead];
  const p = { fontSize: 15, color: C.textLight, lineHeight: 1.75, margin: "0 0 14px 0" };
  const btn = {
    display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 24px", borderRadius: 8, textDecoration: "none",
    fontFamily: "'Libre Franklin', sans-serif", fontSize: 13, fontWeight: 600, letterSpacing: 0.5,
  };

  return (
    <section id={r.id} style={{ background: C.cream, padding: "80px 24px", scrollMarginTop: 80 }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <FadeIn>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <SectionLabel>Thank You</SectionLabel>
            <SectionTitle center>{r.title}</SectionTitle>
          </div>
        </FadeIn>

        <FadeIn>
          <div className="mobile-col-1" style={{
            display: "grid", gridTemplateColumns: "1fr 1.1fr", gap: 0,
            background: C.warmWhite, border: `1px solid ${C.sand}`, borderRadius: 20, overflow: "hidden", marginBottom: 48,
          }}>
            <button onClick={() => setOpen(r.lead)} aria-label={r.openLabel} style={{ padding: 0, border: "none", background: C.sand, cursor: "pointer", lineHeight: 0 }}>
              <img src={lead.src} alt={lead.alt} style={{ width: "100%", height: "100%", maxHeight: 560, objectFit: "cover", display: "block" }} />
            </button>
            <div style={{ padding: "40px 40px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 8, width: "fit-content",
                background: `${C.sunset}18`, border: `1px solid ${C.sunset}45`, borderRadius: 6, padding: "6px 14px", marginBottom: 20,
                fontFamily: "'Libre Franklin', sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2.5, textTransform: "uppercase", color: C.sunset,
              }}>
                {r.badge}
              </div>
              {r.body.map((para, i) => <p key={i} style={p}>{para}</p>)}
              <div style={{ fontFamily: "'Caveat', cursive", fontSize: 26, color: C.sunset, marginBottom: 22 }}>
                The Devils Lake & Round Lake Men's Club
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <a href={`#${r.gridId}`} className="btn-animated" style={{ ...btn, background: C.sunset, color: C.cream }}>
                  See all {r.photos.length} photos ↓
                </a>
                {r.extraLink && (
                  <a href={r.extraLink.href} target="_blank" rel="noopener noreferrer" className="btn-animated" style={{
                    ...btn, background: "transparent", border: `1px solid ${C.sand}`, color: C.text,
                  }}>
                    {r.extraLink.label}
                  </a>
                )}
              </div>
            </div>
          </div>
        </FadeIn>

        {/* Masonry: every photo keeps its own shape, so no heads or signs get cropped */}
        <div id={r.gridId} style={{ columnWidth: 240, columnGap: 10, scrollMarginTop: 80 }}>
          {r.photos.map((ph, i) => (
            <FadeIn key={ph.src} delay={Math.min(i, 8) * 30} direction="scale" style={{ breakInside: "avoid", WebkitColumnBreakInside: "avoid", marginBottom: 10 }}>
              <div onClick={() => setOpen(i)} style={{ borderRadius: 10, overflow: "hidden", cursor: "pointer", background: C.warmWhite, lineHeight: 0 }}>
                <img
                  src={recapThumb(ph.src)}
                  alt={ph.alt}
                  loading="lazy"
                  style={{ width: "100%", height: "auto", display: "block", transition: "transform 0.35s ease" }}
                  onMouseEnter={e => e.currentTarget.style.transform = "scale(1.04)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
                />
              </div>
            </FadeIn>
          ))}
        </div>
        <p style={{ fontSize: 13, color: C.textMuted, textAlign: "center", margin: "18px 0 0 0" }}>
          Photos shared by the Devils Lake & Round Lake Men's Club.
        </p>

        {open !== null && (
          <Lightbox
            photos={r.photos.map(ph => ph.src)}
            index={open}
            setIndex={setOpen}
            onClose={() => setOpen(null)}
            title={r.title}
            shareUrl={`${typeof window !== "undefined" ? window.location.origin : ""}/mens-club?${r.key}=${tag(open)}`}
            shareText={r.shareText}
          />
        )}
      </div>
    </section>
  );
}

function MensClubGallerySection() {
  // Gallery photos - add image paths here as they become available
  const galleryPhotos = [
    { src: "/images/mens-club/tip-up-1.webp", caption: "Tip-Up Festival" },
    { src: "/images/mens-club/tip-up-2.webp", caption: "Tip-Up Festival" },
    { src: "/images/mens-club/tip-up-3.webp", caption: "Tip-Up Festival" },
    { src: "/images/mens-club/tip-up-4.webp", caption: "Tip-Up Festival" },
    { src: "/images/mens-club/tip-up-5.webp", caption: "Tip-Up Festival" },
    { src: "/images/mens-club/tip-up-6.webp", caption: "Tip-Up Festival" },
    { src: "/images/mens-club/tip-up-7.webp", caption: "Tip-Up Festival" },
    { src: "/images/mens-club/firecracker-7k.webp", caption: "Firecracker 7K" },
    { src: "/images/mens-club/firecracker-7k-2.webp", caption: "Firecracker 7K" },
    { src: "/images/mens-club/auction.webp", caption: "Benefit Auction" },
    { src: "/images/mens-club/fireworks.webp", caption: "July 4th Fireworks" },
    { src: "/images/mens-club/shop-with-a-hero.webp", caption: "Shop with a Hero" },
    { src: "/images/mens-club/toys-for-tots.webp", caption: "Toys for Tots" },
  ];

  return galleryPhotos.length > 0 ? (
    <section style={{ background: C.cream, padding: "80px 24px" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <FadeIn>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <SectionLabel>Memories</SectionLabel>
            <SectionTitle center>Gallery</SectionTitle>
          </div>
        </FadeIn>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
          {galleryPhotos.map((photo, i) => (
            <FadeIn key={i} delay={i * 60} direction="scale">
              <div style={{ borderRadius: 12, overflow: "hidden", position: "relative", aspectRatio: "4/3" }}>
                <img src={photo.src} alt={photo.caption} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                {photo.caption && (
                  <div style={{
                    position: "absolute", bottom: 0, left: 0, right: 0,
                    padding: "10px 14px", background: "linear-gradient(transparent, rgba(10,18,24,0.8))",
                    fontSize: 14, color: C.cream, fontFamily: "'Libre Franklin', sans-serif",
                  }}>
                    {photo.caption}
                  </div>
                )}
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  ) : null;
}

// Real club programs from the 2026 sponsor letter: $130/yr Yearly Sponsor, $50 golf hole.
// Form default is tiers[1] (Yearly Sponsor) — keep it second in this array.
const MENS_CLUB_SPONSOR_TIERS = [
  {
    level: "Golf Hole Sponsor", amount: 50,
    perks: [
      "A sign with your business name at one of the 18 holes at the Golf Outing",
      "Acknowledged in the golf day program and brochure",
    ],
  },
  {
    level: "Yearly Sponsor", amount: 130,
    perks: [
      "Your name on the banner displayed at every club event - Tip-Up, Firecracker 7K, Golf Outing, and the Halloween Hot Dog Roast",
      "Your name printed on the back of the Firecracker 7K race t-shirts",
      "Your name displayed on a hole at the Golf Outing",
      "A cling label for your door or window",
    ],
  },
];

const YEARLY_SPONSOR_PERK_CARDS = [
  { icon: "🚩", title: "Banner at Every Event", desc: "Your name on the club banner at Tip-Up, the Firecracker 7K, the Golf Outing, and the Halloween Hot Dog Roast." },
  { icon: "👕", title: "On the 7K Race Shirts", desc: "Printed on the back of every Firecracker 7K run/walk t-shirt - worn all over the lakes, all summer long." },
  { icon: "⛳", title: "Your Own Golf Hole", desc: "Your name displayed on a hole at the September Golf Outing at Devils Lake Golf Course." },
  { icon: "🪟", title: "Window Cling", desc: "A cling label for your door or window that tells everyone you back the lakes community." },
];

// 2026-2027 Yearly Sponsors, transcribed from the club's golf brochure.
// url: official website when one exists, else the business's own Facebook page,
// else null (renders as plain text). Verified July 2026.

function MensClubSponsorWall() {
  return (
    <section id="sponsors" style={{ background: C.warmWhite, padding: "80px 24px" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <FadeIn>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <SectionLabel>Thank You</SectionLabel>
            <SectionTitle center>2026-2027 Yearly Sponsors</SectionTitle>
            <p style={{ fontSize: 17, color: C.textLight, lineHeight: 1.8, maxWidth: 560, margin: "0 auto" }}>
              These {MENS_CLUB_YEARLY_SPONSORS.length} businesses and families fund everything the club does - from student laptops to the fireworks over the lake. When you see their name, thank them.
            </p>
          </div>
        </FadeIn>
        <FadeIn delay={100}>
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "8px 20px",
            background: C.cream, border: `1px solid ${C.sand}`, borderRadius: 16, padding: "28px 28px",
          }}>
            {MENS_CLUB_YEARLY_SPONSORS.map((s) => (
              <div key={s.name} style={{ display: "flex", gap: 9, alignItems: "flex-start", padding: "5px 0", fontFamily: "'Libre Franklin', sans-serif", fontSize: 15, lineHeight: 1.45 }}>
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: C.sunset, flexShrink: 0, marginTop: 6 }} />
                {s.url ? (
                  <a href={trackedUrl(s.url, 'sponsor')} target="_blank" rel={outboundRel(s, { sponsored: true })} className="link-hover-underline" style={{ color: C.lakeDark, textDecoration: "none" }}>
                    {s.name}
                  </a>
                ) : (
                  <span style={{ color: C.text }}>{s.name}</span>
                )}
              </div>
            ))}
          </div>
        </FadeIn>
        <FadeIn delay={150}>
          <p style={{ textAlign: "center", fontSize: 16, color: C.textLight, marginTop: 24, marginBottom: 0 }}>
            Want your name on this wall, the race shirts, and the event banner?{" "}
            <a href="#become-a-sponsor" style={{ color: C.sunset, fontWeight: 600, textDecoration: "none" }}>Become a Yearly Sponsor for $130 →</a>
          </p>
        </FadeIn>
      </div>
    </section>
  );
}

function MensClubSponsorForm() {
  return (
    <section id="become-a-sponsor" style={{ background: C.cream, padding: "80px 24px" }}>
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <FadeIn>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <SectionLabel>Support the Mission</SectionLabel>
            <SectionTitle center>Become a Yearly Sponsor</SectionTitle>
            <p style={{ fontSize: 17, color: C.textLight, lineHeight: 1.8, maxWidth: 560, margin: "0 auto" }}>
              For <strong style={{ color: C.text }}>$130 a year</strong>, your name travels with the club through every season - and every dollar funds laptops for students, Toys for Tots, Shop with a Hero, and families in need right here at the lakes.
            </p>
          </div>
        </FadeIn>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14, marginBottom: 28 }}>
          {YEARLY_SPONSOR_PERK_CARDS.map((p, i) => (
            <FadeIn key={p.title} delay={i * 60} direction="scale">
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: "18px 20px", background: C.warmWhite, borderRadius: 12, border: `1px solid ${C.sand}`, height: "100%" }}>
                <span className="mono-icon" style={{ fontSize: 26, lineHeight: 1, flexShrink: 0 }}>{p.icon}</span>
                <div>
                  <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 17, color: C.text }}>{p.title}</div>
                  <div style={{ fontSize: 12.5, color: C.textLight, lineHeight: 1.6, marginTop: 3 }}>{p.desc}</div>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn delay={100}>
          <div style={{
            display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap",
            background: C.dusk, borderRadius: 14, padding: "20px 24px", marginBottom: 36,
          }}>
            <span className="mono-icon" style={{ fontSize: 30, lineHeight: 1 }}>📅</span>
            <div style={{ flex: "1 1 300px" }}>
              <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 16, color: C.cream, marginBottom: 4 }}>
                Sponsorships are due by May 1st
              </div>
              <div style={{ fontSize: 15, color: "rgba(255,255,255,0.7)", lineHeight: 1.6 }}>
                That's the cutoff to get your name on the 7K shirts, your golf hole sign, and the event banner for the year.
              </div>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={140}>
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 20, color: C.text, marginBottom: 6 }}>
              Apply online
            </div>
            <p style={{ fontSize: 15, color: C.textMuted, lineHeight: 1.7, maxWidth: 520, margin: "0 auto" }}>
              Enter your name <em>exactly as you want it to appear</em> on the banner and t-shirt. Prefer paper? Mail your form and check, payable to <strong style={{ color: C.textLight }}>The Devils Lake & Round Lake Men's Club</strong>, to 3171 Round Lake Hwy., Manitou Beach, MI 49253.
            </p>
          </div>
        </FadeIn>
        <CommunityDonationForm
          orgName="Devils Lake & Round Lake Men's Club"
          submitEndpoint="/api/mens-club-sponsor"
          tiers={MENS_CLUB_SPONSOR_TIERS}
          accentColor={C.sunset}
          note="A club representative will follow up within 2 business days to arrange payment by check. The Devils Lake & Round Lake Men's Club is a 501(c)(3) nonprofit - EIN 46-4087550 - so your sponsorship may be tax deductible."
        />
      </div>
    </section>
  );
}

function MensClubGetInvolved() {
  return (
    <section style={{ background: C.warmWhite, padding: "80px 24px" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", textAlign: "center" }}>
        <FadeIn>
          <SectionLabel>Get Involved</SectionLabel>
          <SectionTitle center>Join the Club</SectionTitle>
          <p style={{ fontSize: 17, color: C.textLight, lineHeight: 1.8, marginBottom: 32 }}>
            Whether you want to volunteer at Tip-Up, help with the fireworks, or just meet good people who care about this community - the Men's Club is always looking for new members.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <a href="https://www.facebook.com/profile.php?id=100064837808733" target="_blank" rel="noopener noreferrer" className="btn-animated" style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "14px 32px", borderRadius: 8,
              background: C.sunset, color: C.cream,
              fontFamily: "'Libre Franklin', sans-serif", fontSize: 16, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
            }}>
              Message on Facebook
            </a>
            <a href="https://maps.google.com/?q=3171+Round+Lake+Hwy+Manitou+Beach+MI+49253" target="_blank" rel="noopener noreferrer" className="btn-animated" style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "14px 32px", borderRadius: 8,
              background: "transparent", border: `1.5px solid ${C.sand}`, color: C.text,
              fontFamily: "'Libre Franklin', sans-serif", fontSize: 16, fontWeight: 600, letterSpacing: 0.5, textDecoration: "none",
            }}>
              Get Directions
            </a>
          </div>
          <p style={{ fontSize: 14, color: C.textMuted, marginTop: 20 }}>
            3171 Round Lake Hwy, Manitou Beach, MI 49253
          </p>
        </FadeIn>
      </div>
    </section>
  );
}

export default function MensClubPage() {
  const subScrollTo = (id) => { window.location.href = "/#" + id; };

  return (
    <div style={{ fontFamily: "'Libre Franklin', sans-serif", background: C.cream, color: C.text, overflowX: "hidden" }}>
<SEOHead
        title="Men's Club"
        description="Devils Lake & Round Lake Men's Club - 501(c)(3) serving Manitou Beach, Michigan. Tip-Up Festival, Firecracker 7K, Golf Outing, yearly sponsorships, and membership."
        path="/mens-club"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: "Men's Club", path: '/mens-club' },
        ]}
      />
<GlobalStyles />
      <ScrollProgress />
      <Navbar activeSection="" scrollTo={subScrollTo} isSubPage={true} />
      {Date.now() < HOT_DOG_ROAST.heroUntil.getTime() ? <HotDogRoastHero /> : <MensClubHero />}
      <MensClubSponsorTicker />
      {Date.now() < GOLF_OUTING.heroUntil.getTime() && (
        <>
          <GolfOutingSection />
          <WaveDivider topColor={C.warmWhite} bottomColor={C.cream} />
        </>
      )}
      <MensClubStatsSection />
      <WaveDivider topColor={C.cream} bottomColor={C.warmWhite} />
      <MensClubMissionSection />
      <DiagonalDivider topColor={C.warmWhite} bottomColor={C.dusk} />
      <MensClubEventsSection />
      <WaveDivider topColor={C.dusk} bottomColor={C.cream} flip />
      <EventRecapSection recap={CHRISTMAS_BASKETS} />
      <EventRecapSection recap={SHOP_WITH_A_HERO} />
      <EventPhotoWall slug="mens-club" title="Men's Club" />
      <MensClubGallerySection />
      <MensClubSponsorWall />
      <MensClubSponsorForm />
      <WaveDivider topColor={C.cream} bottomColor={C.warmWhite} />
      <MensClubGetInvolved />
      <WaveDivider topColor={C.warmWhite} bottomColor={C.cream} />
      <NewsletterInline />
      <Footer scrollTo={subScrollTo} />
    </div>
  );
}

