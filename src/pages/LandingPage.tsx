import { ArrowRight, Check, Shield, BarChart3, QrCode, Link2, Database, Clock } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { useRouter } from '../context/RouterContext';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { navigate } = useRouter();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      <PublicHeader />

      <main>
        {/* Hero Split */}
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 lg:pt-24 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                Link Management &amp; Click Analytics
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-slate-900 dark:text-slate-50 text-balance">
                Shorten links with clarity and measure every click
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
                Linklytics gives your team custom short URLs, expiration controls, downloadable PNG
                QR codes, and real click-event analytics backed by MongoDB Atlas and authenticated
                REST APIs.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors cursor-pointer"
                >
                  <span>{isAuthenticated ? 'Go to Dashboard' : 'Create Free Account'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  Sign in
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Custom aliases
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  QR PNG export
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  JWT-protected analytics
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[420px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900">
              <img
                src="/src/assets/images/linklytics_hero_optics_1798425514107.jpg"
                alt="Optical glass prisms refracting a cobalt light beam across a slate surface"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <p className="font-mono text-xs text-slate-300">
                  POST /api/urls → 302 Redirect → ClickEvent Logged
                </p>
                <p className="mt-1 font-display text-lg font-semibold">
                  Atomic click tracking on every redirect
                </p>
              </div>
            </div>
          </div>

          {/* 4-column summary strip below hero */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-slate-200 dark:border-slate-800 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="py-6 sm:px-6 first:sm:pl-0">
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">01. Shortening</p>
              <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Unique Codes &amp; Aliases
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                7-character cryptographic codes or custom slugs with collision checks.
              </p>
            </div>
            <div className="py-6 sm:px-6">
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">02. Analytics</p>
              <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Time-Series Clicks
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Daily and monthly charts, devices, browsers, and referrer hosts.
              </p>
            </div>
            <div className="py-6 sm:px-6">
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">03. QR Codes</p>
              <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Print-Ready PNGs
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                512px high-contrast QR codes generated for every shortened URL.
              </p>
            </div>
            <div className="py-6 sm:px-6 last:sm:pr-0">
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">04. Lifecycle</p>
              <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Expiry &amp; Controls
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Pause, edit, reactivate, or schedule expiration dates on any link.
              </p>
            </div>
          </div>
        </section>

        {/* Asymmetric Capabilities Bento */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-20 border-t border-slate-200 dark:border-slate-800">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              Built for teams that need reliable links and honest reporting
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              Every link action writes directly to MongoDB with ownership enforcement, validated
              inputs, and clear status handling for active, paused, and expired URLs.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-8">
              <Link2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                01. Validated shortening and lifecycle control
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Restrict destinations to valid HTTP and HTTPS addresses, block redirect loops back
                to your own domain, prevent duplicate aliases with unique MongoDB indexes, and
                manage link states from one searchable, paginated workspace.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-800 pt-5 text-sm">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">Custom Aliases</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">3–40 chars with reserved-route protection</p>
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">Search &amp; Filters</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Filter by Active, Inactive, or Expired</p>
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">Auto-Expiry Job</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Hourly cron marks past-due links inactive</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-8 flex flex-col justify-between">
              <div>
                <QrCode className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                  02. Instant QR codes
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Generate and download crisp 512px PNG QR codes for flyers, slide decks, and
                  packaging directly from any link detail page.
                </p>
              </div>
              <p className="mt-6 font-mono text-xs text-slate-500 dark:text-slate-400">
                GET /api/urls/:id/qr?download=1
              </p>
            </div>
          </div>
        </section>

        {/* Analytics Section */}
        <section id="analytics" className="mx-auto max-w-6xl px-6 py-20 border-t border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
                Real click-event analytics, never synthetic numbers
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Whenever someone visits a short URL, Linklytics atomically increments the link
                counter and stores a structured ClickEvent document capturing timestamp, referrer
                hostname, device category, browser, OS, and proxy-verified country header when
                available.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  Daily and monthly time-series aggregation pipelines
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  Device, browser, and referrer breakdowns
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  Per-link analytics view and CSV export
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6 sm:p-8">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Tracked ClickEvent schema
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Indexed in MongoDB by urlId, ownerId, and clickedAt for fast dashboard queries.
              </p>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-4">Field</th>
                      <th className="py-2.5 pr-4">Type</th>
                      <th className="py-2.5">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono text-xs">
                    <tr>
                      <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100">urlId</td>
                      <td className="py-2.5 pr-4 text-blue-700 dark:text-blue-400">ObjectId</td>
                      <td className="py-2.5 font-sans text-slate-600 dark:text-slate-400">Reference to Url document</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100">clickedAt</td>
                      <td className="py-2.5 pr-4 text-blue-700 dark:text-blue-400">Date</td>
                      <td className="py-2.5 font-sans text-slate-600 dark:text-slate-400">Server UTC timestamp on redirect</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100">referrer</td>
                      <td className="py-2.5 pr-4 text-blue-700 dark:text-blue-400">String</td>
                      <td className="py-2.5 font-sans text-slate-600 dark:text-slate-400">Parsed Referer hostname or Direct</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100">deviceType</td>
                      <td className="py-2.5 pr-4 text-blue-700 dark:text-blue-400">Enum</td>
                      <td className="py-2.5 font-sans text-slate-600 dark:text-slate-400">Desktop, Mobile, Tablet, Bot, Unknown</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100">browser</td>
                      <td className="py-2.5 pr-4 text-blue-700 dark:text-blue-400">String</td>
                      <td className="py-2.5 font-sans text-slate-600 dark:text-slate-400">User-Agent detection</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100">country</td>
                      <td className="py-2.5 pr-4 text-blue-700 dark:text-blue-400">String | null</td>
                      <td className="py-2.5 font-sans text-slate-600 dark:text-slate-400">Trusted proxy geo header when present</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Security & Architecture */}
        <section id="security" className="mx-auto max-w-6xl px-6 py-20 border-t border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                Strict user isolation
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Every private endpoint verifies the signed JWT and scopes queries by ownerId so
                accounts can only read, edit, delete, or analyze their own URLs.
              </p>
            </div>
            <div>
              <Database className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                Hardened API layer
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Zod input validation, bcrypt password hashing, rate limiting on auth and redirects,
                helmet security headers, and strict CORS allowlisting.
              </p>
            </div>
            <div id="architecture">
              <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                Render-ready architecture
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Single Express + TypeScript backend serves both the REST API, short-link redirects,
                and the built Vite React frontend with graceful shutdown and health checks.
              </p>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-6 py-20 border-t border-slate-200 dark:border-slate-800">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-8 sm:p-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                Start managing your links in Linklytics
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Create an account to shorten URLs, download QR codes, and monitor click activity.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17]">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-6 py-8 text-sm text-slate-500 dark:text-slate-400">
          <span className="font-display font-semibold text-slate-900 dark:text-slate-100">
            Linklytics
          </span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              Register
            </button>
            <span>© {new Date().getFullYear()} Linklytics</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
