import React, { useState, useCallback, useEffect } from 'react'
import axios from 'axios'
import {
  Brain, AlertTriangle, CheckCircle, TrendingUp, TrendingDown,
  Minus, Activity, Heart, Wind, RefreshCw, FileText,
  ShieldAlert, ShieldCheck, Info, Zap, Clock, Users, Save,
  ChevronDown, Eye, Database
} from 'lucide-react'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(c => {
  c.headers.Authorization = `Bearer ${localStorage.getItem('token')}`
  return c
})

// ── Risk Gauge ────────────────────────────────────────────────────────────────
function RiskGauge({ score, level, color }) {
  const colors = {
    green:  { stroke: '#22c55e', bg: 'bg-green-500/10',  text: 'text-green-400',  border: 'border-green-500/30' },
    blue:   { stroke: '#38bdf8', bg: 'bg-sky-500/10',    text: 'text-sky-400',    border: 'border-sky-500/30' },
    yellow: { stroke: '#eab308', bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30' },
    red:    { stroke: '#ef4444', bg: 'bg-red-500/10',    text: 'text-red-400',    border: 'border-red-500/30' },
  }
  const c = colors[color] || colors.green
  const radius = 54
  const circ = 2 * Math.PI * radius
  const dash = circ * 0.75
  const offset = dash - (dash * score) / 100

  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl border p-6 ${c.bg} ${c.border}`}>
      <svg width="140" height="100" viewBox="0 0 140 100">
        {/* Track */}
        <path d="M 14 90 A 56 56 0 1 1 126 90" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" strokeLinecap="round" />
        {/* Progress */}
        <path d="M 14 90 A 56 56 0 1 1 126 90" fill="none" stroke={c.stroke} strokeWidth="10"
          strokeLinecap="round" strokeDasharray={`${dash} ${circ}`}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease', filter: `drop-shadow(0 0 6px ${c.stroke})` }}
        />
        <text x="70" y="72" textAnchor="middle" fill={c.stroke} fontSize="26" fontWeight="bold" fontFamily="monospace">{score}</text>
        <text x="70" y="88" textAnchor="middle" fill="#64748b" fontSize="10">/100</text>
      </svg>
      <span className={`text-sm font-bold tracking-wide mt-1 ${c.text}`}>{level}</span>
      <span className="text-slate-500 text-xs mt-0.5">Risk Score</span>
    </div>
  )
}

// ── Severity Badge ────────────────────────────────────────────────────────────
function SeverityBadge({ severity }) {
  const map = {
    Urgent:   'bg-red-500/20 text-red-400 border-red-500/30',
    High:     'bg-orange-500/20 text-orange-400 border-orange-500/30',
    Moderate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    Low:      'bg-sky-500/20 text-sky-400 border-sky-500/30',
    Routine:  'bg-green-500/20 text-green-400 border-green-500/30',
  }
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${map[severity] || map.Low}`}>
      {severity}
    </span>
  )
}

// ── Trend Icon ────────────────────────────────────────────────────────────────
function TrendIcon({ trend }) {
  if (trend === 'Increasing') return <TrendingUp size={14} className="text-yellow-400" />
  if (trend === 'Decreasing') return <TrendingDown size={14} className="text-sky-400" />
  return <Minus size={14} className="text-green-400" />
}

// ── Stat Box ──────────────────────────────────────────────────────────────────
function StatBox({ label, value, unit, icon: Icon, color }) {
  return (
    <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-4 flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-slate-500 text-xs uppercase tracking-wide">{label}</span>
        {Icon && <Icon size={14} className={color} />}
      </div>
      <span className={`text-xl font-bold font-mono ${color}`}>
        {value ?? <span className="text-slate-600">--</span>}
        {value != null && unit && <span className="text-xs font-normal text-slate-500 ml-1">{unit}</span>}
      </span>
    </div>
  )
}

// ── Patient History Item ──────────────────────────────────────────────────────
function HistoryItem({ analysis, onClick }) {
  const colors = {
    green: 'border-green-500/30 bg-green-500/5',
    blue: 'border-sky-500/30 bg-sky-500/5',
    yellow: 'border-yellow-500/30 bg-yellow-500/5',
    red: 'border-red-500/30 bg-red-500/5',
  }
  return (
    <div 
      onClick={() => onClick(analysis)}
      className={`cursor-pointer border rounded-xl p-3 hover:bg-slate-800/50 transition-colors ${colors[analysis.risk_color]}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-white text-sm font-semibold">{analysis.lung_assessment_label}</span>
        <span className="text-xs text-slate-500">{new Date(analysis.created_at).toLocaleDateString()}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className={`text-xs font-bold px-2 py-0.5 rounded ${colors[analysis.risk_color]} border`}>
          Risk: {analysis.risk_score}/100
        </span>
        <span className="text-slate-400 text-xs">{analysis.risk_level}</span>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AIAnalysisPage({ sensorData }) {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [patients, setPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState('')
  const [patientHistory, setPatientHistory] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [viewingHistory, setViewingHistory] = useState(null)

  // Load patients on mount
  useEffect(() => {
    const loadPatients = async () => {
      try {
        const { data } = await api.get('/patients')
        setPatients(data)
      } catch (e) {
        console.error('Failed to load patients:', e)
      }
    }
    loadPatients()
  }, [])

  // Load patient history when patient selected
  useEffect(() => {
    if (selectedPatient) {
      const loadHistory = async () => {
        try {
          const { data } = await api.get(`/ai-analysis/${selectedPatient}`)
          setPatientHistory(data)
          setShowHistory(data.length > 0)
        } catch (e) {
          console.error('Failed to load patient history:', e)
          setPatientHistory([])
          setShowHistory(false)
        }
      }
      loadHistory()
    } else {
      setPatientHistory([])
      setShowHistory(false)
    }
  }, [selectedPatient])

  const runAnalysis = useCallback(async () => {
    setLoading(true)
    setError('')
    setViewingHistory(null)
    try {
      const payload = { ...sensorData }
      if (selectedPatient) {
        payload.patientId = selectedPatient
        console.log('Running analysis with patient ID:', selectedPatient)
      } else {
        console.log('Running analysis without patient ID')
      }
      console.log('Analysis payload:', payload)
      
      const { data } = await api.post('/ai-analysis', payload)
      console.log('Analysis response:', data)
      setResult(data)
      
      // Reload patient history if saved
      if (data.saved && selectedPatient) {
        console.log('Analysis was saved, reloading history for:', selectedPatient)
        const { data: history } = await api.get(`/ai-analysis/${selectedPatient}`)
        console.log('Updated history:', history)
        setPatientHistory(history)
      } else if (selectedPatient && !data.saved) {
        console.log('Analysis was NOT saved for patient:', selectedPatient)
      }
    } catch (e) {
      console.error('Analysis error:', e)
      setError(e.response?.data?.error || 'Analysis failed. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }, [sensorData, selectedPatient])

  const viewHistoryItem = (analysis) => {
    setViewingHistory(analysis)
    setResult(null)
  }

  const { hr, pulseRaw, mic, cough, status } = sensorData
  const hasData = hr || pulseRaw || mic
  const selectedPatientData = patients.find(p => p.patient_id === selectedPatient)

  const displayResult = viewingHistory || result

  return (
    <div className="min-h-full bg-slate-950 p-5 space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
            <Brain size={20} className="text-blue-400" />
          </div>
          <div>
            <h2 className="text-white font-bold text-base tracking-wide">AI CLINICAL ANALYSIS</h2>
            <p className="text-slate-500 text-xs tracking-widest uppercase">DigiLung · Rule-Based Diagnostic Engine</p>
          </div>
        </div>
        {displayResult && (
          <span className="text-slate-600 text-xs flex items-center gap-1">
            <Clock size={11} /> {viewingHistory ? 'Historical' : 'Generated'} {new Date(displayResult.generatedAt || displayResult.created_at).toLocaleTimeString()}
          </span>
        )}
      </div>

      {/* ── Patient Selection ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2">
          <Users size={12} /> Patient Selection
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-slate-500 text-xs font-semibold uppercase tracking-wide mb-2 block">Select Patient</label>
            <div className="relative">
              <select 
                value={selectedPatient} 
                onChange={e => setSelectedPatient(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <option value="">No patient selected (analysis won't be saved)</option>
                {patients.map(p => (
                  <option key={p.patient_id} value={p.patient_id}>
                    {p.name} ({p.patient_id}) · {p.age}y · {p.gender}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            </div>
          </div>
          {selectedPatientData && (
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
              <p className="text-white font-semibold text-sm mb-1">{selectedPatientData.name}</p>
              <p className="text-slate-400 text-xs">ID: {selectedPatientData.patient_id} · Age: {selectedPatientData.age} · Gender: {selectedPatientData.gender}</p>
              <p className="text-slate-500 text-xs mt-1">Registered: {new Date(selectedPatientData.created_at).toLocaleDateString()}</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Current Vitals Snapshot ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2">
          <Activity size={12} /> Current Vitals Snapshot
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatBox label="Heart Rate" value={hr}       unit="BPM" icon={Heart}    color={hr > 120 || hr < 50 ? 'text-red-400' : hr > 100 ? 'text-yellow-400' : 'text-green-400'} />
          <StatBox label="IR Signal"  value={pulseRaw} unit="raw" icon={Activity} color="text-sky-400" />
          <StatBox label="Mic Level"  value={mic}      unit="amp" icon={Wind}     color={mic > 2500 ? 'text-red-400' : 'text-purple-400'} />
          <StatBox label="Status"     value={status || 'Awaiting'} unit="" icon={ShieldAlert} color={status === 'Normal' ? 'text-green-400' : status ? 'text-red-400' : 'text-slate-500'} />
        </div>
      </div>

      {/* ── Run Analysis Button ── */}
      <button
        onClick={runAnalysis}
        disabled={loading}
        className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-bold py-4 rounded-2xl transition-all text-sm tracking-wide border border-blue-500/50 disabled:border-slate-700"
      >
        {loading ? (
          <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> ANALYSING SENSOR DATA…</>
        ) : (
          <>
            <Brain size={18} />
            {selectedPatient ? (
              <><Save size={16} /> RUN & SAVE AI ANALYSIS</>
            ) : (
              'RUN AI ANALYSIS (NOT SAVED)'
            )}
          </>
        )}
      </button>

      {error && (
        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm">
          <AlertTriangle size={15} /> {error}
        </div>
      )}

      {!hasData && !displayResult && !showHistory && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
          <Zap size={32} className="text-slate-700 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No live sensor data detected.</p>
          <p className="text-slate-600 text-xs mt-1">Connect a device or start Demo mode, then run analysis.</p>
        </div>
      )}

      {/* ── Patient History ── */}
      {showHistory && !displayResult && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2">
            <Database size={12} /> {selectedPatientData?.name}'s Analysis History ({patientHistory.length})
          </p>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {patientHistory.map((analysis, i) => (
              <HistoryItem key={i} analysis={analysis} onClick={viewHistoryItem} />
            ))}
          </div>
        </div>
      )}

      {/* ── Results ── */}
      {displayResult && (
        <div className="space-y-4">
          
          {viewingHistory && (
            <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-xl px-4 py-3 text-sm">
              <Eye size={15} /> Viewing historical analysis from {new Date(viewingHistory.created_at).toLocaleString()}
              <button 
                onClick={() => setViewingHistory(null)}
                className="ml-auto text-xs bg-blue-500/20 px-2 py-1 rounded hover:bg-blue-500/30"
              >
                Back to Current
              </button>
            </div>
          )}

          {result?.saved && (
            <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl px-4 py-3 text-sm">
              <Save size={15} /> Analysis saved to {selectedPatientData?.name}'s medical record
            </div>
          )}

          {/* Risk Score + Lung Assessment */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <RiskGauge 
              score={displayResult.riskScore || displayResult.risk_score} 
              level={displayResult.riskLevel || displayResult.risk_level} 
              color={displayResult.riskColor || displayResult.risk_color} 
            />

            <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2 flex items-center gap-2">
                  <FileText size={12} /> Lung Health Assessment
                </p>
                <p className="text-white font-bold text-lg">
                  {displayResult.lungAssessment?.label || displayResult.lung_assessment_label}
                </p>
                <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                  {displayResult.lungAssessment?.detail || displayResult.lung_assessment_detail}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-2">
                {(displayResult.riskScore || displayResult.risk_score) >= 60
                  ? <ShieldAlert size={16} className="text-red-400" />
                  : (displayResult.riskScore || displayResult.risk_score) >= 30
                  ? <ShieldAlert size={16} className="text-yellow-400" />
                  : <ShieldCheck size={16} className="text-green-400" />
                }
                <span className="text-slate-500 text-xs">
                  Based on {displayResult.trends?.totalReadings || 'historical'} readings + current vitals
                </span>
              </div>
            </div>
          </div>

          {/* Trend Statistics */}
          {displayResult.trends && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2">
                <TrendingUp size={12} /> Session Trend Analysis
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatBox label="Avg Heart Rate" value={displayResult.trends.avgHR}       unit="BPM" icon={Heart}    color="text-green-400" />
                <StatBox label="Max Heart Rate" value={displayResult.trends.maxHR}       unit="BPM" icon={TrendingUp} color="text-yellow-400" />
                <StatBox label="Min Heart Rate" value={displayResult.trends.minHR}       unit="BPM" icon={TrendingDown} color="text-sky-400" />
                <StatBox label="Cough Events"   value={displayResult.trends.coughCount}  unit=""    icon={Wind}     color={displayResult.trends.coughCount > 5 ? 'text-red-400' : 'text-purple-400'} />
              </div>
              <div className="mt-3 flex items-center gap-3 bg-slate-800/50 rounded-xl px-4 py-3">
                <TrendIcon trend={displayResult.trends.hrTrend} />
                <span className="text-slate-300 text-sm">
                  Heart rate trend: <span className="font-semibold text-white">{displayResult.trends.hrTrend}</span>
                </span>
                <span className="ml-auto text-slate-600 text-xs">{displayResult.trends.criticalCount} abnormal readings in session</span>
              </div>
            </div>
          )}

          {/* Risk Factors */}
          {(displayResult.riskFactors || []).length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2">
                <AlertTriangle size={12} /> Identified Risk Factors
              </p>
              <div className="space-y-2">
                {displayResult.riskFactors.map((f, i) => (
                  <div key={i} className="flex items-start gap-3 bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-3">
                    <AlertTriangle size={14} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-white text-sm font-semibold">{f.factor}</span>
                        <SeverityBadge severity={f.severity} />
                      </div>
                      <p className="text-slate-400 text-xs">{f.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Normal Findings */}
          {(displayResult.findings || []).length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2">
                <CheckCircle size={12} /> Normal Findings
              </p>
              <div className="space-y-2">
                {displayResult.findings.map((f, i) => (
                  <div key={i} className="flex items-center gap-3 bg-green-500/5 border border-green-500/20 rounded-xl px-4 py-2.5">
                    <CheckCircle size={13} className="text-green-400 flex-shrink-0" />
                    <span className="text-slate-300 text-sm">{f}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {(displayResult.recommendations || []).length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2">
                <Info size={12} /> Clinical Recommendations
              </p>
              <div className="space-y-2">
                {displayResult.recommendations.map((r, i) => (
                  <div key={i} className="flex items-start gap-3 bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-3">
                    <div className="mt-0.5 flex-shrink-0"><SeverityBadge severity={r.priority} /></div>
                    <p className="text-slate-300 text-sm">{r.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Disclaimer */}
          <div className="flex items-start gap-2 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3">
            <Info size={13} className="text-slate-600 mt-0.5 flex-shrink-0" />
            <p className="text-slate-600 text-xs leading-relaxed">
              This analysis is generated by a rule-based diagnostic engine and is intended for screening purposes only.
              It does not replace professional medical diagnosis. Always consult a qualified clinician for medical decisions.
            </p>
          </div>

        </div>
      )}
    </div>
  )
}
