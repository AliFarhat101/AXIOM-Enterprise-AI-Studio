import { useState, FormEvent } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../lib/api'
import { useTranslation } from 'react-i18next'
import i18n from '../i18n'

type Mode = 'login' | 'register'

const SPACE_GROTESK: React.CSSProperties = {
  fontFamily: '"Space Grotesk", Inter, system-ui, sans-serif',
}

/** Geometric apex mark — mirrors AppShell */
function AxiomMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      style={{ width: size, height: size, flexShrink: 0 }}
      aria-hidden
    >
      <polygon
        points="10,2 18,17 2,17"
        stroke="#C9A227"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="none"
      />
      <line x1="10" y1="2" x2="10" y2="17" stroke="#C9A227" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const lang = i18n.language as 'en' | 'ar'

  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (mode === 'register') {
        await api.post('/api/auth/register', {
          email,
          password,
          display_name: displayName,
        })
      }
      await login(email, password)
      navigate('/')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const switchMode = () => {
    setMode(m => (m === 'login' ? 'register' : 'login'))
    setError('')
  }

  const inputClass =
    'w-full rounded-lg px-3.5 py-2.5 text-sm outline-none transition-colors'
  const inputStyle: React.CSSProperties = {
    border: '1px solid #E5E7EB',
    color: '#1C2333',
    backgroundColor: '#fff',
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{
        background: 'radial-gradient(ellipse at center, #F7F8FA 25%, #3a4a6b 80%, #121A2E 100%)',
      }}
    >
      {/* ── Card ── */}
      <div
        className="w-full rounded-2xl px-8 py-9"
        style={{
          maxWidth: 420,
          backgroundColor: '#fff',
          border: '1px solid #E5E7EB',
          boxShadow: '0 1px 3px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.04)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8">
          <AxiomMark size={24} />
          <span
            className="font-semibold tracking-[0.08em]"
            style={{ ...SPACE_GROTESK, fontSize: 18, color: '#121A2E' }}
          >
            AXIOM
          </span>
        </div>

        {/* Heading */}
        <div className="mb-7">
          <h1
            className="font-semibold tracking-tight"
            style={{ ...SPACE_GROTESK, fontSize: 22, color: '#1C2333' }}
          >
            {mode === 'login' ? t('auth.signIn') : t('auth.createAccount')}
          </h1>
          <p className="text-sm mt-1.5" style={{ color: '#6B7280' }}>
            {mode === 'login'
              ? 'Welcome back — please enter your details.'
              : 'Get started — create your account below.'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label
                className="block text-sm font-medium mb-1.5"
                style={{ color: '#1C2333' }}
              >
                {t('auth.displayName')}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className={inputClass}
                style={inputStyle}
                onFocus={e => {
                  e.currentTarget.style.border = '1px solid #C9A227'
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,162,39,0.12)'
                }}
                onBlur={e => {
                  e.currentTarget.style.border = '1px solid #E5E7EB'
                  e.currentTarget.style.boxShadow = ''
                }}
              />
            </div>
          )}

          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: '#1C2333' }}
            >
              {t('auth.email')}
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className={inputClass}
              style={inputStyle}
              onFocus={e => {
                e.currentTarget.style.border = '1px solid #C9A227'
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,162,39,0.12)'
              }}
              onBlur={e => {
                e.currentTarget.style.border = '1px solid #E5E7EB'
                e.currentTarget.style.boxShadow = ''
              }}
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: '#1C2333' }}
            >
              {t('auth.password')}
            </label>
            <input
              type="password"
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              className={inputClass}
              style={inputStyle}
              onFocus={e => {
                e.currentTarget.style.border = '1px solid #C9A227'
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,162,39,0.12)'
              }}
              onBlur={e => {
                e.currentTarget.style.border = '1px solid #E5E7EB'
                e.currentTarget.style.boxShadow = ''
              }}
            />
          </div>

          {error && (
            <div
              className="rounded-lg px-4 py-3 text-sm"
              style={{
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
              }}
            >
              {error}
            </div>
          )}

          {/* Primary gold button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg py-2.5 text-sm font-semibold transition-colors mt-1 outline-none disabled:opacity-50"
            style={{ backgroundColor: '#C9A227', color: '#121A2E' }}
            onMouseEnter={e => { if (!submitting) e.currentTarget.style.backgroundColor = '#D4AD3A' }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#C9A227' }}
            onMouseDown={e => { e.currentTarget.style.backgroundColor = '#A8871F' }}
            onMouseUp={e => { e.currentTarget.style.backgroundColor = '#D4AD3A' }}
          >
            {submitting
              ? t('auth.pleaseWait')
              : mode === 'login'
              ? t('auth.signInBtn')
              : t('auth.createAccountBtn')}
          </button>
        </form>

        {/* Switch mode */}
        <p className="mt-6 text-sm text-center" style={{ color: '#6B7280' }}>
          {mode === 'login' ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
          <button
            onClick={switchMode}
            className="font-semibold outline-none transition-colors"
            style={{ color: '#C9A227' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#A8871F' }}
            onMouseLeave={e => { e.currentTarget.style.color = '#C9A227' }}
          >
            {mode === 'login' ? t('auth.signUp') : t('auth.signInLink')}
          </button>
        </p>

        {/* Language toggle */}
        <div className="mt-8 flex justify-center gap-1">
          {(['en', 'ar'] as const).map((l) => (
            <button
              key={l}
              onClick={() => i18n.changeLanguage(l)}
              className="text-xs px-3 py-1 rounded-md transition-colors outline-none"
              style={
                lang === l
                  ? {
                      backgroundColor: '#F7F8FA',
                      color: '#1C2333',
                      fontWeight: 600,
                      border: '1px solid #E5E7EB',
                    }
                  : { color: '#6B7280' }
              }
            >
              {l === 'en' ? 'English' : 'العربية'}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-xs" style={{ color: '#6B7280' }}>
        © {new Date().getFullYear()} Axiom
      </p>
    </div>
  )
}
