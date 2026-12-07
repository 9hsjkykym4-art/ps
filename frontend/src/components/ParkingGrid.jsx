import { Car, ParkingSquare } from 'lucide-react'

export default function ParkingGrid({ spaces, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className="h-16 rounded-lg animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-5 gap-2">
      {spaces.map(space => {
        const isOccupied = space.status === 'occupied'
        return (
          <div
            key={space.id}
            className="relative flex flex-col items-center justify-center rounded-xl p-2 transition-all duration-300 cursor-default"
            style={{
              height: '76px',
              background: isOccupied
                ? 'rgba(255,51,102,0.1)'
                : 'rgba(0,255,136,0.08)',
              border: `1px solid ${isOccupied ? 'rgba(255,51,102,0.3)' : 'rgba(0,255,136,0.25)'}`,
              boxShadow: isOccupied
                ? '0 0 12px rgba(255,51,102,0.1)'
                : '0 0 12px rgba(0,255,136,0.08)',
            }}
          >
            <div
              className="w-6 h-6 rounded-md flex items-center justify-center mb-1"
              style={{ background: isOccupied ? 'rgba(255,51,102,0.15)' : 'rgba(0,255,136,0.15)' }}
            >
              <Car size={13} style={{ color: isOccupied ? '#ff3366' : '#00ff88' }} />
            </div>
            <span
              className="font-display font-bold text-sm leading-none"
              style={{ color: isOccupied ? '#ff3366' : '#00ff88' }}
            >
              #{space.number}
            </span>
            {isOccupied && space.current_vehicle && (
              <span
                className="mt-1 font-mono text-[9px] leading-none truncate max-w-full px-1"
                style={{ color: 'rgba(255,51,102,0.7)' }}
              >
                {space.current_vehicle}
              </span>
            )}
            {!isOccupied && (
              <span className="mt-1 text-[9px] font-medium uppercase tracking-wider" style={{ color: 'rgba(0,255,136,0.5)' }}>
                свободно
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
