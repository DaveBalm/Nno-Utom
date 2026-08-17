import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'
import {
  LayoutDashboard, TrendingUp, Package, Settings, LogOut,
  RefreshCw, DollarSign, Users, Zap, ChevronRight, HeartPulse,
  Truck, PlusCircle, Edit3, ToggleLeft, ToggleRight, Save,
  PhoneCall, MessageSquare, AlertCircle, Check, Stethoscope
} from 'lucide-react'

// ── Sub-components ─────────────────────────────────────────────

function StatCard({ label, value, sub, icon: Icon, color = 'brand', trend }) {
  const colors = {
    brand: 'text-brand-400 bg-brand-500/10',
    green: 'text-accent-green bg-accent-green/10',
    amber: 'text-accent-amber bg-accent-amber/10',
    purple: 'text-accent-purple bg-accent-purple/10',
    rose: 'text-accent-rose bg-accent-rose/10',
  }
  return (
    <div className="glass-card p-5 hover:border-white/15 transition-all duration-300">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-xl ${colors[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend && <span className="text-xs font-medium text-accent-green bg-accent-green/10 px-2 py-0.5 rounded-full">{trend}</span>}
      </div>
      <div className="text-2xl font-bold text-white mb-0.5">{value}</div>
      <div className="text-sm text-white/50 font-medium">{label}</div>
      {sub && <div className="text-xs text-white/30 mt-1">{sub}</div>}
    </div>
  )
}

function RevenueBar({ digital, walkin, total }) {
  const dPct = total > 0 ? ((digital / total) * 100).toFixed(0) : 0
  const wPct = total > 0 ? ((walkin / total) * 100).toFixed(0) : 0
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-xs text-white/40 w-16">Digital</span>
        <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-brand-500 rounded-full transition-all duration-700" style={{ width: `${dPct}%` }} />
        </div>
        <span className="text-xs font-semibold text-brand-400 w-12 text-right">₦{(digital/1000).toFixed(0)}k</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-white/40 w-16">Walk-In</span>
        <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-accent-purple rounded-full transition-all duration-700" style={{ width: `${wPct}%` }} />
        </div>
        <span className="text-xs font-semibold text-accent-purple w-12 text-right">₦{(walkin/1000).toFixed(0)}k</span>
      </div>
    </div>
  )
}

function PaymentFeedItem({ item }) {
  const methodColor = {
    Catalog: 'badge-digital',
    Cash: 'badge-verified',
    POS: 'badge-upcoming',
    Transfer: 'badge-partial',
  }
  return (
    <div className="flex items-center gap-3 py-3 border-b border-white/[0.05] last:border-0">
      <div className="w-8 h-8 rounded-full bg-accent-green/10 flex items-center justify-center shrink-0">
        <DollarSign className="w-4 h-4 text-accent-green" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-white truncate">{item.patient_name}</div>
        <div className="text-xs text-white/40">{new Date(item.created_at).toLocaleDateString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}</div>
      </div>
      <div className="text-right">
        <div className="text-sm font-bold text-accent-green">₦{item.amount_paid?.toLocaleString()}</div>
        <span className={`${methodColor[item.payment_method] || 'badge-pending'} mt-0.5`}>{item.payment_method || 'N/A'}</span>
      </div>
    </div>
  )
}

function ProductRow({ product, onEdit, onToggle }) {
  return (
    <tr className="border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors group">
      <td className="px-4 py-3">
        <div className="font-medium text-white text-sm">{product.name}</div>
        <div className="text-xs text-white/40">{product.description?.slice(0, 50) || '—'}</div>
      </td>
      <td className="px-4 py-3 text-sm font-semibold text-accent-green">₦{product.price?.toLocaleString()}</td>
      <td className="px-4 py-3">
        <span className="badge bg-white/[0.06] text-white/50 border-white/10">{product.category}</span>
      </td>
      <td className="px-4 py-3">
        <button onClick={() => onToggle(product)} className="flex items-center gap-1 text-xs">
          {product.active ? (
            <><ToggleRight className="w-4 h-4 text-accent-green" /><span className="text-accent-green">Active</span></>
          ) : (
            <><ToggleLeft className="w-4 h-4 text-white/30" /><span className="text-white/30">Inactive</span></>
          )}
        </button>
      </td>
      <td className="px-4 py-3">
        <button id={`edit-product-${product.id}`} onClick={() => onEdit(product)} className="btn-icon opacity-0 group-hover:opacity-100 transition-opacity">
          <Edit3 className="w-3.5 h-3.5" />
        </button>
      </td>
    </tr>
  )
}

// ── Main AdminDashboard ────────────────────────────────────────
const TABS = [
  { id: 'overview',  label: 'Overview',  icon: LayoutDashboard },
  { id: 'payments',  label: 'Payments',  icon: DollarSign },
  { id: 'products',  label: 'Products',  icon: Package },
  { id: 'pharmacy',  label: 'Pharmacy',  icon: PlusCircle },
  { id: 'settings',  label: 'Settings',  icon: Settings },
]

export default function AdminDashboard() {
  const { logout } = useAuth()
  const [tab, setTab] = useState('overview')
  const [revenue, setRevenue] = useState(null)
  const [products, setProducts] = useState([])
  const [pharmacyQueue, setPharmacyQueue] = useState([])
  const [settings, setSettings] = useState({})
  const [loading, setLoading] = useState(true)
  const [editProduct, setEditProduct] = useState(null)
  const [showProductModal, setShowProductModal] = useState(false)
  const [productForm, setProductForm] = useState({ name:'', price:'', description:'', category:'Supplement' })
  const [settingsForm, setSettingsForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const [rev, prods, sett, pharm] = await Promise.all([
        api.get('/api/admin/revenue'),
        api.get('/api/products/all'),
        api.get('/api/settings'),
        api.get('/api/pharmacy/queue'),
      ])
      setRevenue(rev.data)
      setProducts(prods.data || [])
      setPharmacyQueue(pharm.data || [])
      const s = sett.data || {}
      setSettings(s)
      setSettingsForm(s)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  async function saveProduct() {
    setSaving(true)
    try {
      if (editProduct) {
        await api.put(`/api/products/${editProduct.id}`, { ...productForm, price: Number(productForm.price) })
        showToast('Product updated')
      } else {
        await api.post('/api/products', { ...productForm, price: Number(productForm.price) })
        showToast('Product added')
      }
      setShowProductModal(false)
      setEditProduct(null)
      setProductForm({ name:'', price:'', description:'', category:'Supplement' })
      fetchAll()
    } catch (e) { showToast(e.message, 'error') } finally { setSaving(false) }
  }

  async function toggleProduct(p) {
    await api.put(`/api/products/${p.id}`, { active: p.active ? 0 : 1 })
    fetchAll()
  }

  async function saveSettings() {
    setSaving(true)
    try {
      await api.put('/api/settings', settingsForm)
      showToast('Settings saved')
      fetchAll()
    } catch (e) { showToast(e.message, 'error') } finally { setSaving(false) }
  }

  if (loading && !revenue) {
    return (
      <div className="min-h-screen bg-surface-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const r = revenue || {}

  return (
    <div className="min-h-screen bg-surface-900 flex">
      {/* ── Sidebar ─────────────────────────────────────── */}
      <aside className="w-60 shrink-0 border-r border-white/[0.06] flex flex-col p-4 gap-1 hidden md:flex">
        <div className="flex items-center gap-2.5 px-3 py-4 mb-4">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
            <HeartPulse className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">Dr. David PMS</div>
            <div className="text-xs text-white/30">Admin Command Center</div>
          </div>
        </div>
        {TABS.map(t => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`nav-item ${tab === t.id ? 'active' : ''}`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          )
        })}
        <div className="mt-auto">
          <button onClick={logout} className="nav-item w-full text-accent-rose hover:bg-accent-rose/10">
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main Content ─────────────────────────────────── */}
      <main className="flex-1 overflow-auto p-6 max-w-6xl">

        {/* ── Toast ────────────────────────────────────── */}
        {toast && (
          <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-glass-lg text-sm font-semibold animate-slide-down
            ${toast.type === 'error' ? 'bg-accent-rose/20 text-accent-rose border border-accent-rose/30' : 'bg-accent-green/20 text-accent-green border border-accent-green/30'}`}>
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            {toast.msg}
          </div>
        )}

        {/* ── Mobile tab bar ──────────────────────────── */}
        <div className="flex md:hidden gap-2 mb-6 overflow-x-auto pb-1">
          {TABS.map(t => {
            const Icon = t.icon
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all
                  ${tab === t.id ? 'bg-brand-500/20 text-brand-300 border border-brand-500/30' : 'bg-white/[0.06] text-white/50 border border-white/10'}`}>
                <Icon className="w-3.5 h-3.5" />{t.label}
              </button>
            )
          })}
          <button onClick={logout} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-accent-rose bg-accent-rose/10 border border-accent-rose/20 ml-auto whitespace-nowrap">
            <LogOut className="w-3.5 h-3.5" />Out
          </button>
        </div>

        {/* ━━━━━━━━━━ OVERVIEW TAB ━━━━━━━━━━ */}
        {tab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white">Command Center</h1>
                <p className="text-white/40 text-sm mt-0.5">Financial overview & operational metrics</p>
              </div>
              <button onClick={fetchAll} className="btn-icon"><RefreshCw className="w-4 h-4" /></button>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Total Collected" value={`₦${((r.totals?.total_collected||0)/1000).toFixed(0)}k`} icon={DollarSign} color="green" />
              <StatCard label="All Consultations" value={r.totals?.all_consultations||0} icon={Users} color="brand" />
              <StatCard label="Your Earnings" value={`₦${((r.totals?.admin_earnings||0)/1000).toFixed(0)}k`} icon={TrendingUp} color="amber" sub="System management fee" />
              <StatCard label="Dr. David's Earnings" value={`₦${((r.totals?.doctor_earnings||0)/1000).toFixed(0)}k`} icon={Stethoscope||HeartPulse} color="purple" sub="Net doctor revenue" />
            </div>

            {/* Revenue split + conversion */}
            <div className="grid lg:grid-cols-3 gap-4">
              <div className="glass-card p-5 lg:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="section-title mb-0">Revenue Split</h3>
                  <div className="text-xs text-white/30">Digital vs Walk-In</div>
                </div>
                <RevenueBar
                  digital={(r.digital?.consultation_revenue||0) + (r.digital?.order_revenue||0)}
                  walkin={(r.walkin?.consultation_revenue||0) + (r.walkin?.order_revenue||0)}
                  total={r.totals?.total_collected||1}
                />
                <div className="grid grid-cols-2 gap-4 mt-5">
                  <div className="p-4 rounded-xl bg-brand-500/10 border border-brand-500/20">
                    <div className="text-xs text-white/40 mb-1">Digital Consultations</div>
                    <div className="text-xl font-bold text-brand-400">{r.digital?.consultations||0}</div>
                    <div className="text-xs text-white/30 mt-1">Admin: ₦{(r.digital?.admin_cut||0).toLocaleString()} | Dr: ₦{(r.digital?.doctor_cut||0).toLocaleString()}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-accent-purple/10 border border-accent-purple/20">
                    <div className="text-xs text-white/40 mb-1">Walk-In Consultations</div>
                    <div className="text-xl font-bold text-accent-purple">{r.walkin?.consultations||0}</div>
                    <div className="text-xs text-white/30 mt-1">Admin: ₦{(r.walkin?.admin_cut||0).toLocaleString()} | Dr: ₦{(r.walkin?.doctor_cut||0).toLocaleString()}</div>
                  </div>
                </div>
              </div>

              <div className="glass-card p-5">
                <h3 className="section-title">Conversion</h3>
                <div className="text-center py-4">
                  <div className="text-5xl font-black text-gradient mb-1">{r.metrics?.conversion_rate||'0%'}</div>
                  <div className="text-xs text-white/40">Paid / Total Patients</div>
                </div>
                <div className="space-y-3 mt-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-white/50">Total Patients</span>
                    <span className="font-bold text-white">{r.metrics?.total_patients||0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/50">Paid</span>
                    <span className="font-bold text-accent-green">{r.metrics?.paid_patients||0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/50">Outstanding</span>
                    <span className="font-bold text-accent-rose">₦{(r.totals?.total_outstanding||0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ━━━━━━━━━━ PAYMENTS TAB ━━━━━━━━━━ */}
        {tab === 'payments' && (
          <div className="space-y-6 animate-fade-in">
            <h1 className="text-2xl font-bold text-white">Payment Feed</h1>
            <div className="glass-card p-1">
              {(r.recent_payments || []).length === 0 ? (
                <div className="text-center py-12 text-white/30">No payments yet</div>
              ) : (
                <div className="p-4">
                  {(r.recent_payments || []).map((p, i) => <PaymentFeedItem key={i} item={p} />)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ━━━━━━━━━━ PRODUCTS TAB ━━━━━━━━━━ */}
        {tab === 'products' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-white">Catalog Products</h1>
              <button id="add-product-btn" onClick={() => { setEditProduct(null); setProductForm({ name:'', price:'', description:'', category:'Supplement' }); setShowProductModal(true) }} className="btn-primary">
                <PlusCircle className="w-4 h-4" /> Add Product
              </button>
            </div>
            <div className="glass-card overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    {['Product', 'Price', 'Category', 'Status', ''].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <ProductRow key={p.id} product={p}
                      onEdit={p => { setEditProduct(p); setProductForm({ name:p.name, price:p.price, description:p.description||'', category:p.category||'Supplement' }); setShowProductModal(true) }}
                      onToggle={toggleProduct}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Product modal */}
            {showProductModal && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && setShowProductModal(false)}>
                <div className="glass-card shadow-glass-lg w-full max-w-md p-6 animate-slide-up">
                  <h3 className="text-lg font-bold text-white mb-5">{editProduct ? 'Edit Product' : 'Add New Product'}</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="input-label">Product Name</label>
                      <input className="input-field" value={productForm.name} onChange={e => setProductForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Prostate TEA" />
                    </div>
                    <div>
                      <label className="input-label">Price (₦)</label>
                      <input className="input-field" type="number" value={productForm.price} onChange={e => setProductForm(f=>({...f,price:e.target.value}))} placeholder="15000" />
                    </div>
                    <div>
                      <label className="input-label">Category</label>
                      <select className="input-field" value={productForm.category} onChange={e => setProductForm(f=>({...f,category:e.target.value}))}>
                        {['Supplement','Topical','Consultation','Bundle'].map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="input-label">Description</label>
                      <textarea className="input-field" rows={2} value={productForm.description} onChange={e => setProductForm(f=>({...f,description:e.target.value}))} placeholder="Short product description" />
                    </div>
                  </div>
                  <div className="flex gap-3 mt-6">
                    <button onClick={() => setShowProductModal(false)} className="btn-secondary flex-1">Cancel</button>
                    <button id="save-product-btn" onClick={saveProduct} disabled={saving} className="btn-primary flex-1">
                      {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Save className="w-4 h-4" />{editProduct?'Update':'Add'}</>}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ━━━━━━━━━━ PHARMACY TAB ━━━━━━━━━━ */}
        {tab === 'pharmacy' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white">Pharmacy Queue</h1>
                <p className="text-white/40 text-sm mt-0.5">Prescriptions awaiting dispensing</p>
              </div>
              <button onClick={fetchAll} className="btn-icon"><RefreshCw className="w-4 h-4" /></button>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2">
              {pharmacyQueue.length === 0 ? (
                <div className="md:col-span-2 text-center py-16 glass-card">
                  <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-accent-green/50" />
                  </div>
                  <p className="text-white/40 font-medium">No pending prescriptions</p>
                  <p className="text-white/20 text-sm mt-1">All caught up!</p>
                </div>
              ) : (
                pharmacyQueue.map(item => {
                  let meds = []
                  try { meds = JSON.parse(item.remedies_given || '[]') } catch {}
                  
                  return (
                    <div key={item.prescription_id} className="glass-card p-5">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-bold text-white">{item.patient_name}</h3>
                          <p className="text-xs text-white/40">{new Date(item.created_at).toLocaleString()}</p>
                        </div>
                        <span className="badge-pending">Pending</span>
                      </div>
                      
                      <div className="space-y-2 mb-6">
                        <div className="text-xs text-white/50 uppercase tracking-wider font-semibold">Prescribed Items:</div>
                        {meds.length > 0 ? (
                          <ul className="list-disc list-inside text-sm text-brand-300">
                            {meds.map((m, i) => <li key={i}>{m}</li>)}
                          </ul>
                        ) : (
                          <p className="text-xs text-white/30 italic">No specific meds listed</p>
                        )}
                      </div>
                      
                      <button 
                        onClick={async () => {
                          try {
                            await api.put(`/api/pharmacy/${item.prescription_id}/dispense`)
                            showToast('Prescription dispensed!')
                            fetchAll()
                          } catch (e) {
                            showToast(e.message, 'error')
                          }
                        }}
                        className="btn-primary w-full justify-center"
                      >
                        <Check className="w-4 h-4" /> Mark as Dispensed
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}

        {/* ━━━━━━━━━━ SETTINGS TAB ━━━━━━━━━━ */}
        {tab === 'settings' && (
          <div className="space-y-6 animate-fade-in max-w-lg">
            <h1 className="text-2xl font-bold text-white">System Settings</h1>
            <div className="glass-card p-6 space-y-4">
              <h3 className="font-bold text-white">WhatsApp Numbers</h3>
              <div>
                <label className="input-label">Dr. David's WhatsApp Number</label>
                <input className="input-field" value={settingsForm.whatsapp_phone||''} onChange={e => setSettingsForm(f=>({...f,whatsapp_phone:e.target.value}))} placeholder="+2348012345678" />
                <p className="text-xs text-white/30 mt-1">Used for one-click patient follow-up links</p>
              </div>
              <div>
                <label className="input-label">Delivery Agent's WhatsApp Number</label>
                <input className="input-field" value={settingsForm.delivery_agent_phone||''} onChange={e => setSettingsForm(f=>({...f,delivery_agent_phone:e.target.value}))} placeholder="+2348087654321" />
                <p className="text-xs text-white/30 mt-1">Used for dispatch notifications</p>
              </div>
              <div>
                <label className="input-label">Clinic Name</label>
                <input className="input-field" value={settingsForm.clinic_name||''} onChange={e => setSettingsForm(f=>({...f,clinic_name:e.target.value}))} placeholder="Dr. David College" />
              </div>
            </div>

            <div className="glass-card p-6 space-y-4">
              <h3 className="font-bold text-white">Consultation Fees & Equity Split</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Digital Fee (₦)</label>
                  <input className="input-field" type="number" value={settingsForm.consultation_fee_digital||5000} onChange={e => setSettingsForm(f=>({...f,consultation_fee_digital:e.target.value}))} />
                </div>
                <div>
                  <label className="input-label">Walk-In Fee (₦)</label>
                  <input className="input-field" type="number" value={settingsForm.consultation_fee_walkin||3000} onChange={e => setSettingsForm(f=>({...f,consultation_fee_walkin:e.target.value}))} />
                </div>
                <div>
                  <label className="input-label">Admin Cut — Digital</label>
                  <input className="input-field" type="number" value={settingsForm.admin_cut_digital||3000} onChange={e => setSettingsForm(f=>({...f,admin_cut_digital:e.target.value}))} />
                </div>
                <div>
                  <label className="input-label">Admin Cut — Walk-In</label>
                  <input className="input-field" type="number" value={settingsForm.admin_cut_walkin||1000} onChange={e => setSettingsForm(f=>({...f,admin_cut_walkin:e.target.value}))} />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-accent-amber/10 border border-accent-amber/20 text-xs text-accent-amber">
                💡 Digital: ₦3,000 Admin + ₦2,000 Doctor &nbsp;|&nbsp; Walk-In: ₦1,000 Admin + ₦2,000 Doctor
              </div>
            </div>

            <button id="save-settings-btn" onClick={saveSettings} disabled={saving} className="btn-primary w-full justify-center py-3">
              {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Save className="w-4 h-4" />Save Settings</>}
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
