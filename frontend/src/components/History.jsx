import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { TrendingUp, RefreshCw, Activity, Heart, Wind } from 'lucide-react'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(c => {
  c.headers.Authorization = `Bearer ${localStorage.getItem('token')}`
  return c
})

function statusBadge(status) {
  const map = {
    Normal:   'bg-green-100 text-green-700',
    Warning:  'bg-yellow-100 text-yellow-700',
    Critical: 'bg-red-100 text-red-700',
  }
  return map[status] || 'bg-slate-100 text-slate-500'
}

export default function History() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('All')

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/history')
      setRows(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = filter === 'All' ? rows : rows.filter(r => r.health_status === filter)

  const avg = (key) => {
    const vals = rows.filter(r => r[key] > 0).map(r => r[key])
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : '--'
  }

  return (
    <div className="p-5 space-y-5">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: Heart,    label: 'Avg Heart Rate', value: avg('heart_rate'), unit: 'BPM', color: 'text-red-500' },
          { icon: Wind,     label: 'Avg SpO₂',       value: avg('spo2'),       unit: '%',   color: 'text-blue-500' },
          { icon: Activity, label: 'Total Records',  value: rows.length,       unit: '',    color: 'text-emerald-500' },
        ].map(({ icon: Icon, label, value, unit, color }) => (
          <div key={label} className="card flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-slate-50 flex items-center justify-center flex-shrink-0">
              <Icon size={20} className={color} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">{label}</p>
              <p className={`text-2xl font-bold ${color}`}>{value}<span className="text-sm font-normal text-slate-400 ml-1">{unit}</span></p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-700 flex items-center gap-2">
            <TrendingUp size={16} className="text-blue-600" /> Sensor Reading History
          </h3>
          <div className="flex items-center gap-2">
            <select
              className="input text-xs py-1.5 w-32"
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option>All</option>
              <option>Normal</option>
              <option>Warning</option>
              <option>Critical</option>
            </select>
            <button onClick={load} className="btn-secondary px-3 py-1.5 flex items-center gap-1 text-xs">
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Activity size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">No records found</p>
            <p className="text-xs mt-1">Start Demo or connect ESP32 to record data</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  {['#', 'Timestamp', 'Heart Rate', 'SpO₂', 'Pulse', 'Status'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wide pb-3 pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((row, i) => (
                  <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 pr-4 text-slate-400 text-xs">{i + 1}</td>
                    <td className="py-2.5 pr-4 text-slate-500 text-xs whitespace-nowrap">
                      {new Date(row.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="font-semibold text-red-500">{row.heart_rate}</span>
                      <span className="text-slate-400 text-xs ml-1">BPM</span>
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="font-semibold text-blue-500">{row.spo2}</span>
                      <span className="text-slate-400 text-xs ml-1">%</span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{row.pulse}</td>
                    <td className="py-2.5">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusBadge(row.health_status)}`}>
                        {row.health_status || 'Unknown'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
