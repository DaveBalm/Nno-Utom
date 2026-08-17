import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Shield, Stethoscope, Eye, EyeOff, AlertCircle, HeartPulse } from 'lucide-react'

const ROLES = [
  {
    id: 'admin',
    label: 'Admin',
    sublabel: 'Command Center',
    icon: Shield,
    color: 'brand',
    gradient: 'from-brand-500/20 to-brand-700/10',
    border: 'border-brand-500/40',
    glow: 'shadow-glow-brand',
  },
  {
    id: 'doctor',
    label: 'Doctor',
    sublabel: 'Clinical Flow',
    icon: Stethoscope,
    color: 'accent-green',
    gradient: 'from-accent-green/20 to-accent-teal/10',
    border: 'border-accent-green/40',
    glow: 'shadow-glow-green',
  },
  {
    id: 'receptionist',
    label: 'Receptionist',
    sublabel: 'Front Desk',
    icon: HeartPulse,
    color: 'accent-purple',
    gradient: 'from-accent-purple/20 to-accent-fuchsia/10',
    border: 'border-accent-purple/40',
    glow: 'shadow-glow-purple',
  },
]

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [role, setRole] = useState('doctor')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const selectedRole = ROLES.find(r => r.id === role)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!username || !password) { setError('Please fill in all fields'); return }
    setLoading(true)
    setError('')
    try {
      const user = await login(username.trim().toLowerCase(), password)
      if (user.role === 'admin') navigate('/admin', { replace: true })
      else if (user.role === 'receptionist') navigate('/receptionist', { replace: true })
      else navigate('/doctor', { replace: true })
    } catch (err) {
      setError(err.message || 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4 relative overflow-hidden">

      {/* ── Animated background orbs ────────────────────────── */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full opacity-20 blur-3xl animate-pulse-slow"
          style={{ background: 'radial-gradient(circle, #007fc0 0%, transparent 70%)' }} />
        <div className="absolute bottom-[-15%] right-[-5%] w-[450px] h-[450px] rounded-full opacity-15 blur-3xl animate-pulse-slow"
          style={{ background: 'radial-gradient(circle, #00e98a 0%, transparent 70%)', animationDelay: '1.5s' }} />
        <div className="absolute top-[40%] right-[20%] w-[300px] h-[300px] rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #a855f7 0%, transparent 70%)' }} />
        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      </div>

      <div className="w-full max-w-md relative z-10 animate-fade-in">

        {/* ── Logo / Header ────────────────────────────────── */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-glow-brand"
            style={{ background: 'linear-gradient(135deg, #007fc0, #00e98a40)' }}>
            <HeartPulse className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-1">
            Dr. David <span className="text-gradient">College</span>
          </h1>
          <p className="text-white/40 text-sm font-medium">Patient Management System</p>
        </div>

        {/* ── Role Selector ────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {ROLES.map((r) => {
            const Icon = r.icon
            const isSelected = role === r.id
            return (
              <button
                key={r.id}
                id={`role-${r.id}`}
                onClick={() => { setRole(r.id); setUsername(r.id); setError('') }}
                className={`
                  glass-card p-4 text-left transition-all duration-300 cursor-pointer border-2
                  ${isSelected
                    ? `bg-gradient-to-br ${r.gradient} ${r.border} ${r.glow}`
                    : 'border-white/[0.06] hover:border-white/20'
                  }
                `}
              >
                <Icon className={`w-5 h-5 mb-2 ${isSelected ? (r.id === 'admin' ? 'text-brand-400' : 'text-accent-green') : 'text-white/40'}`} />
                <div className={`font-bold text-sm ${isSelected ? 'text-white' : 'text-white/60'}`}>{r.label}</div>
                <div className="text-xs text-white/30 mt-0.5 hidden sm:block">{r.sublabel}</div>
              </button>
            )
          })}
        </div>

        {/* ── Login Form ───────────────────────────────────── */}
        <div className="glass-card p-6 shadow-glass-lg">
          <h2 className="text-lg font-semibold text-white mb-5">
            Sign in as <span className={selectedRole?.id === 'admin' ? 'text-brand-400' : 'text-accent-green'}>{selectedRole?.label}</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="input-label">Username</label>
              <input
                id="login-username"
                type="text"
                className="input-field"
                placeholder={role === 'admin' ? 'admin' : 'doctor'}
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
              />
            </div>

            <div>
              <label className="input-label">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  className="input-field pr-12"
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-accent-rose/10 border border-accent-rose/25 animate-fade-in">
                <AlertCircle className="w-4 h-4 text-accent-rose shrink-0" />
                <p className="text-accent-rose text-sm font-medium">{error}</p>
              </div>
            )}

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-sm text-white transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              style={{
                background: role === 'admin'
                  ? 'linear-gradient(135deg, #007fc0, #00a0e3)'
                  : 'linear-gradient(135deg, #00b36b, #00e98a)',
                boxShadow: role === 'admin'
                  ? '0 0 30px rgba(0,160,227,0.3)'
                  : '0 0 30px rgba(0,233,138,0.25)',
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in…
                </span>
              ) : (
                `Enter ${selectedRole?.label} Portal`
              )}
            </button>
          </form>

          <p className="text-center text-white/25 text-xs mt-5">
            🔒 Secure internal access — Dr. David College PMS
          </p>
        </div>

        {/* First-time setup hint */}
        <p className="text-center text-white/20 text-xs mt-4">
          First time? Call <code className="bg-white/10 px-1 rounded">POST /api/auth/setup</code> to initialize users.
        </p>
      </div>
    </div>
  )
}
