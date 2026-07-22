import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'

// Shared hover handlers for stat cards — gold shadow + border lift on hover
function useStatCardHover() {
  return {
    onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => {
      e.currentTarget.style.boxShadow =
        '0 4px 12px rgba(201,162,39,0.15), 0 1px 3px rgba(0,0,0,0.07)'
      e.currentTarget.style.borderColor = 'rgba(201,162,39,0.40)'
    },
    onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => {
      e.currentTarget.style.boxShadow =
        '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)'
      e.currentTarget.style.borderColor = '#E5E7EB'
    },
  }
}

export default function Dashboard() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const [docCount, setDocCount] = useState<number | null>(null)
  const statHover = useStatCardHover()

  useEffect(() => {
    api.get<{ id: number }[]>('/api/documents')
      .then(docs => setDocCount(docs?.length ?? 0))
      .catch(() => setDocCount(0))
  }, [])

  return (
    <div className="flex-1 overflow-y-auto bg-transparent">
      <div className="max-w-2xl mx-auto px-8 py-10 space-y-8">

        {/* Welcome header */}
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#1C2333] tracking-tight">
            {t('dashboard.welcome', { name: user?.display_name })}
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">{t('dashboard.subtitle')}</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-4">
          <div
            className="bg-white rounded-xl border border-[#E5E7EB] px-5 py-4 cursor-default transition-colors"
            style={{
              boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)',
              borderTop: '2px solid rgba(201,162,39,0.45)',
            }}
            {...statHover}
          >
            <p className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider mb-2">
              {t('dashboard.stats.documents')}
            </p>
            <p className="font-display text-2xl font-semibold text-[#1C2333]">
              {docCount === null ? '—' : docCount}
            </p>
            <p className="text-xs text-[#6B7280] mt-1">{t('dashboard.stats.uploaded')}</p>
          </div>

          <div
            className="bg-white rounded-xl border border-[#E5E7EB] px-5 py-4 cursor-default transition-colors"
            style={{
              boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)',
              borderTop: '2px solid rgba(201,162,39,0.45)',
            }}
            {...statHover}
          >
            <p className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider mb-2">
              {t('dashboard.stats.agents')}
            </p>
            <p className="font-display text-2xl font-semibold text-[#1C2333]">4</p>
            <p className="text-xs text-[#6B7280] mt-1">{t('dashboard.stats.available')}</p>
          </div>

          <div
            className="bg-white rounded-xl border border-[#E5E7EB] px-5 py-4 cursor-default transition-colors"
            style={{
              boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)',
              borderTop: '2px solid rgba(201,162,39,0.45)',
            }}
            {...statHover}
          >
            <p className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider mb-2">
              {t('dashboard.stats.lastActive')}
            </p>
            <p className="font-display text-2xl font-semibold text-[#1C2333]">—</p>
            <p className="text-xs text-[#6B7280] mt-1">{t('dashboard.stats.noSessions')}</p>
          </div>
        </div>

        {/* Quick actions */}
        <div>
          <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
            {t('dashboard.quickActions')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">

            {/* Upload a document */}
            <Link
              to="/documents"
              className="flex items-center gap-3 bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 transition-all group flex-1 outline-none"
              style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)' }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(201,162,39,0.50)'
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(201,162,39,0.12), 0 1px 3px rgba(0,0,0,0.06)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = '#E5E7EB'
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)'
              }}
            >
              <div
                className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'rgba(201,162,39,0.10)', border: '1px solid rgba(201,162,39,0.20)' }}
              >
                <svg className="h-4 w-4" style={{ color: '#C9A227' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1C2333]">{t('dashboard.action.uploadDoc')}</p>
                <p className="text-xs text-[#6B7280]">{t('dashboard.action.uploadDocSub')}</p>
              </div>
              <svg
                className="h-4 w-4 ms-auto opacity-0 group-hover:opacity-100 rtl:rotate-180 transition-opacity"
                style={{ color: '#C9A227' }}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>

            {/* Start a conversation */}
            <Link
              to="/agents"
              className="flex items-center gap-3 bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 transition-all group flex-1 outline-none"
              style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)' }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(201,162,39,0.50)'
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(201,162,39,0.12), 0 1px 3px rgba(0,0,0,0.06)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = '#E5E7EB'
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)'
              }}
            >
              <div
                className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'rgba(201,162,39,0.10)', border: '1px solid rgba(201,162,39,0.20)' }}
              >
                <svg className="h-4 w-4" style={{ color: '#C9A227' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1C2333]">{t('dashboard.action.startChat')}</p>
                <p className="text-xs text-[#6B7280]">{t('dashboard.action.startChatSub')}</p>
              </div>
              <svg
                className="h-4 w-4 ms-auto opacity-0 group-hover:opacity-100 rtl:rotate-180 transition-opacity"
                style={{ color: '#C9A227' }}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>

          </div>
        </div>

      </div>
    </div>
  )
}
