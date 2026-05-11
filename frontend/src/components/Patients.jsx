import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Users, Save, Trash2, RefreshCw, UserPlus, Brain, Eye, ChevronDown, ChevronUp, Calendar, TrendingUp } from 'lucide-react'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(c => {
  c.headers.Authorization = `Bearer ${localStorage.getItem('token')}`
  return c
})

const empty = { patient_id: '', name: '', age: '', gender: 'Male' }

export default function Patients() {
  const [patients, setPatients] = useState([])
  const [form, setForm] = useState(empty)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [expandedPatient, setExpandedPatient] = useState(null)
  const [patientAnalyses, setPatientAnalyses] = useState({})
  const [loadingAnalyses, setLoadingAnalyses] = useState({})

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/patients')
      setPatients(data)
    } finally { setLoading(false) }
  }

  const loadPatientAnalyses = async (patientId) => {
    setLoadingAnalyses(prev => ({ ...prev, [patientId]: true }))
    try {
      const { data } = await api.get(`/ai-analysis/${patientId}`)
      setPatientAnalyses(prev => ({ ...prev, [patientId]: data }))
    } catch (e) {
      console.error('Failed to load patient analyses:', e)
      setPatientAnalyses(prev => ({ ...prev, [patientId]: [] }))
    } finally {
      setLoadingAnalyses(prev => ({ ...prev, [patientId]: false }))
    }
  }

  const togglePatientExpansion = (patientId) => {
    if (expandedPatient === patientId) {
      setExpandedPatient(null)
    } else {
      setExpandedPatient(patientId)
      if (!patientAnalyses[patientId]) {
        loadPatientAnalyses(patientId)
      }
    }
  }

  useEffect(() => { load() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.post('/patients', form)
      setSaved(true)
      setForm(empty)
      load()
      setTimeout(() => setSaved(false), 2000)
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to save patient')
    }
  }

  return (
    <div className="p-5 space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Add Patient Form */}
        <div className="card">
          <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
            <UserPlus size={16} className="text-blue-600" /> Register Patient
          </h3>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg px-3 py-2 mb-3">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="label">Patient ID</label>
              <input className="input" value={form.patient_id}
                onChange={e => setForm({ ...form, patient_id: e.target.value })}
                required placeholder="PT-001" />
            </div>
            <div>
              <label className="label">Full Name</label>
              <input className="input" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required placeholder="Patient full name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Age</label>
                <input className="input" type="number" min="1" max="120"
                  value={form.age}
                  onChange={e => setForm({ ...form, age: e.target.value })}
                  required placeholder="35" />
              </div>
              <div>
                <label className="label">Gender</label>
                <select className="input" value={form.gender}
                  onChange={e => setForm({ ...form, gender: e.target.value })}>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2">
              <Save size={15} /> {saved ? '✓ Patient Saved!' : 'Save Patient'}
            </button>
          </form>
        </div>

        {/* Patient List */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-700 flex items-center gap-2">
              <Users size={16} className="text-blue-600" /> All Patients
              <span className="text-xs font-normal bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">{patients.length}</span>
            </h3>
            <button onClick={load} className="btn-secondary px-3 py-1.5 flex items-center gap-1 text-xs">
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {patients.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Users size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium">No patients registered yet</p>
              <p className="text-xs mt-1">Use the form to add your first patient</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Patient ID', 'Name', 'Age', 'Gender', 'Registered', 'AI Analyses', ''].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wide pb-3 pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {patients.map(p => (
                    <React.Fragment key={p.id}>
                      <tr className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 pr-4">
                          <span className="font-mono text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">{p.patient_id}</span>
                        </td>
                        <td className="py-3 pr-4 font-medium text-slate-700">{p.name}</td>
                        <td className="py-3 pr-4 text-slate-500">{p.age}y</td>
                        <td className="py-3 pr-4">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                            ${p.gender === 'Male' ? 'bg-blue-50 text-blue-600' :
                              p.gender === 'Female' ? 'bg-pink-50 text-pink-600' :
                              'bg-slate-100 text-slate-500'}`}>
                            {p.gender}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-400 text-xs">
                          {new Date(p.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <Brain size={14} className="text-purple-500" />
                            <span className="text-xs text-slate-600">
                              {patientAnalyses[p.patient_id] ? patientAnalyses[p.patient_id].length : '?'} analyses
                            </span>
                          </div>
                        </td>
                        <td className="py-3">
                          <button
                            onClick={() => togglePatientExpansion(p.patient_id)}
                            className="text-slate-400 hover:text-slate-600 transition-colors"
                          >
                            {expandedPatient === p.patient_id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </button>
                        </td>
                      </tr>
                      
                      {/* Expanded AI Analysis History */}
                      {expandedPatient === p.patient_id && (
                        <tr>
                          <td colSpan="7" className="px-0 py-0">
                            <div className="bg-slate-50 border-t border-slate-100 p-4">
                              <div className="flex items-center gap-2 mb-3">
                                <Brain size={16} className="text-purple-600" />
                                <h4 className="font-semibold text-slate-700">AI Analysis History for {p.name}</h4>
                                {loadingAnalyses[p.patient_id] && (
                                  <div className="w-4 h-4 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin" />
                                )}
                              </div>
                              
                              {loadingAnalyses[p.patient_id] ? (
                                <div className="text-center py-8 text-slate-400">
                                  <Brain size={32} className="mx-auto mb-2 opacity-30" />
                                  <p className="text-sm">Loading AI analyses...</p>
                                </div>
                              ) : patientAnalyses[p.patient_id]?.length > 0 ? (
                                <div className="space-y-3 max-h-64 overflow-y-auto">
                                  {patientAnalyses[p.patient_id].map((analysis, i) => {
                                    const colors = {
                                      green: 'border-green-200 bg-green-50',
                                      blue: 'border-sky-200 bg-sky-50',
                                      yellow: 'border-yellow-200 bg-yellow-50',
                                      red: 'border-red-200 bg-red-50',
                                    }
                                    return (
                                      <div key={i} className={`border rounded-lg p-3 ${colors[analysis.risk_color]}`}>
                                        <div className="flex items-center justify-between mb-2">
                                          <div className="flex items-center gap-2">
                                            <span className="font-semibold text-slate-700 text-sm">{analysis.lung_assessment_label}</span>
                                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full border
                                              ${analysis.risk_color === 'green' ? 'bg-green-100 text-green-700 border-green-300' :
                                                analysis.risk_color === 'blue' ? 'bg-sky-100 text-sky-700 border-sky-300' :
                                                analysis.risk_color === 'yellow' ? 'bg-yellow-100 text-yellow-700 border-yellow-300' :
                                                'bg-red-100 text-red-700 border-red-300'}`}>
                                              Risk: {analysis.risk_score}/100
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-2 text-xs text-slate-500">
                                            <Calendar size={12} />
                                            {new Date(analysis.created_at).toLocaleString()}
                                          </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-2">
                                          <div className="text-xs">
                                            <span className="text-slate-500">Risk Level:</span>
                                            <div className="font-medium text-slate-700">{analysis.risk_level}</div>
                                          </div>
                                          {analysis.trends && (
                                            <>
                                              <div className="text-xs">
                                                <span className="text-slate-500">Avg HR:</span>
                                                <div className="font-medium text-slate-700">{analysis.trends.avgHR || '--'} BPM</div>
                                              </div>
                                              <div className="text-xs">
                                                <span className="text-slate-500">Cough Events:</span>
                                                <div className="font-medium text-slate-700">{analysis.trends.coughCount || 0}</div>
                                              </div>
                                              <div className="text-xs">
                                                <span className="text-slate-500">HR Trend:</span>
                                                <div className="font-medium text-slate-700 flex items-center gap-1">
                                                  {analysis.trends.hrTrend === 'Increasing' ? <TrendingUp size={10} className="text-yellow-500" /> :
                                                   analysis.trends.hrTrend === 'Decreasing' ? <TrendingUp size={10} className="text-sky-500 rotate-180" /> :
                                                   <span className="w-2 h-0.5 bg-green-500 rounded" />}
                                                  {analysis.trends.hrTrend || 'Stable'}
                                                </div>
                                              </div>
                                            </>
                                          )}
                                        </div>
                                        
                                        <p className="text-xs text-slate-600 leading-relaxed">{analysis.lung_assessment_detail}</p>
                                        
                                        {analysis.riskFactors?.length > 0 && (
                                          <div className="mt-2 pt-2 border-t border-slate-200">
                                            <p className="text-xs font-semibold text-slate-500 mb-1">Risk Factors:</p>
                                            <div className="flex flex-wrap gap-1">
                                              {analysis.riskFactors.slice(0, 3).map((rf, j) => (
                                                <span key={j} className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                                                  {rf.factor}
                                                </span>
                                              ))}
                                              {analysis.riskFactors.length > 3 && (
                                                <span className="text-xs text-slate-500">+{analysis.riskFactors.length - 3} more</span>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )
                                  })}
                                </div>
                              ) : (
                                <div className="text-center py-8 text-slate-400">
                                  <Brain size={32} className="mx-auto mb-2 opacity-30" />
                                  <p className="text-sm font-medium">No AI analyses found</p>
                                  <p className="text-xs mt-1">Run AI analysis from the AI Analysis page to see data here</p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
