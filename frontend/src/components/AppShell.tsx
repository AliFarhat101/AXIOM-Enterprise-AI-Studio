import { ReactNode, useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from 'react-i18next'
import i18n from '../i18n'

// ── Types ─────────────────────────────────────────────────────────────────

interface NavItem {
  to: string
  end?: boolean
  labelKey: string
  icon: ReactNode
}

// ── Nav items ─────────────────────────────────────────────────────────────

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    end: true,
    labelKey: 'nav.dashboard',
    icon: (
      <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  {
    to: '/documents',
    labelKey: 'nav.documents',
    icon: (
      <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      </svg>
    ),
  },
  {
    to: '/agents',
    labelKey: 'nav.agents',
    icon: (
      <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
      </svg>
    ),
  },
]

// ── Axiom mark ────────────────────────────────────────────────────────────

function AxiomMark() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 shrink-0" aria-hidden>
      <polygon points="10,2 18,17 2,17" stroke="#C9A227" strokeWidth="1.6" strokeLinejoin="round" fill="none" />
      <line x1="10" y1="2" x2="10" y2="17" stroke="#C9A227" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

const SPACE_GROTESK: React.CSSProperties = {
  fontFamily: '"Space Grotesk", Inter, system-ui, sans-serif',
}

// ── Chevron icons ─────────────────────────────────────────────────────────

function ChevronLeft() {
  return (
    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
    </svg>
  )
}

function ChevronRight() {
  return (
    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  )
}

// ── Nav item with tooltip ─────────────────────────────────────────────────

function NavItemRow({ item, collapsed, isRTL }: { item: NavItem; collapsed: boolean; isRTL: boolean }) {
  const { t } = useTranslation()
  const label = t(item.labelKey)

  return (
    <div className="relative group">
      <NavLink
        to={item.to}
        end={item.end}
        className={`flex items-center gap-2.5 rounded-lg text-sm font-medium transition-colors outline-none ${
          collapsed ? 'justify-center px-0 py-2' : 'px-3 py-2'
        }`}
        style={({ isActive }) =>
          isActive
            ? { backgroundColor: '#C9A227', color: '#121A2E' }
            : { color: 'rgba(245,246,250,0.70)' }
        }
        onMouseEnter={(e) => {
          if (!e.currentTarget.getAttribute('aria-current')) {
            e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.07)'
            e.currentTarget.style.color = '#F5F6FA'
          }
        }}
        onMouseLeave={(e) => {
          if (!e.currentTarget.getAttribute('aria-current')) {
            e.currentTarget.style.backgroundColor = ''
            e.currentTarget.style.color = 'rgba(245,246,250,0.70)'
          }
        }}
      >
        {item.icon}
        {!collapsed && label}
      </NavLink>

      {/* Tooltip — only when collapsed, positioned on the open side */}
      {collapsed && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            // In RTL the sidebar is on the right, so tooltip goes to the LEFT
            ...(isRTL
              ? { right: '100%', marginRight: 10 }
              : { left: '100%', marginLeft: 10 }),
            top: '50%',
            transform: 'translateY(-50%)',
            paddingInline: 8,
            paddingBlock: 4,
            backgroundColor: '#1C2333',
            color: '#F5F6FA',
            fontSize: 12,
            fontWeight: 500,
            borderRadius: 6,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            zIndex: 50,
            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
          }}
          className="opacity-0 group-hover:opacity-100 transition-opacity duration-150"
        >
          {label}
          {/* Arrow tip pointing toward the sidebar */}
          <span
            style={{
              position: 'absolute',
              top: '50%',
              transform: 'translateY(-50%)',
              border: '4px solid transparent',
              ...(isRTL
                ? { left: '100%', borderLeftColor: '#1C2333' }
                : { right: '100%', borderRightColor: '#1C2333' }),
            }}
          />
        </div>
      )}
    </div>
  )
}

// ── AppShell ──────────────────────────────────────────────────────────────

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const { t } = useTranslation()
  const lang = i18n.language as 'en' | 'ar'
  const isRTL = lang === 'ar'
  const initial = user?.display_name?.charAt(0).toUpperCase() ?? '?'

  // Sidebar collapse state
  const [collapsed, setCollapsed] = useState(false)

  // Cursor glow
  const mainRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const [glowPos, setGlowPos] = useState<{ x: number; y: number } | null>(null)
  const prefersReduced =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false

  useEffect(() => {
    if (prefersReduced) return
    const handle = (e: MouseEvent) => {
      if (rafRef.current !== null) return
      rafRef.current = requestAnimationFrame(() => {
        const rect = mainRef.current?.getBoundingClientRect()
        if (rect) {
          setGlowPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
        }
        rafRef.current = null
      })
    }
    window.addEventListener('mousemove', handle, { passive: true })
    return () => {
      window.removeEventListener('mousemove', handle)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [prefersReduced])

  const sidebarWidth = collapsed ? 64 : 220

  // Chevron direction: in LTR, expanded=left arrow, collapsed=right arrow.
  // In RTL, sidebar is on the right so we flip: expanded=right arrow, collapsed=left arrow.
  const CollapseIcon = isRTL
    ? (collapsed ? ChevronLeft : ChevronRight)
    : (collapsed ? ChevronRight : ChevronLeft)

  return (
    <div className="flex h-screen rtl:flex-row-reverse" style={{ backgroundColor: '#F7F8FA' }}>

      {/* ── Sidebar ── */}
      <aside
        className="shrink-0 flex flex-col select-none overflow-hidden"
        style={{
          width: sidebarWidth,
          transition: 'width 200ms ease',
          backgroundColor: '#121A2E',
          // Shadow on the inner edge (between sidebar and content)
          boxShadow: isRTL
            ? 'inset 1px 0 0 rgba(0,0,0,0.22), -3px 0 10px rgba(0,0,0,0.10)'
            : 'inset -1px 0 0 rgba(0,0,0,0.22), 3px 0 10px rgba(0,0,0,0.10)',
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center px-3 pt-5 pb-4 overflow-hidden"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.07)', minHeight: 64 }}
        >
          {collapsed ? (
            /* Collapsed: centered logo mark only */
            <div className="flex justify-center w-full">
              <div className="relative flex items-center justify-center">
                <div
                  aria-hidden
                  style={{
                    position: 'absolute', inset: -6, borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(201,162,39,0.30) 0%, transparent 70%)',
                    filter: 'blur(5px)', pointerEvents: 'none',
                  }}
                />
                <AxiomMark />
              </div>
            </div>
          ) : (
            /* Expanded: mark + wordmark + tagline */
            <div className="flex flex-col gap-1 w-full ps-2">
              <div className="flex items-center gap-2.5">
                <div className="relative shrink-0 flex items-center justify-center">
                  <div
                    aria-hidden
                    style={{
                      position: 'absolute', inset: -6, borderRadius: '50%',
                      background: 'radial-gradient(circle, rgba(201,162,39,0.30) 0%, transparent 70%)',
                      filter: 'blur(5px)', pointerEvents: 'none',
                    }}
                  />
                  <AxiomMark />
                </div>
                <span
                  className="font-semibold text-[17px] tracking-[0.08em] whitespace-nowrap"
                  style={{ ...SPACE_GROTESK, color: '#C9A227' }}
                >
                  AXIOM
                </span>
              </div>
              {/* FIX 1: removed whitespace-nowrap and overflow-hidden — tagline wraps freely */}
              <p className="text-[11px] leading-snug ps-7"
                style={{ color: 'rgba(245,246,250,0.40)' }}>
                {t('auth.brandTagline')}
              </p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto overflow-x-hidden">
          {NAV_ITEMS.map((item) => (
            <NavItemRow key={item.to} item={item} collapsed={collapsed} isRTL={isRTL} />
          ))}
        </nav>

        {/* Toggle button — chevron flips correctly for RTL */}
        <div className="px-2 pb-2 flex justify-center">
          <button
            onClick={() => setCollapsed(c => !c)}
            className="rounded-lg p-1.5 transition-colors outline-none"
            style={{ color: 'rgba(245,246,250,0.40)' }}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.07)'
              e.currentTarget.style.color = '#F5F6FA'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = ''
              e.currentTarget.style.color = 'rgba(245,246,250,0.40)'
            }}
          >
            <CollapseIcon />
          </button>
        </div>

        {/* Bottom: language toggle + user row (hidden when collapsed) */}
        <div
          className="px-3 py-4 space-y-3 overflow-hidden"
          style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}
        >
          {collapsed ? (
            /* Collapsed: logout icon only, centered */
            <div className="flex justify-center">
              <button
                onClick={logout}
                title={t('auth.signOut')}
                className="p-1.5 rounded-md transition-colors outline-none"
                style={{ color: 'rgba(245,246,250,0.40)' }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = '#F5F6FA'
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.07)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = 'rgba(245,246,250,0.40)'
                  e.currentTarget.style.backgroundColor = ''
                }}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                </svg>
              </button>
            </div>
          ) : (
            /* Expanded: language toggle + user row */
            <>
              <div
                className="flex items-center rounded-lg p-0.5"
                style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
              >
                {(['en', 'ar'] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => i18n.changeLanguage(l)}
                    className="flex-1 text-[11px] font-bold py-1.5 rounded-md transition-all outline-none whitespace-nowrap"
                    style={
                      lang === l
                        ? { backgroundColor: '#C9A227', color: '#121A2E' }
                        : { color: 'rgba(245,246,250,0.50)' }
                    }
                  >
                    {t(`language.${l}`)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5 px-1 min-w-0">
                <div
                  className="h-7 w-7 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'rgba(201,162,39,0.15)',
                    border: '1px solid rgba(201,162,39,0.25)',
                  }}
                >
                  <span className="text-[11px] font-bold" style={{ color: '#C9A227' }}>{initial}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-medium truncate leading-tight" style={{ color: '#F5F6FA' }}>
                    {user?.display_name}
                  </p>
                  <p className="text-[11px] truncate leading-tight" style={{ color: 'rgba(245,246,250,0.40)' }}>
                    {user?.email}
                  </p>
                </div>
                <button
                  onClick={logout}
                  title={t('auth.signOut')}
                  className="shrink-0 p-1 rounded-md transition-colors outline-none"
                  style={{ color: 'rgba(245,246,250,0.40)' }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = '#F5F6FA'
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.07)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = 'rgba(245,246,250,0.40)'
                    e.currentTarget.style.backgroundColor = ''
                  }}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                  </svg>
                </button>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* ── Main content with cursor glow ── */}
      {/* FIX 2: glow opacity raised to 0.12, radius 600px, only applied once cursor has moved */}
      <div
        ref={mainRef}
        className="flex-1 flex flex-col min-w-0 overflow-hidden"
        style={{
          background:
            !prefersReduced && glowPos !== null
              ? `radial-gradient(circle 600px at ${glowPos.x}px ${glowPos.y}px, rgba(201,162,39,0.12) 0%, transparent 100%),
                 radial-gradient(circle at top left, rgba(18,26,46,0.05) 0%, transparent 45%),
                 radial-gradient(circle at bottom right, rgba(201,162,39,0.06) 0%, transparent 50%),
                 #F7F8FA`
              : `radial-gradient(circle at top left, rgba(18,26,46,0.05) 0%, transparent 45%),
                 radial-gradient(circle at bottom right, rgba(201,162,39,0.06) 0%, transparent 50%),
                 #F7F8FA`,
        }}
      >
        {children}
      </div>
    </div>
  )
}
