'use client'

import { useState, useEffect } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

const PIE_COLORS = ['#1B365D', '#005A9C', '#60C1E5', '#A0E0EF', '#38BDF8']

function useMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])
  return mounted
}

function ChartSkeleton({ heightClass = 'h-64' }) {
  return (
    <div className={`${heightClass} w-full rounded-xl bg-brand-ice/20 animate-pulse flex items-center justify-center`}>
      <span className="text-xs font-medium text-brand-blue/60">Memuat grafik...</span>
    </div>
  )
}

export function ConditionPie({ data }) {
  const mounted = useMounted()
  if (!mounted) return <ChartSkeleton heightClass="h-64" />

  return (
    <div className="h-64 w-full">
      {data && data.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={3}
              label
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-sm text-gray-500 text-center mt-10">Belum ada data aset.</p>
      )}
    </div>
  )
}

export function LoanStatusBar({ data }) {
  const mounted = useMounted()
  if (!mounted) return <ChartSkeleton heightClass="h-64" />

  return (
    <div className="h-64 w-full">
      {data && data.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 16, right: 16, bottom: 24, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2F1F8" />
            <XAxis dataKey="name" tick={{ fill: '#1B365D', fontSize: 12 }} />
            <YAxis tick={{ fill: '#1B365D', fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="value" fill="#005A9C" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-sm text-gray-500 text-center mt-10">Belum ada data peminjaman.</p>
      )}
    </div>
  )
}

export function CategoryBar({ data }) {
  const mounted = useMounted()
  if (!mounted) return <ChartSkeleton heightClass="h-72" />

  return (
    <div className="h-72 w-full">
      {data && data.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 16, right: 16, bottom: 48, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2F1F8" />
            <XAxis dataKey="name" tick={{ fill: '#1B365D', fontSize: 12 }} />
            <YAxis tick={{ fill: '#1B365D', fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="value" fill="#60C1E5" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-sm text-gray-500 text-center mt-10">Belum ada data kategori.</p>
      )}
    </div>
  )
}
