import { useState } from 'react'
import { parsePdf } from '../api'

export default function SessionProfileDrawer({
  open,
  form,
  setForm,
  onClose,
}) {
  const [pdfStatus, setPdfStatus] = useState('')

  if (!open) return null

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPdfStatus('Reading PDF...')
    try {
      const res = await parsePdf(file)
      setForm((p) => ({ ...p, resume_text: res.text }))
      setPdfStatus(`Loaded "${file.name}" — saved for this browser session.`)
    } catch (err) {
      setPdfStatus(`Error: ${err.message}`)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0B1B24]/30 backdrop-blur-[2px] no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Session Resume & GitHub Setup"
        className="h-full w-full max-w-lg overflow-y-auto bg-white border-l border-[rgba(11,27,36,0.08)] p-6 shadow-2xl space-y-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(11,27,36,0.08)]">
          <div>
            <h2 className="text-lg font-semibold text-[#0B1B24]">Session Resume &amp; GitHub</h2>
            <p className="text-xs text-[#7D93A5]">
              Optional. Upload once—kept in this tab&apos;s session only (never saved to a server).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary !py-1.5 !px-3 !text-xs"
          >
            Done ✕
          </button>
        </div>

        {/* GitHub Username */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-[#0B1B24]">
            Public GitHub Username <span className="text-xs font-normal text-[#7D93A5]">(optional)</span>
          </label>
          <input
            type="text"
            value={form.github_username}
            onChange={(e) => setForm((p) => ({ ...p, github_username: e.target.value }))}
            placeholder="e.g. your-github-handle"
            className="scout-input"
          />
          <p className="text-xs text-[#7D93A5]">
            Used by the Skill-Gap Analyzer to inspect your public repositories and suggest improvements.
          </p>
        </div>

        {/* PDF Upload */}
        <div className="scout-panel p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-[#0B1B24]">Upload Resume or LinkedIn PDF</div>
              <p className="text-xs text-[#7D93A5]">
                On LinkedIn: click <em>More → Save to PDF</em> and upload here.
              </p>
            </div>
            <label className="btn-primary !py-2 !px-4 !text-xs cursor-pointer">
              Choose .pdf
              <input type="file" accept=".pdf" onChange={handlePdfUpload} className="hidden" />
            </label>
          </div>
          {pdfStatus && (
            <p className="text-xs font-medium text-[#2F7FB5]">{pdfStatus}</p>
          )}
        </div>

        {/* Plain Text Resume */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-semibold text-[#0B1B24]">
              Resume / Profile Text
            </label>
            {form.resume_text && (
              <button
                type="button"
                onClick={() => {
                  setForm((p) => ({ ...p, resume_text: '' }))
                  setPdfStatus('')
                }}
                className="text-xs font-medium text-[#C9453F] hover:underline cursor-pointer"
              >
                Clear resume
              </button>
            )}
          </div>
          <textarea
            rows={8}
            value={form.resume_text}
            onChange={(e) => setForm((p) => ({ ...p, resume_text: e.target.value }))}
            placeholder="Or paste your resume bullets, projects, and qualifications here..."
            className="scout-input text-xs leading-relaxed"
          />
        </div>

        <div className="flex justify-end pt-2 border-t border-[rgba(11,27,36,0.08)]">
          <button type="button" onClick={onClose} className="btn-primary !py-2.5 !px-6 !text-sm">
            Save for Session
          </button>
        </div>
      </div>
    </div>
  )
}
