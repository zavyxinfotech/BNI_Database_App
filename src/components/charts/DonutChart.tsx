export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
  detail?: string;
}

interface DonutChartProps {
  title: string;
  subtitle?: string;
  centerLabel: string;
  centerValue: number | string;
  slices: DonutSlice[];
  emptyMessage?: string;
}

export function DonutChart({
  title,
  subtitle,
  centerLabel,
  centerValue,
  slices,
  emptyMessage = 'No data available for the selected range.',
}: DonutChartProps) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const nonZero = slices.filter((s) => s.value > 0);

  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const arcs = nonZero.map((slice) => {
    const fraction = total > 0 ? slice.value / total : 0;
    const dashLength = fraction * circumference;
    const dashOffset = -cumulative * circumference;
    cumulative += fraction;
    return {
      ...slice,
      pct: Math.round(fraction * 100),
      dashLength,
      dashOffset,
    };
  });

  return (
    <section
      aria-label={title}
      className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
    >
      <div>
        <h2 className="text-sm sm:text-base font-semibold text-[#1F1A17]">{title}</h2>
        {subtitle && <p className="text-xs text-[#655C6E] mt-0.5">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="py-10 text-center text-xs text-[#655C6E]">{emptyMessage}</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative w-44 h-44 sm:w-48 sm:h-48 shrink-0">
              <svg
                viewBox="0 0 180 180"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label={`${title} donut chart`}
              >
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="#EFEAF6"
                  strokeWidth={strokeWidth}
                />
                {arcs.map((arc) => (
                  <circle
                    key={arc.id}
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${arc.dashLength} ${circumference}`}
                    strokeDashoffset={arc.dashOffset}
                    strokeLinecap="butt"
                  >
                    <title>{`${arc.label}: ${arc.value} (${arc.pct}%)`}</title>
                  </circle>
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
                <span className="text-2xl font-bold text-[#1F1A17] leading-none">
                  {centerValue}
                </span>
                <span className="text-[11px] font-medium text-[#655C6E] mt-1">
                  {centerLabel}
                </span>
              </div>
            </div>
          </div>

          <ul className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {slices.map((slice) => {
              const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
              return (
                <li
                  key={slice.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DFD5] bg-white/85 px-3 py-2 text-xs min-w-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="font-medium text-[#1F1A17] block truncate">
                        {slice.label}
                      </span>
                      {slice.detail && (
                        <span className="text-[11px] text-[#655C6E] block truncate">
                          {slice.detail}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-semibold text-[#1F1A17] whitespace-nowrap shrink-0">
                    {slice.value} ({pct}%)
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
