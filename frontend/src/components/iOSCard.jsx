export function iOSCard({ children, className = '', onClick, padding = true }) {
  return (
    <div
      onClick={onClick}
      className={`glass-card ${padding ? 'p-4' : ''} ${onClick ? 'cursor-pointer active:scale-[0.98] transition-transform duration-100' : ''} ${className}`}
    >
      {children}
    </div>
  )
}
