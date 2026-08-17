import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'
import {
  HeartPulse, UserPlus, LogOut, RefreshCw, Search,
  ChevronRight, Phone, MessageSquare, Clock, CheckCircle2,
  AlertCircle, Wifi, WifiOff, Users, User, Package, DollarSign
} from 'lucide-react'

// ── Patient Card ───────────────────────────────────────────────
function PatientCard({ patient, onEnter }) {
  const payBadge = {
    Verified: 'badge-verified',
    Partial: 'badge-partial',
    Pending: 'badge-pending',
  }
  const consultBadge = {
    Upcoming: 'badge-upcoming',
    Completed: 'badge-completed',
    Cancelled: 'badge-cancelled',
  }
  const sourceIcon = patient.patient_source === 'WalkIn' || patient.source === 'WalkIn'
    ? <span className="badge-walkin">Walk-In</span>
    : <span className="badge-digital">Digital</span>

  return (
    <div className="glass-card-hover p-4 animate-fade-in">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm"
          style={{ background: 'linear-gradient(135deg, #007fc0, #00e98a40)' }}>
          {(patient.patient_name || patient.name || '?')[0].toUpperCase()}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-semibold text-white text-sm">{patient.patient_name || patient.name}</span>
            {sourceIcon}
          </div>
          <div className="text-xs text-white/40 mb-2">{patient.patient_phone || patient.phone}</div>
          <div className="flex flex-wrap gap-1.5">
            <span className={payBadge[patient.payment_status] || 'badge-pending'}>
              {patient.payment_status || 'Pending'}
            </span>
            {patient.consult_status && (
              <span className={consultBadge[patient.consult_status] || 'badge-upcoming'}>
                {patient.consult_status}
              </span>
            )}
            {(patient.visit_count > 0) && (
              <span className="badge bg-white/[0.06] text-white/40 border-white/10">
                {patient.visit_count} visit{patient.visit_count !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Action */}
        <button
          id={`enter-consult-${patient.id || patient.patient_id}`}
          onClick={() => onEnter(patient)}
          className="btn-primary text-xs px-3 py-2 shrink-0"
        >
          Enter <ChevronRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}

// ── Walk-In Registration Modal ─────────────────────────────────
function WalkInModal({ onClose, onSave }) {
  const [form, setForm] = useState({ name: '', phone: '', fee_paid: '3000', payment_method: 'Cash', gender: '', age: '', consultation_type: 'Physical' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSave() {
    if (!form.name || !form.phone) { setError('Name and phone are required'); return }
    setLoading(true)
    setError('')
    try {
      await api.post('/api/patients', {
        ...form,
        source: 'WalkIn',
        age: form.age ? Number(form.age) : undefined,
        fee_paid: Number(form.fee_paid),
      })
      onSave()
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-card shadow-glass-lg w-full max-w-md p-6 animate-slide-up">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 rounded-xl bg-accent-purple/15 border border-accent-purple/25">
            <UserPlus className="w-5 h-5 text-accent-purple" />
          </div>
          <div>
            <h3 className="font-bold text-white">Register Walk-In Patient</h3>
            <p className="text-xs text-white/40">Physical clinic visit</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="input-label">Full Name *</label>
              <input className="input-field" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Patient's full name" />
            </div>
            <div className="col-span-2">
              <label className="input-label">Phone Number *</label>
              <input className="input-field" type="tel" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="+234 800 000 0000" />
            </div>
            <div>
              <label className="input-label">Age</label>
              <input className="input-field" type="number" value={form.age} onChange={e=>setForm(f=>({...f,age:e.target.value}))} placeholder="Age" />
            </div>
            <div>
              <label className="input-label">Gender</label>
              <select className="input-field" value={form.gender} onChange={e=>setForm(f=>({...f,gender:e.target.value}))}>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="input-label">Fee Paid (₦)</label>
              <input className="input-field" type="number" value={form.fee_paid} onChange={e=>setForm(f=>({...f,fee_paid:e.target.value}))} />
            </div>
            <div>
              <label className="input-label">Payment Method</label>
              <select className="input-field" value={form.payment_method} onChange={e=>setForm(f=>({...f,payment_method:e.target.value}))}>
                <option value="Cash">Cash</option>
                <option value="POS">POS</option>
                <option value="Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-accent-rose/10 border border-accent-rose/25">
              <AlertCircle className="w-4 h-4 text-accent-rose shrink-0" />
              <span className="text-accent-rose text-xs">{error}</span>
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button id="register-walkin-btn" onClick={handleSave} disabled={loading} className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white transition-all active:scale-95 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 0 20px rgba(168,85,247,0.25)' }}>
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto block" /> : 'Register Patient'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main DoctorDashboard ───────────────────────────────────────
export default function DoctorDashboard() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [patients, setPatients] = useState([])
  const [products, setProducts] = useState([])
  const [todayConsultations, setTodayConsultations] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('waiting')
  const [hideEarnings, setHideEarnings] = useState(true)
  const [earnings, setEarnings] = useState(0)

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const [allRes, todayRes, prodRes, statsRes] = await Promise.all([
        api.get('/api/patients'),
        api.get('/api/consultations/today'),
        api.get('/api/products'),
        api.get('/api/consultations/doctor-stats')
      ])
      setPatients(allRes.data || [])
      setTodayConsultations(todayRes.data || [])
      setProducts(prodRes.data || [])
      setEarnings(statsRes.data?.earnings_today || 0)
    } catch (e) {
      console.error(e)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => { 
    fetchData() 
    const interval = setInterval(() => fetchData(true), 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const filtered = todayConsultations.filter(p => {
    const q = search.toLowerCase()
    return (p.patient_name||'').toLowerCase().includes(q) || (p.patient_phone||'').includes(q)
  })

  const waiting = filtered.filter(p => p.consult_status === 'Upcoming' || !p.consult_status)
  const done = filtered.filter(p => p.consult_status === 'Completed')

  function handleEnter(patient) {
    navigate(`/doctor/patient/${patient.patient_id || patient.id}`)
  }

  // Calculate Financials from all patients
  const totalCharged = patients.reduce((sum, p) => sum + (p.total_treatment_fee || 0), 0)
  const totalPaid = patients.reduce((sum, p) => sum + (p.total_paid || 0), 0)
  const totalOutstanding = patients.reduce((sum, p) => sum + (p.balance_due || 0), 0)

  return (
    <div className="min-h-screen bg-surface-900">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-surface-900/80 backdrop-blur-xl px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="flex items-center gap-2 flex-1">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
              <HeartPulse className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold text-white leading-tight">Waiting Room</div>
              <div className="text-xs text-white/30">{new Date().toLocaleDateString('en-GB', { weekday:'short', day:'2-digit', month:'short' })}</div>
            </div>
          </div>
          <button onClick={fetchData} className="btn-icon"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={logout} className="btn-icon text-accent-rose hover:bg-accent-rose/10"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {/* ── Financial Stats strip ──────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-3">
          <div className="glass-card p-3 text-center border-t-2 border-t-brand-500">
            <div className="text-lg md:text-xl font-bold text-white">₦{totalCharged.toLocaleString()}</div>
            <div className="text-xs text-white/40 mt-0.5">Total Charged</div>
          </div>
          <div className="glass-card p-3 text-center border-t-2 border-t-accent-green">
            <div className="text-lg md:text-xl font-bold text-accent-green">₦{totalPaid.toLocaleString()}</div>
            <div className="text-xs text-white/40 mt-0.5">Total Paid</div>
          </div>
          <div className="glass-card p-3 text-center border-t-2 border-t-accent-rose">
            <div className="text-lg md:text-xl font-bold text-accent-rose">₦{totalOutstanding.toLocaleString()}</div>
            <div className="text-xs text-white/40 mt-0.5">Total Owed</div>
          </div>
        </div>

        {/* ── Tabs ───────────────────────────────────────── */}
        <div className="flex gap-2 border-b border-white/[0.06] pb-0 mb-4 overflow-x-auto hide-scrollbar">
          <button onClick={() => setTab('waiting')} className={`px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors ${tab === 'waiting' ? 'text-brand-400 border-b-2 border-brand-400' : 'text-white/40 hover:text-white/70'}`}>Waiting Room</button>
          <button onClick={() => setTab('all-patients')} className={`px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors ${tab === 'all-patients' ? 'text-brand-400 border-b-2 border-brand-400' : 'text-white/40 hover:text-white/70'}`}>All Patients</button>
          <button onClick={() => setTab('inventory')} className={`px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors ${tab === 'inventory' ? 'text-brand-400 border-b-2 border-brand-400' : 'text-white/40 hover:text-white/70'}`}>Inventory / Stock</button>
        </div>

        {/* ── Search ───────────────────────────────────────── */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            id="search-input"
            className="input-field pl-10"
            placeholder={tab === 'inventory' ? "Search products..." : "Search patients…"}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* ── Patient Lists ─────────────────────────────────── */}
        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="glass-card p-4 animate-pulse">
                <div className="h-4 bg-white/10 rounded w-1/3 mb-2" />
                <div className="h-3 bg-white/[0.06] rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-5 animate-fade-in">
            {tab === 'waiting' && (
              <>
                {waiting.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-brand-400" />
                        <h2 className="text-sm font-bold text-white/70 uppercase tracking-wider">Waiting ({waiting.length})</h2>
                      </div>
                      <span className="text-sm font-semibold text-white/40">{search ? filtered.length : todayConsultations.length} total</span>
                    </div>

                    {/* Daily Earnings Card */}
                    <div className="glass-card p-4 flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent-green/10 flex items-center justify-center">
                          <DollarSign className="w-5 h-5 text-accent-green" />
                        </div>
                        <div>
                          <div className="text-xs text-white/40 font-semibold uppercase tracking-wider mb-0.5">Today's Earnings</div>
                          <div className="text-xl font-bold text-white flex items-center gap-2">
                            {hideEarnings ? '₦***' : `₦${earnings.toLocaleString()}`}
                            <button onClick={() => setHideEarnings(!hideEarnings)} className="text-white/20 hover:text-white/60 p-1">
                              {hideEarnings ? <span className="text-xs font-normal underline">Show</span> : <span className="text-xs font-normal underline">Hide</span>}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {waiting.map(p => <PatientCard key={p.id} patient={p} onEnter={handleEnter} />)}
                    </div>
                  </div>
                )}
    
                {done.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle2 className="w-4 h-4 text-accent-green" />
                      <h2 className="text-sm font-bold text-white/70 uppercase tracking-wider">Seen Today ({done.length})</h2>
                    </div>
                    <div className="space-y-3 opacity-60">
                      {done.map(p => <PatientCard key={p.id} patient={p} onEnter={handleEnter} />)}
                    </div>
                  </div>
                )}
    
                {waiting.length === 0 && done.length === 0 && (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center mx-auto mb-4">
                      <Users className="w-8 h-8 text-white/20" />
                    </div>
                    <p className="text-white/40 font-medium">No patients today</p>
                    <p className="text-white/20 text-sm mt-1">Receptionist will register walk-ins here</p>
                  </div>
                )}
              </>
            )}

            {tab === 'all-patients' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-bold text-white/70 uppercase tracking-wider">All Patients Database</div>
                </div>
                {patients.filter(p => (p.name||'').toLowerCase().includes(search.toLowerCase()) || (p.phone||'').includes(search)).map(p => (
                  <PatientCard key={p.id} patient={p} onEnter={handleEnter} />
                ))}
                {patients.length === 0 && <div className="text-white/40 text-sm text-center py-10">No patients found.</div>}
              </div>
            )}

            {tab === 'inventory' && (
              <div className="glass-card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-white/[0.02]">
                    <tr className="text-left text-white/40 uppercase tracking-wider text-xs border-b border-white/[0.06]">
                      <th className="px-4 py-3 font-semibold">Product</th>
                      <th className="px-4 py-3 font-semibold">Price</th>
                      <th className="px-4 py-3 font-semibold">In Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {products.filter(p => (p.name||'').toLowerCase().includes(search.toLowerCase())).map(p => (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                        <td className="px-4 py-3 text-white/70">₦{p.price?.toLocaleString()}</td>
                        <td className="px-4 py-3 font-bold text-accent-amber">{p.stock_quantity || 0}</td>
                      </tr>
                    ))}
                    {products.length === 0 && <tr><td colSpan={3} className="text-center py-8 text-white/40">No products found.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
