import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { useTranslation } from 'react-i18next'

interface Document {
  id: number
  filename: string
  uploaded_at: string
}

const ACCEPTED = '.pdf,.docx,.xlsx,.txt'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const EXT_STYLE: Record<string, string> = {
  pdf:  'bg-red-50 text-red-600 border-red-100',
  docx: 'bg-blue-50 text-blue-600 border-blue-100',
  xlsx: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  txt:  'bg-gray-100 text-[#6B7280] border-[#E5E7EB]',
}
const EXT_LABEL: Record<string, string> = {
  pdf: 'PDF', docx: 'DOC', xlsx: 'XLS', txt: 'TXT',
}

function FileIcon({ filename }: { filename: string }) {
  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  return (
    <span className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border text-[11px] font-bold shrink-0 ${EXT_STYLE[ext] ?? 'bg-gray-100 text-[#6B7280] border-[#E5E7EB]'}`}>
      {EXT_LABEL[ext] ?? (ext.toUpperCase() || 'FILE')}
    </span>
  )
}

export default function Documents() {
  const { t } = useTranslation()
  const [documents, setDocuments] = useState<Document[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const loadDocuments = useCallback(async () => {
    try {
      const docs = await api.get<Document[]>('/api/documents')
      setDocuments(docs ?? [])
    } catch { /* silently fail on list */ }
  }, [])

  useEffect(() => { loadDocuments() }, [loadDocuments])

  // ── Client-side guardrails (mirrors backend rules) ──────────────────────
  const MAX_FILE_BYTES = 10 * 1024 * 1024   // 10 MB
  const MAX_DOCS = 20
  const ALLOWED_EXTS = ['pdf', 'docx', 'xlsx', 'txt']

  async function uploadFile(file: File) {
    setUploadError(null)

    // Validate file extension before sending
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!ALLOWED_EXTS.includes(ext)) {
      setUploadError(`Unsupported file type ".${ext}". Allowed: PDF, DOCX, XLSX, TXT.`)
      return
    }

    // Validate file size before sending
    if (file.size > MAX_FILE_BYTES) {
      setUploadError(`File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum size is 10 MB.`)
      return
    }

    // Validate document count before sending
    if (documents.length >= MAX_DOCS) {
      setUploadError(`Document limit reached (${MAX_DOCS} max). Delete an existing document to upload a new one.`)
      return
    }

    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      await api.postForm<Document>('/api/documents', form)
      await loadDocuments()
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) uploadFile(file)
    e.target.value = ''
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) uploadFile(file)
  }

  async function handleDelete(id: number) {
    setDeletingId(id)
    try {
      await api.delete(`/api/documents/${id}`)
      setDocuments(prev => prev.filter(d => d.id !== id))
    } catch { /* ignore */ }
    finally { setDeletingId(null) }
  }

  return (
    <div className="flex-1 overflow-y-auto bg-transparent">
      <div className="max-w-3xl mx-auto px-8 py-8 space-y-6">

        {/* Page header — title only */}
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#1C2333] tracking-tight">
            {t('documents.title')}
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">{t('documents.subtitle')}</p>
        </div>
        <input ref={inputRef} type="file" accept={ACCEPTED} className="hidden" onChange={handleFileInput} />

        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && inputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-xl px-6 py-14 cursor-pointer transition-all
            ${dragging
              ? 'border-[#C9A227] bg-gold-50/60'
              : 'border-[#E5E7EB] bg-white hover:border-[#C9A227]/40 hover:bg-gold-50/30'}
            ${uploading ? 'pointer-events-none opacity-60' : ''}`}
        >
          {uploading ? (
            <>
              <svg className="animate-spin h-7 w-7 text-[#C9A227]" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <p className="text-sm font-medium text-[#1C2333]">{t('documents.uploading')}</p>
              <p className="text-xs text-[#6B7280]">{t('documents.uploadingNote')}</p>
            </>
          ) : (
            <>
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center transition-colors ${dragging ? 'bg-gold-100' : 'bg-[#F7F8FA]'}`}>
                <svg className={`h-5 w-5 transition-colors ${dragging ? 'text-[#C9A227]' : 'text-[#6B7280]'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-[#1C2333]">
                  {dragging ? t('documents.dropZoneDragging') : t('documents.dropZoneIdle')}
                </p>
                <p className="text-xs text-[#6B7280] mt-1">{t('documents.fileTypes')}</p>
              </div>
            </>
          )}
        </div>

        {uploadError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {uploadError}
          </div>
        )}

        {/* Document list */}
        {documents.length > 0 ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            {documents.map((doc, i) => (
              <div
                key={doc.id}
                className={`flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[#F7F8FA] ${i > 0 ? 'border-t border-[#E5E7EB]' : ''}`}
              >
                <FileIcon filename={doc.filename} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1C2333] truncate">{doc.filename}</p>
                  <p className="text-xs text-[#6B7280] mt-0.5">{formatDate(doc.uploaded_at)}</p>
                </div>
                <button
                  onClick={() => handleDelete(doc.id)}
                  disabled={deletingId === doc.id}
                  className="p-2 rounded-lg text-[#6B7280] hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40 shrink-0"
                  title={t('documents.delete')}
                >
                  {deletingId === doc.id ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                    </svg>
                  )}
                </button>
              </div>
            ))}
          </div>
        ) : (
          !uploading && (
            <div className="text-center py-14">
              <div className="h-12 w-12 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center mx-auto mb-3">
                <svg className="h-5 w-5 text-[#6B7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
              </div>
              <p className="text-sm text-[#6B7280]">{t('documents.noDocuments')}</p>
            </div>
          )
        )}
      </div>
    </div>
  )
}
