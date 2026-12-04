interface StatsRowProps {
  docs: number
  views: number
  downloads: number
}

export default function StatsRow({ docs, views, downloads }: StatsRowProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      {[
        { label: 'Documents', value: docs, icon: '📄' },
        { label: 'Total Views', value: views, icon: '👁' },
        { label: 'Downloads', value: downloads, icon: '⬇' },
      ].map(s => (
        <div key={s.label} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm">{s.icon}</span>
            <span className="text-xs text-slate-400">{s.label}</span>
          </div>
          <div className="text-xl font-black text-white">{s.value.toLocaleString()}</div>
        </div>
      ))}
    </div>
  )
}
