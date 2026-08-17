import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import {
  ArrowLeft, Phone, MessageSquare, PlusCircle, Stethoscope,
  Calendar, User, Activity, ChevronDown, ChevronUp, Save,
  X, Tag, FileText, Pill, DollarSign, AlertCircle, Check,
  Clock, Smartphone, Footprints, HeartPulse, Edit2
} from 'lucide-react'

// ── Visit type config ──────────────────────────────────────────
const VISIT_TYPES = [
  { id: 'Physical Visit', label: 'Physical Visit', icon: Footprints, color: 'accent-green', dot: 'bg-accent-green' },
  { id: 'WhatsApp Call',  label: 'WhatsApp Call',  icon: Phone,       color: 'brand-400',   dot: 'bg-brand-400' },
  { id: 'Text Update',   label: 'Text Update',    icon: MessageSquare, color: 'accent-amber', dot: 'bg-accent-amber' },
]

// ── VisitBubble ────────────────────────────────────────────────
function VisitBubble({ visit }) {
  const [expanded, setExpanded] = useState(true)
  const typeConfig = VISIT_TYPES.find(t => t.id === visit.visit_type) || VISIT_TYPES[0]
  const Icon = typeConfig.icon
  const bubbleClass = { 'Physical Visit': 'physical', 'WhatsApp Call': 'call', 'Text Update': 'text' }[visit.visit_type] || 'call'

  let remedies = []
  try { remedies = JSON.parse(visit.remedies_given || '[]') } catch {}

  return (
    <div className={`visit-bubble ${bubbleClass} animate-fade-in`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg bg-${typeConfig.color}/10`}>
            <Icon className={`w-3.5 h-3.5 text-${typeConfig.color}`} />
          </div>
          <span className={`text-xs font-semibold text-${typeConfig.color}`}>{typeConfig.label}</span>
          <span className="text-xs text-white/30">·</span>
          <span className="text-xs text-white/40">
            {new Date(visit.visit_date).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}
          </span>
        </div>
        <button className="text-white/30 hover:text-white/60 transition-colors">
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="space-y-3 animate-fade-in">
          {visit.complaint && (
            <div>
              <div className="text-xs text-white/30 font-semibold uppercase tracking-wider mb-1">Complaint</div>
              <p className="text-sm text-white/80 leading-relaxed">{visit.complaint}</p>
            </div>
          )}
          {visit.feedback && (
            <div>
              <div className="text-xs text-white/30 font-semibold uppercase tracking-wider mb-1">Feedback / Notes</div>
              <p className="text-sm text-white/80 leading-relaxed">{visit.feedback}</p>
            </div>
          )}
          {remedies.length > 0 && (
            <div>
              <div className="text-xs text-white/30 font-semibold uppercase tracking-wider mb-1.5">Prescription</div>
              <div className="flex flex-wrap gap-2">
                {remedies.map((r, i) => (
                  <span key={i} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-green/10 border border-accent-green/20 text-xs text-accent-green font-medium">
                    <Pill className="w-3 h-3" />{typeof r === 'string' ? r : r.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── New Visit Entry Drawer ─────────────────────────────────────
function NewVisitDrawer({ patientId, products, onSave, onClose }) {
  const [form, setForm] = useState({
    visit_type: 'Physical Visit',
    complaint: '',
    feedback: '',
    source: 'WalkIn',
  })
  const [selectedMeds, setSelectedMeds] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function toggleMed(name) {
    setSelectedMeds(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name])
  }

  async function handleSave() {
    if (!form.complaint && !form.feedback && selectedMeds.length === 0) {
      setError('Add a complaint, feedback, or prescription before saving')
      return
    }
    setLoading(true)
    setError('')
    try {
      await api.post(`/api/visits/patient/${patientId}`, {
        visit_type: form.visit_type,
        complaint: form.complaint,
        feedback: form.feedback,
        source: form.source,
        remedies: selectedMeds,
      })
      onSave()
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end justify-center" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-card shadow-glass-lg w-full max-w-2xl rounded-b-none animate-slide-up max-h-[90vh] flex flex-col">
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-brand-400" />
            <h3 className="font-bold text-white">New Visit Entry</h3>
          </div>
          <button onClick={onClose} className="btn-icon p-1.5"><X className="w-4 h-4" /></button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Visit type */}
          <div>
            <label className="input-label">Visit Type</label>
            <div className="flex gap-2">
              {VISIT_TYPES.map(t => {
                const Icon = t.icon
                const selected = form.visit_type === t.id
                return (
                  <button
                    key={t.id}
                    id={`visit-type-${t.id.replace(' ','-').toLowerCase()}`}
                    onClick={() => setForm(f => ({ ...f, visit_type: t.id }))}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold border transition-all duration-200
                      ${selected ? `border-${t.color}/40 bg-${t.color}/10 text-${t.color}` : 'border-white/10 bg-white/[0.04] text-white/40 hover:text-white/70'}`}
                  >
                    <Icon className="w-3.5 h-3.5" />{t.label.split(' ')[0]}<br/><span className="text-[10px] opacity-70">{t.label.split(' ')[1]||''}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Complaint */}
          <div>
            <label className="input-label">Complaint / Chief Complaint</label>
            <textarea
              id="visit-complaint"
              className="input-field"
              rows={3}
              placeholder="e.g. Experiencing frequent urination again, difficulty sleeping…"
              value={form.complaint}
              onChange={e => setForm(f => ({ ...f, complaint: e.target.value }))}
            />
          </div>

          {/* Feedback */}
          <div>
            <label className="input-label">Feedback / Clinical Notes</label>
            <textarea
              id="visit-feedback"
              className="input-field"
              rows={3}
              placeholder="e.g. Prostate TEA improved sleep. Patient reports 70% improvement…"
              value={form.feedback}
              onChange={e => setForm(f => ({ ...f, feedback: e.target.value }))}
            />
          </div>

          {/* Prescription */}
          <div>
            <label className="input-label">Prescription — Select Medications</label>
            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
              {products.map(p => {
                const sel = selectedMeds.includes(p.name)
                return (
                  <div
                    key={p.id}
                    onClick={() => toggleMed(p.name)}
                    className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-all duration-200 flex items-center gap-1.5 text-xs font-semibold
                      ${sel ? 'border-accent-green/40 bg-accent-green/10 text-accent-green' : 'border-white/[0.06] bg-white/[0.03] text-white/70 hover:border-white/20 hover:text-white'}`}
                  >
                    {sel ? <Check className="w-3 h-3" /> : <Pill className="w-3 h-3" />}
                    {p.name}
                  </div>
                )
              })}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-accent-rose/10 border border-accent-rose/25">
              <AlertCircle className="w-4 h-4 text-accent-rose shrink-0" />
              <span className="text-accent-rose text-xs">{error}</span>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-white/[0.06] flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button id="save-visit-btn" onClick={handleSave} disabled={loading} className="btn-primary flex-1 justify-center">
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Save className="w-4 h-4" />Save Entry</>}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Financial Tracker ──────────────────────────────────────────
function FinancialTracker({ patient, onUpdateFee, onLogPayment }) {
  const [editing, setEditing] = useState(false)
  const [fee, setFee] = useState(patient?.total_treatment_fee || 0)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      await onUpdateFee(Number(fee))
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const balance = patient?.balance_due || 0

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-accent-amber" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Treatment Financials</h2>
        </div>
        <button onClick={onLogPayment} className="btn-secondary text-xs py-1.5 px-3 border-accent-green/30 text-accent-green hover:bg-accent-green/10">
          <DollarSign className="w-3 h-3" /> Log Payment
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {/* Total Fee */}
        <div className="p-3 text-center border border-white/[0.06] rounded-xl bg-white/[0.02] relative group">
          <div className="text-xs text-white/40 mb-1">Negotiated Fee</div>
          {editing ? (
            <div className="flex items-center justify-center gap-1">
              <input 
                className="w-20 bg-transparent border-b border-brand-500 text-center text-lg font-bold text-white outline-none" 
                value={fee} onChange={e=>setFee(e.target.value)} autoFocus
              />
              <button onClick={handleSave} disabled={saving} className="text-accent-green hover:bg-accent-green/20 p-1 rounded"><Check className="w-4 h-4" /></button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1 group-hover:cursor-pointer" onClick={() => setEditing(true)}>
              <span className="text-lg font-bold text-white">₦{(patient?.total_treatment_fee||0).toLocaleString()}</span>
              <Edit2 className="w-3 h-3 text-white/20 group-hover:text-white/60" />
            </div>
          )}
        </div>

        {/* Paid */}
        <div className="p-3 text-center border border-white/[0.06] rounded-xl bg-white/[0.02]">
          <div className="text-xs text-white/40 mb-1">Amount Paid</div>
          <div className="text-lg font-bold text-accent-green">₦{(patient?.total_paid||0).toLocaleString()}</div>
        </div>

        {/* Balance */}
        <div className="p-3 text-center border border-white/[0.06] rounded-xl bg-white/[0.02]">
          <div className="text-xs text-white/40 mb-1">Balance Due</div>
          <div className={`text-lg font-bold ${balance > 0 ? 'text-accent-rose' : 'text-accent-green'}`}>
            ₦{balance.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main ConsultationFile ──────────────────────────────────────
export default function ConsultationFile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showDrawer, setShowDrawer] = useState(false)
  const [toast, setToast] = useState(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [payForm, setPayForm] = useState({ amount: '', payment_method: 'Cash', notes: '' })
  const [payAmountStr, setPayAmountStr] = useState('')
  const [paying, setPaying] = useState(false)
  const threadRef = useRef(null)
  const hasMarkedCompleteRef = useRef(false)
  const visitSavedRef = useRef(false)

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000) }

  const fetchPatient = useCallback(async () => {
    setLoading(true)
    try {
      const [pat, prods] = await Promise.all([
        api.get(`/api/patients/${id}`),
        api.get('/api/products'),
      ])

      // Instantly clear patient from the Waiting Room
      const hasUpcoming = pat.data.consultations?.some(c => c.status === 'Upcoming')
      if (hasUpcoming && !hasMarkedCompleteRef.current) {
        hasMarkedCompleteRef.current = true
        api.put(`/api/consultations/patient/${id}/complete-today`).catch(console.error)
      }

      setPatient(pat.data)
      setProducts(prods.data || [])
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }, [id])

  useEffect(() => { fetchPatient() }, [fetchPatient])

  const handleUpdateFee = async (newFee) => {
    await api.put(`/api/patients/${id}/treatment-fee`, { total_treatment_fee: newFee })
    showToast('Treatment fee updated')
    fetchPatient()
  }

  const handleAmountChange = (e) => {
    // Remove all non-digits
    const val = e.target.value.replace(/\D/g, '')
    if (!val) {
      setPayAmountStr('')
      setPayForm({ ...payForm, amount: '' })
      return
    }
    const num = parseInt(val, 10)
    setPayAmountStr(num.toLocaleString())
    setPayForm({ ...payForm, amount: num })
  }

  async function handlePayment() {
    if (!payForm.amount || Number(payForm.amount) <= 0) return alert('Valid amount required')
    setPaying(true)
    try {
      await api.post(`/api/patients/${id}/payments`, { ...payForm, amount: Number(payForm.amount) })
      showToast('Payment logged successfully')
      setShowPaymentModal(false)
      setPayForm({ amount: '', payment_method: 'Cash', notes: '' })
      setPayAmountStr('')
      fetchPatient()
    } catch (e) { alert(e.message) } finally { setPaying(false) }
  }

  function handleBack() {
    if (hasMarkedCompleteRef.current && !visitSavedRef.current) {
      if (!window.confirm("You haven't saved a Visit Entry for this patient yet! Are you sure you want to exit without saving?")) {
        return
      }
    }
    navigate('/doctor')
  }

  function openWhatsApp(type) {
    const phone = patient?.phone?.replace(/\D/g, '') || ''
    if (!phone) return alert('No phone number on file for this patient')
    const greet = encodeURIComponent(`Hello ${patient.name}, this is Dr. David. Following up on your health consultation. `)
    const url = type === 'call'
      ? `https://wa.me/${phone}`
      : `https://wa.me/${phone}?text=${greet}`
    window.open(url, '_blank')
  }

  if (loading) return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!patient) return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center">
      <div className="text-center"><p className="text-white/40">Patient not found</p></div>
    </div>
  )

  const visits = patient.visits || []

  return (
    <div className="min-h-screen bg-surface-900">

      {/* ── Toast ─────────────────────────────────────────── */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-glass-lg text-sm font-semibold animate-slide-down bg-accent-green/20 text-accent-green border border-accent-green/30">
          <Check className="w-4 h-4" />{toast}
        </div>
      )}

      {/* ── Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-surface-900/80 backdrop-blur-xl px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <button id="back-to-waiting" onClick={handleBack} className="btn-icon">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1">
            <div className="text-sm font-bold text-white">{patient.name}</div>
            <div className="text-xs text-white/30">{patient.phone}</div>
          </div>
          {/* WhatsApp actions */}
          <button id="whatsapp-call-btn" onClick={() => openWhatsApp('call')} className="btn-whatsapp text-xs px-3 py-2">
            <Phone className="w-3.5 h-3.5" />Call
          </button>
          <button id="whatsapp-chat-btn" onClick={() => openWhatsApp('chat')} className="btn-whatsapp text-xs px-3 py-2">
            <MessageSquare className="w-3.5 h-3.5" />Chat
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">

        {/* ── Patient Identity Card ─────────────────────────── */}
        <div className="glass-card p-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-black shrink-0"
              style={{ background: 'linear-gradient(135deg, #007fc0, #00e98a40)' }}>
              {patient.name[0].toUpperCase()}
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-white mb-1">{patient.name}</h1>
              <div className="flex flex-wrap gap-2 mb-3">
                {patient.age && <span className="badge badge-pending"><User className="w-3 h-3" />{patient.age} yrs</span>}
                {patient.gender && <span className="badge badge-pending">{patient.gender}</span>}
                <span className={`badge ${patient.payment_status === 'Verified' ? 'badge-verified' : patient.payment_status === 'Partial' ? 'badge-partial' : 'badge-pending'}`}>
                  {patient.payment_status}
                </span>
                <span className={patient.source === 'WalkIn' ? 'badge-walkin' : 'badge-digital'}>
                  {patient.source === 'WalkIn' ? 'Walk-In' : 'Digital'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-500/10 border border-brand-500/20">
                  <Activity className="w-3.5 h-3.5 text-brand-400" />
                  <span className="text-xs font-bold text-brand-400">{patient.visit_count}</span>
                  <span className="text-xs text-white/40">visit{patient.visit_count !== 1 ? 's' : ''}</span>
                </div>
                {patient.consultation_date && (
                  <div className="flex items-center gap-1.5 text-xs text-white/30">
                    <Calendar className="w-3 h-3" />
                    Since {new Date(patient.consultation_date).toLocaleDateString('en-GB', { month:'short', year:'numeric' })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Financial Tracker ────────────────────────────── */}
        <FinancialTracker patient={patient} onUpdateFee={handleUpdateFee} onLogPayment={() => setShowPaymentModal(true)} />

        {/* ── Visit Thread ─────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-brand-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Visit Thread</h2>
              <span className="text-xs text-white/30">{visits.length} entr{visits.length !== 1 ? 'ies' : 'y'}</span>
            </div>
            <button
              id="new-visit-entry-btn"
              onClick={() => setShowDrawer(true)}
              className="btn-primary text-xs px-3 py-2"
            >
              <PlusCircle className="w-3.5 h-3.5" />New Entry
            </button>
          </div>

          {/* Thread vertical line */}
          <div ref={threadRef} className="relative space-y-3">
            {visits.length === 0 ? (
              <div className="text-center py-10 glass-card">
                <Stethoscope className="w-8 h-8 text-white/20 mx-auto mb-3" />
                <p className="text-white/40 text-sm font-medium">No visits recorded yet</p>
                <p className="text-white/20 text-xs mt-1">Tap "New Entry" to start the clinical timeline</p>
              </div>
            ) : (
              visits.map((v, i) => <VisitBubble key={v.id || i} visit={v} />)
            )}
          </div>
        </div>
      </div>

      {/* ── New Visit Drawer ───────────────────────────────── */}
      {showDrawer && (
        <NewVisitDrawer
          patientId={id}
          products={products}
          onClose={() => setShowDrawer(false)}
          onSave={() => {
            setShowDrawer(false)
            showToast('Visit entry saved ✓')
            visitSavedRef.current = true
            fetchPatient()
          }}
        />
      )}

      {/* ── Payment Modal ────────────────────────────────────── */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 animate-slide-up">
            <h3 className="text-lg font-bold text-white mb-2">Log Installment Payment</h3>
            <p className="text-xs text-white/50 mb-5">Balance Due: ₦{patient?.balance_due?.toLocaleString()}</p>
            <div className="space-y-4">
              <div>
                <label className="input-label">Amount Paying (₦)</label>
                <input 
                  type="text" 
                  inputMode="numeric"
                  className="input-field text-xl font-bold font-mono tracking-wider" 
                  value={payAmountStr} 
                  onChange={handleAmountChange} 
                  placeholder="0"
                />
              </div>

              <div>
                <label className="input-label">Quick Notes (Installment)</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map(num => (
                    <button 
                      key={num}
                      onClick={() => setPayForm({...payForm, notes: `${num}${num===1?'st':num===2?'nd':num===3?'rd':'th'} Installment`})}
                      className="flex-1 py-2 text-xs font-bold rounded-lg border border-white/10 bg-white/[0.04] text-white/60 hover:text-white hover:bg-white/[0.08]"
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="input-label">Payment Method</label>
                <div className="flex gap-2">
                  {['Cash', 'POS', 'Transfer'].map(method => (
                    <button
                      key={method}
                      onClick={() => setPayForm({...payForm, payment_method: method})}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-colors ${payForm.payment_method === method ? 'border-brand-400/50 bg-brand-400/20 text-brand-400' : 'border-white/10 bg-white/[0.04] text-white/40'}`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="input-label">Notes</label>
                <input className="input-field" value={payForm.notes} onChange={e=>setPayForm({...payForm, notes:e.target.value})} placeholder="e.g. 2nd Installment" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowPaymentModal(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handlePayment} disabled={paying} className="btn-primary flex-1 justify-center">{paying ? 'Logging...' : 'Log Payment'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
