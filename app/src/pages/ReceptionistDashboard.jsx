import React, { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'
import {
  Users, PlusCircle, LogOut, Package, RefreshCw, DollarSign, Edit3, Save, Check, AlertCircle, ShoppingCart
} from 'lucide-react'

function Toast({ toast }) {
  if (!toast) return null
  return (
    <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-glass-lg text-sm font-semibold animate-slide-down
      ${toast.type === 'error' ? 'bg-accent-rose/20 text-accent-rose border border-accent-rose/30' : 'bg-accent-green/20 text-accent-green border border-accent-green/30'}`}>
      {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <Check className="w-4 h-4" />}
      {toast.msg}
    </div>
  )
}

export default function ReceptionistDashboard() {
  const { user, logout } = useAuth()
  const [tab, setTab] = useState('patients')
  const [patients, setPatients] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  // Registration Form
  const [showRegModal, setShowRegModal] = useState(false)
  const [regForm, setRegForm] = useState({ name: '', phone: '', address: '', source: 'WalkIn', fee_paid: 3000, payment_method: 'Cash' })
  const [registering, setRegistering] = useState(false)
  const [sendingId, setSendingId] = useState(null)


  // Stock Form
  const [showStockModal, setShowStockModal] = useState(false)
  const [stockProduct, setStockProduct] = useState(null)
  const [stockAmount, setStockAmount] = useState('')

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const [pRes, prRes] = await Promise.all([
        api.get('/api/patients'),
        api.get('/api/products/all')
      ])
      setPatients(pRes.data || [])
      setProducts(prRes.data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  async function handleRegister() {
    if (!regForm.name || !regForm.phone) return showToast('Name and phone required', 'error')
    setRegistering(true)
    try {
      await api.post('/api/patients', { ...regForm, fee_paid: Number(regForm.fee_paid) })
      showToast('Patient registered successfully')
      setShowRegModal(false)
      setRegForm({ name: '', phone: '', address: '', source: 'WalkIn', fee_paid: 3000, payment_method: 'Cash' })
      fetchAll()
    } catch (e) { showToast(e.message, 'error') } finally { setRegistering(false) }
  }

  async function handleSendToWaitRoom(patient) {
    setSendingId(patient.id)
    try {
      await api.post('/api/consultations', { patient_id: patient.id, source: 'WalkIn' })
      showToast(`${patient.name} sent to waiting room!`)
      fetchAll()
    } catch (e) {
      showToast(e.message, 'error')
    } finally {
      setSendingId(null)
    }
  }


  async function handleStockUpdate() {
    if (!stockAmount || Number(stockAmount) < 0) return showToast('Valid quantity required', 'error')
    try {
      await api.put(`/api/products/${stockProduct.id}`, { stock_quantity: Number(stockAmount) })
      showToast('Stock updated')
      setShowStockModal(false)
      fetchAll()
    } catch (e) { showToast(e.message, 'error') }
  }

  return (
    <div className="min-h-screen bg-surface-900 flex">
      <Toast toast={toast} />

      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-white/[0.06] flex flex-col p-4 gap-1 hidden md:flex">
        <div className="flex items-center gap-3 px-3 py-4 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center font-bold text-white shadow-glass-brand">
            R
          </div>
          <div>
            <div className="text-sm font-bold text-white">Receptionist</div>
            <div className="text-xs text-white/40">{user?.branch} Branch</div>
          </div>
        </div>
        <button onClick={() => setTab('patients')} className={`nav-item ${tab === 'patients' ? 'active' : ''}`}>
          <Users className="w-4 h-4" /> Patients & Billing
        </button>
        <button onClick={() => setTab('inventory')} className={`nav-item ${tab === 'inventory' ? 'active' : ''}`}>
          <Package className="w-4 h-4" /> Inventory
        </button>
        <div className="mt-auto">
          <button onClick={logout} className="nav-item w-full text-accent-rose hover:bg-accent-rose/10">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white capitalize">{tab} Management</h1>
            <p className="text-white/40 text-sm mt-0.5">{user?.branch} Branch View</p>
          </div>
          <div className="flex gap-2">
            <button onClick={fetchAll} className="btn-icon"><RefreshCw className="w-4 h-4" /></button>
            {tab === 'patients' && (
              <button onClick={() => setShowRegModal(true)} className="btn-primary">
                <PlusCircle className="w-4 h-4" /> Register Patient
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-12"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <>
            {tab === 'patients' && (
              <div className="glass-card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-white/[0.02]">
                    <tr className="text-left text-white/40 uppercase tracking-wider text-xs border-b border-white/[0.06]">
                      <th className="px-4 py-3 font-semibold">Patient</th>
                      <th className="px-4 py-3 font-semibold">Contact</th>
                      <th className="px-4 py-3 font-semibold">Finances</th>
                      <th className="px-4 py-3 font-semibold text-right">Action</th>

                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {patients.map(p => (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{p.name}</div>
                          <div className="text-xs text-white/40">Branch: {p.branch}</div>
                        </td>
                        <td className="px-4 py-3 text-white/70">{p.phone}</td>
                        <td className="px-4 py-3">
                          <div className="text-xs space-y-0.5">
                            <div className="flex justify-between w-32"><span className="text-white/40">Fee:</span> <span className="text-white">₦{p.total_treatment_fee?.toLocaleString()}</span></div>
                            <div className="flex justify-between w-32"><span className="text-white/40">Paid:</span> <span className="text-accent-green">₦{p.total_paid?.toLocaleString()}</span></div>
                            <div className="flex justify-between w-32 font-bold"><span className="text-white/40">Due:</span> <span className={p.balance_due > 0 ? 'text-accent-rose' : 'text-white'}>₦{p.balance_due?.toLocaleString()}</span></div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => handleSendToWaitRoom(p)} disabled={sendingId === p.id} className="btn-secondary text-xs px-3 py-1.5 whitespace-nowrap border border-white/10 hover:border-brand-500/50 hover:bg-brand-500/10">
                            {sendingId === p.id ? 'Sending...' : 'Send to Wait Room'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {patients.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-white/30">No patients found</td></tr>}
                  </tbody>
                </table>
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
                      <th className="px-4 py-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {products.map(p => (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                        <td className="px-4 py-3 text-white/70">₦{p.price?.toLocaleString()}</td>
                        <td className="px-4 py-3 font-bold text-accent-amber">{p.stock_quantity || 0}</td>
                        <td className="px-4 py-3">
                          <button onClick={() => { setStockProduct(p); setStockAmount(p.stock_quantity||0); setShowStockModal(true); }} className="btn-icon">
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      {showRegModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-white mb-5">Register Walk-In Patient</h3>
            <div className="space-y-4">
              <div><label className="input-label">Name</label><input className="input-field" value={regForm.name} onChange={e=>setRegForm({...regForm, name:e.target.value})} placeholder="Patient Full Name" /></div>
              <div><label className="input-label">Phone</label><input className="input-field" value={regForm.phone} onChange={e=>setRegForm({...regForm, phone:e.target.value})} placeholder="+234..." /></div>
              <div><label className="input-label">Address / Location</label><input className="input-field" value={regForm.address} onChange={e=>setRegForm({...regForm, address:e.target.value})} placeholder="Patient Address" /></div>
              <div><label className="input-label">Consultation Fee Paid (₦)</label><input type="number" className="input-field" value={regForm.fee_paid} onChange={e=>setRegForm({...regForm, fee_paid:e.target.value})} /></div>
              <div><label className="input-label">Payment Method</label><select className="input-field" value={regForm.payment_method} onChange={e=>setRegForm({...regForm, payment_method:e.target.value})}><option>Cash</option><option>POS</option><option>Transfer</option></select></div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowRegModal(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleRegister} disabled={registering} className="btn-primary flex-1">{registering ? 'Saving...' : 'Register'}</button>
            </div>
          </div>
        </div>
      )}


      {showStockModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-white mb-5">Update Stock: {stockProduct?.name}</h3>
            <div><label className="input-label">Quantity in Stock</label><input type="number" className="input-field" value={stockAmount} onChange={e=>setStockAmount(e.target.value)} /></div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowStockModal(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleStockUpdate} className="btn-primary flex-1">Save Stock</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
