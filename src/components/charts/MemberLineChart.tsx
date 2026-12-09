import { useState } from 'react';

export interface MemberChartPoint {
  id: string;
  name: string;
  total: number;
  inducted: number;
  conversionRate: number;
}

interface MemberLineChartProps {
  title: string;
  subtitle?: string;
  data: MemberChartPoint[];
  emptyMessage?: string;
}

function getShortLabel(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 10);
  return parts[0].length <= 10 ? parts[0] : `${parts[0].slice(0, 9)}.`;
}

export function MemberLineChart({
  title,
  subtitle,
  data,
  emptyMessage = 'No member activity recorded for the selected range.',
}: MemberLineChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 760;
  const height = 270;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 56;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(4, ...data.map((d) => d.total));
  const yTicks = [0, Math.ceil(maxVal / 2), maxVal];

  const getX = (idx: number) => {
    if (data.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (data.length - 1)) * plotW;
  };

  const getY = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  const totalPoints = data.map((d, i) => `${getX(i)},${getY(d.total)}`).join(' ');
  const inductedPoints = data.map((d, i) => `${getX(i)},${getY(d.inducted)}`).join(' ');

  const areaPath =
    data.length > 0
      ? `M ${getX(0)},${getY(0)} ` +
        data.map((d, i) => `L ${getX(i)},${getY(d.total)}`).join(' ') +
        ` L ${getX(data.length - 1)},${getY(0)} Z`
      : '';

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <section aria-label={title} className="py-2 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-medium text-[#1F1A17]">{title}</h2>
          {subtitle && <p className="text-xs text-[#655C6E] mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A4254]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#6D28D9]" aria-hidden="true" />
            Total Prospects
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7D1928]" aria-hidden="true" />
            Inducted
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="py-8 text-center text-xs text-[#655C6E]">{emptyMessage}</div>
      ) : (
        <div className="space-y-4">
          {/* Interactive Tooltip Bar */}
          <div className="min-h-[28px] flex items-center justify-between text-xs text-[#554C5E] px-1">
            {activePoint ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-medium text-[#1F1A17]">{activePoint.name}</span>
                <span>{activePoint.total} prospects</span>
                <span className="text-[#7D1928] font-medium">{activePoint.inducted} inducted</span>
                <span className="text-[#15803D] font-medium">
                  {activePoint.conversionRate}% conversion
                </span>
              </div>
            ) : (
              <span>Hover or tap any member point to inspect conversion details</span>
            )}
          </div>

          <div className="w-full overflow-x-auto pb-1">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full min-w-[540px] h-auto select-none"
              role="img"
              aria-label={`${title} line graph`}
            >
              <defs>
                <linearGradient id="memberLineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines & Y-Axis Labels */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#E6DCF2"
                      strokeDasharray={tick === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#655C6E] text-[11px]"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Area Under Total Prospects Line */}
              {areaPath && <path d={areaPath} fill="url(#memberLineAreaGrad)" />}

              {/* Total Prospects Polyline */}
              {data.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#6D28D9"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={totalPoints}
                />
              )}

              {/* Inducted Polyline */}
              {data.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#7D1928"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={inductedPoints}
                />
              )}

              {/* Data Points & X-Axis Labels */}
              {data.map((d, i) => {
                const x = getX(i);
                const yTotal = getY(d.total);
                const yInducted = getY(d.inducted);
                const isActive = hoveredIdx === i;

                return (
                  <g
                    key={d.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onFocus={() => setHoveredIdx(i)}
                    onBlur={() => setHoveredIdx(null)}
                    tabIndex={0}
                    aria-label={`${d.name}: ${d.total} prospects, ${d.inducted} inducted, ${d.conversionRate}% conversion`}
                  >
                    {isActive && (
                      <line
                        x1={x}
                        y1={padTop}
                        x2={x}
                        y2={padTop + plotH}
                        stroke="#D5C2F0"
                        strokeWidth="1"
                      />
                    )}

                    <circle
                      cx={x}
                      cy={yTotal}
                      r={isActive ? 6 : 4}
                      fill="#6D28D9"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    >
                      <title>{`${d.name}: ${d.total} prospects (${d.conversionRate}% conv.)`}</title>
                    </circle>

                    <circle
                      cx={x}
                      cy={yInducted}
                      r={isActive ? 5.5 : 3.5}
                      fill="#7D1928"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    >
                      <title>{`${d.name}: ${d.inducted} inducted`}</title>
                    </circle>

                    <text
                      x={x}
                      y={height - 22}
                      textAnchor="middle"
                      className="fill-[#4A4254] text-[10.5px]"
                    >
                      {getShortLabel(d.name)}
                    </text>
                    <text
                      x={x}
                      y={height - 8}
                      textAnchor="middle"
                      className="fill-[#7D1928] text-[9.5px] font-medium"
                    >
                      {d.conversionRate}%
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Clean Borderless Member Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 pt-1 text-xs">
            {data.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 py-1.5 border-b border-[#E6DCF2]/70 min-w-0"
              >
                <span className="font-medium text-[#1F1A17] truncate">{d.name}</span>
                <span className="text-[#554C5E] whitespace-nowrap shrink-0">
                  {d.total} · <span className="text-[#7D1928] font-medium">{d.inducted} ind.</span>{' '}
                  ({d.conversionRate}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
