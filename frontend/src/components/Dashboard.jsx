import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import axios from 'axios'
import {
  Activity, Heart, Wind, Cpu, Users, LogOut,
  RefreshCw, Plug, PlugZap, AlertTriangle, CheckCircle,
  TrendingUp, Save, Menu, X, BarChart2, Brain
} from 'lucide-react'
import { HRChart, PulseRawChart, MicChart } from './Charts'
import History from './History'
import Patients from './Patients'
import GraphsPage from './GraphsPage'
import AIAnalysisPage from './AIAnalysisPage'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(c => {
  c.headers.Authorization = `Bearer ${localStorage.getItem('token')}`
  return c
})

function statusColor(status) {
  if (status === 'Critical')  return { bg: 'bg-red-50',    border: 'border-red-400',    text: 'text-red-600',    dot: 'bg-red-500' }
  if (status === 'Warning')   return { bg: 'bg-yellow-50', border: 'border-yellow-400', text: 'text-yellow-600', dot: 'bg-yellow-500' }
  if (status === 'No Finger') return { bg: 'bg-slate-50',  border: 'border-slate-300',  text: 'text-slate-500',  dot: 'bg-slate-400' }
  return { bg: 'bg-green-50', border: 'border-green-400', text: 'text-green-600', dot: 'bg-green-500' }
}

function hrColor(v) {
  if (!v) return 'text-slate-300'
  if (v > 120 || v < 50) return 'text-red-600'
  if (v > 100 || v < 60) return 'text-yellow-500'
  return 'text-green-600'
}

// ── Metric Card ───────────────────────────────────────────────────────────────
function MetricCard({ icon: Icon, label, value, unit, colorClass, sub }) {
  return (
    <div className="card flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
          <Icon size={18} className="text-blue-600" />
        </div>
      </div>
      <div className={`text-4xl font-bold tracking-tight ${colorClass}`}>
        {value ?? <span className="text-slate-300 text-2xl">--</span>}
        {value != null && <span className="text-lg font-normal text-slate-400 ml-1">{unit}</span>}
      </div>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  )
}

// ── Patient Panel (inline on dashboard) ──────────────────────────────────────
function PatientPanel() {
  const empty = { patient_id: '', name: '', age: '', gender: 'Male' }
  const [form, setForm] = useState(empty)
  const [patients, setPatients] = useState([])
  const [saved, setSaved] = useState(false)

  const load = useCallback(() => api.get('/patients').then(r => setPatients(r.data)), [])
  useEffect(() => { load() }, [load])

  const save = async (e) => {
    e.preventDefault()
    await api.post('/patients', form)
    setSaved(true)
    setForm(empty)
    load()
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="card">
      <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
        <Users size={16} className="text-blue-600" /> Patient Information
      </h3>
      <form onSubmit={save} className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="label">Patient ID</label>
          <input className="input" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} required placeholder="PT-001" />
        </div>
        <div>
          <label className="label">Full Name</label>
          <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="Patient Name" />
        </div>
        <div>
          <label className="label">Age</label>
          <input className="input" type="number" min="1" max="120" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} required placeholder="35" />
        </div>
        <div>
          <label className="label">Gender</label>
          <select className="input" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
            <option>Male</option><option>Female</option><option>Other</option>
          </select>
        </div>
        <div className="col-span-2">
          <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2">
            <Save size={15} /> {saved ? '✓ Saved!' : 'Save Patient'}
          </button>
        </div>
      </form>
      {patients.length > 0 && (
        <div className="border-t pt-3">
          <p className="text-xs font-semibold text-slate-400 uppercase mb-2">Recent Patients</p>
          <div className="space-y-1 max-h-36 overflow-y-auto">
            {patients.slice(0, 5).map(p => (
              <div key={p.id} className="flex items-center justify-between text-sm bg-slate-50 rounded-lg px-3 py-2">
                <span className="font-medium text-slate-700">{p.name}</span>
                <span className="text-slate-400 text-xs">{p.patient_id} · {p.age}y · {p.gender}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Device Panel ──────────────────────────────────────────────────────────────
function DevicePanel({ onConnected, onDisconnected }) {
  const [ports, setPorts] = useState([])
  const [selected, setSelected] = useState('')
  const [connected, setConnected] = useState(false)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)

  const refreshPorts = async () => {
    const { data } = await api.get('/ports')
    setPorts(data)
    if (data.length > 0 && !selected) setSelected(data[0].path)
  }

  useEffect(() => { refreshPorts() }, [])

  const connect = async () => {
    setLoading(true)
    try {
      await api.post('/connect', { port: selected })
      setConnected(true)
      setStatus(`Connected to ${selected}`)
      onConnected?.()
    } catch (e) {
      setStatus(e.response?.data?.error || 'Connection failed')
    } finally { setLoading(false) }
  }

  const disconnect = async () => {
    await api.post('/disconnect')
    setConnected(false)
    setStatus('Disconnected')
    onDisconnected?.()
  }

  const startDemo = async () => {
    await api.post('/demo')
    setConnected(true)
    setStatus('Demo mode active (300s)')
    onConnected?.()
  }

  return (
    <div className="card">
      <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
        <Cpu size={16} className="text-blue-600" /> ESP32 Device
      </h3>
      <div className="flex items-center gap-2 mb-4">
        <div className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-green-500 live-dot' : 'bg-slate-300'}`} />
        <span className={`text-sm font-medium ${connected ? 'text-green-600' : 'text-slate-400'}`}>
          {connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
      <div className="space-y-3">
        <div>
          <label className="label">COM Port</label>
          <div className="flex gap-2">
            <select className="input flex-1" value={selected} onChange={e => setSelected(e.target.value)}>
              {ports.length === 0
                ? <option value="">No ports found</option>
                : ports.map(p => <option key={p.path} value={p.path}>{p.path} – {p.manufacturer}</option>)
              }
            </select>
            <button onClick={refreshPorts} className="btn-secondary px-3" title="Refresh ports">
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
        <div className="flex gap-2">
          {!connected ? (
            <>
              <button onClick={connect} disabled={!selected || loading}
                className="btn-primary flex-1 flex items-center justify-center gap-1 text-sm">
                <Plug size={14} /> {loading ? 'Connecting…' : 'Connect'}
              </button>
              <button onClick={startDemo}
                className="btn-secondary flex-1 flex items-center justify-center gap-1 text-sm">
                <Activity size={14} /> Demo
              </button>
            </>
          ) : (
            <button onClick={disconnect} className="btn-danger flex-1 flex items-center justify-center gap-1 text-sm">
              <PlugZap size={14} /> Disconnect
            </button>
          )}
        </div>
        {status && (
          <p className={`text-xs px-3 py-2 rounded-lg ${connected ? 'bg-green-50 text-green-700' : 'bg-slate-50 text-slate-500'}`}>
            {status}
          </p>
        )}
      </div>
    </div>
  )
}

// ── AI Analysis ───────────────────────────────────────────────────────────────
function AIAnalysis({ sensorData }) {
  const { status, alerts = [] } = sensorData
  const c = statusColor(status || 'Normal')
  return (
    <div className={`card border-2 ${c.border} ${c.bg}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-slate-700 flex items-center gap-2">
          <TrendingUp size={16} className="text-blue-600" /> AI Health Analysis
        </h3>
        <span className={`text-xs font-bold px-3 py-1 rounded-full ${c.bg} ${c.text} border ${c.border}`}>
          {status || 'Awaiting Data'}
        </span>
      </div>
      {alerts.length > 0 ? (
        <ul className="space-y-1">
          {alerts.map((a, i) => (
            <li key={i} className={`flex items-center gap-2 text-sm ${c.text}`}>
              <AlertTriangle size={13} /> {a}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex items-center gap-2 text-green-600 text-sm">
          <CheckCircle size={14} /> All vitals within normal range
        </div>
      )}
      <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-2 gap-2 text-xs text-slate-500">
        <div><span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1" />HR 50–100 BPM</div>
        <div><span className="inline-block w-2 h-2 rounded-full bg-yellow-500 mr-1" />HR &gt;120 / &lt;50</div>
        <div><span className="inline-block w-2 h-2 rounded-full bg-purple-500 mr-1" />Mic &gt;2500 = Cough</div>
        <div><span className="inline-block w-2 h-2 rounded-full bg-slate-400 mr-1" />No Finger on sensor</div>
      </div>
    </div>
  )
}

// ── Alert Banner ──────────────────────────────────────────────────────────────
function AlertBanner({ sensorData }) {
  const { status, alerts = [] } = sensorData
  if (status === 'Normal' || !status || alerts.length === 0) return null
  return (
    <div className="alert-flash border-2 rounded-xl px-5 py-3 flex items-center gap-3">
      <div className="w-3 h-3 rounded-full bg-red-500 flex-shrink-0 alert-flash" />
      <div>
        <p className="font-bold text-red-700 text-sm">⚠ Possible Lung Health Risk Detected</p>
        <p className="text-red-600 text-xs">{alerts.join(' · ')}</p>
      </div>
    </div>
  )
}

// ── Monitor View (main dashboard content) ────────────────────────────────────
function MonitorView({ sensorData, connected, setConnected }) {
  return (
    <div className="p-5 space-y-5">
      <AlertBanner sensorData={sensorData} />

      {/* No Finger Warning */}
      {sensorData.noFinger && (
        <div className="bg-slate-100 border border-slate-300 rounded-xl px-5 py-3 flex items-center gap-3">
          <span className="text-2xl">👆</span>
          <div>
            <p className="font-bold text-slate-600 text-sm">No Finger Detected</p>
            <p className="text-slate-400 text-xs">Place your finger firmly on the MAX30102 sensor</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard icon={Heart}    label="Heart Rate"   value={sensorData.hr}       unit="BPM" colorClass={hrColor(sensorData.hr)}   sub="Beats per minute" />
        <MetricCard icon={Activity} label="Pulse Raw"    value={sensorData.pulseRaw} unit=""    colorClass="text-emerald-600"            sub="IR sensor value" />
        <MetricCard icon={Wind}     label="Mic Level"    value={sensorData.mic}      unit=""    colorClass={sensorData.mic > 2500 ? 'text-red-500' : 'text-purple-600'} sub={sensorData.cough ? '🔴 Cough Detected!' : 'Ambient sound'} />
        <div className="card flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Lung Status</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
              <span className="text-lg">🫁</span>
            </div>
          </div>
          {sensorData.status ? (
            <>
              <div className={`text-2xl font-bold ${statusColor(sensorData.status).text}`}>{sensorData.status}</div>
              <div className="flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${statusColor(sensorData.status).dot} live-dot`} />
                <span className="text-xs text-slate-400">AI Analysis Active</span>
              </div>
            </>
          ) : (
            <div className="text-slate-300 text-2xl font-bold">--</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AIAnalysis sensorData={sensorData} />
        <PatientPanel />
        <DevicePanel
          onConnected={() => setConnected(true)}
          onDisconnected={() => setConnected(false)}
        />
      </div>
    </div>
  )
}

// ── Main Dashboard Shell ──────────────────────────────────────────────────────
export default function Dashboard() {
  const [sensorData, setSensorData] = useState({})
  const [connected, setConnected] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activePage, setActivePage] = useState('Dashboard')
  const navigate = useNavigate()

  useEffect(() => {
    const socket = io('/', { auth: { token: localStorage.getItem('token') } })
    socket.on('sensorData', data => { setSensorData(data); setConnected(true) })
    socket.on('portError', () => setConnected(false))
    return () => socket.disconnect()
  }, [])

  const logout = () => { localStorage.clear(); navigate('/login') }

  const navItems = [
    { icon: Activity,   label: 'Dashboard' },
    { icon: TrendingUp, label: 'Graphs' },
    { icon: Brain,      label: 'AI Analysis' },
    { icon: Users,      label: 'Patients' },
    { icon: BarChart2,  label: 'History' },
  ]

  const pageTitle = {
    Dashboard:    'Patient Monitoring Dashboard',
    Graphs:       'Live Sensor Graphs',
    'AI Analysis':'AI Clinical Analysis',
    Patients:     'Patient Management',
    History:      'Sensor Reading History',
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-56' : 'w-0 overflow-hidden'} transition-all duration-300 bg-gradient-to-b from-blue-900 to-blue-800 flex flex-col flex-shrink-0`}>
        <div className="p-5 border-b border-blue-700">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🫁</span>
            <div>
              <h1 className="text-white font-bold text-lg leading-tight">DigiLung</h1>
              <p className="text-blue-300 text-xs">Lung Screener</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ icon: Icon, label }) => (
            <button key={label}
              onClick={() => setActivePage(label)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
                ${activePage === label ? 'bg-white/20 text-white' : 'text-blue-200 hover:bg-white/10 hover:text-white'}`}>
              <Icon size={17} />
              {label}
              {activePage === label && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-blue-700">
          <div className="flex items-center gap-2 px-3 py-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
              {(localStorage.getItem('email') || 'A')[0].toUpperCase()}
            </div>
            <span className="text-blue-200 text-xs truncate">{localStorage.getItem('email')}</span>
          </div>
          <button onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 text-blue-200 hover:text-white hover:bg-white/10 rounded-xl text-sm transition-colors">
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(o => !o)} className="text-slate-500 hover:text-slate-700">
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div>
              <h2 className="font-bold text-slate-800">{pageTitle[activePage]}</h2>
              <p className="text-xs text-slate-400">DigiLung · Real-time lung health screening</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border
              ${connected ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
              <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 live-dot' : 'bg-slate-400'}`} />
              {connected ? 'Live' : 'Offline'}
            </div>
            <span className="text-xs text-slate-400">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          {activePage === 'Dashboard' && (
            <MonitorView sensorData={sensorData} connected={connected} setConnected={setConnected} />
          )}
          {activePage === 'Graphs'      && <GraphsPage sensorData={sensorData} connected={connected} />}
          {activePage === 'AI Analysis' && <AIAnalysisPage sensorData={sensorData} />}
          {activePage === 'Patients' && <Patients />}
          {activePage === 'History'  && <History />}
        </main>
      </div>
    </div>
  )
}
