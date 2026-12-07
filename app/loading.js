export default function Loading() {
  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8 animate-pulse">
        <div className="h-7 w-48 rounded-lg bg-brand-ice/50 mb-6" />
        <div className="h-16 rounded-xl bg-brand-ice/30 mb-6" />
        <div className="rounded-xl bg-white border border-brand-ice/60 p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 rounded-lg bg-brand-ice/30" />
          ))}
        </div>
      </main>
    </div>
  )
}
