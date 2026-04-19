export default function MacroBar({ label, current = 0, target = 1, unit = 'g', isThick = false }) {
  const percentage = Math.min((current / target) * 100, 100) || 0
  const isOver = current > target

  let barColor = 'bg-accent'
  if (isOver) {
    barColor = 'bg-danger'
  } else if (percentage >= 100) {
    barColor = 'bg-success'
  } else if (percentage > 85) {
    barColor = 'bg-warning'
  }

  const heightClass = isThick ? 'h-3' : 'h-2'

  return (
    <div className="flex flex-col gap-1 w-full">
      <div className="flex justify-between items-center text-[13px]">
        <span className={`font-medium ${isThick ? 'text-text-primary' : 'text-text-secondary'}`}>{label}</span>
        <span className="text-text-tertiary">
          <span className={isOver ? 'text-danger font-bold' : 'text-text-primary'}>
            {Math.round(current)}
          </span>
          <span className="text-text-secondary"> / {target}{unit}</span>
        </span>
      </div>
      <div className={`w-full overflow-hidden rounded-full bg-border ${heightClass}`}>
        <div 
          className={`h-full transition-all duration-500 ease-out ${barColor}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}
