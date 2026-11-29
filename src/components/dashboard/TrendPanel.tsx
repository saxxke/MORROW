import { ArrowDownRight, ChevronDown } from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import type { TrendPoint } from '../../types/analysis'

interface TrendPanelProps {
  trend: TrendPoint[]
  onNotify: (msg: string) => void
}

export function TrendPanel({ trend, onNotify }: TrendPanelProps) {
  return (
    <div className="panel trend-panel">
      <div className="panel-head compact">
        <div>
          <div className="panel-kicker">ACTIVITY TREND</div>
          <h2>
            Commit &amp; churn activity{' '}
            <span className="trend-change">
              <ArrowDownRight size={12} /> {trend.length} pts
            </span>
          </h2>
        </div>
        <button
          className="period-select"
          onClick={() => onNotify(`Showing ${trend.length} recent activity intervals`)}
        >
          {trend.length} intervals <ChevronDown size={13} />
        </button>
      </div>

      <div className="trend-chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trend} margin={{ top: 8, right: 5, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c5ff55" stopOpacity={0.16} />
                <stop offset="95%" stopColor="#c5ff55" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="d"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#66716a', fontSize: 9, fontFamily: 'DM Mono' }}
              interval="preserveStartEnd"
            />
            <Tooltip
              contentStyle={{
                background: '#171c18',
                border: '1px solid #303931',
                borderRadius: 8,
                color: '#e8eee9',
                fontSize: 11,
              }}
            />
            <Area
              type="monotone"
              dataKey="v"
              stroke="#c5ff55"
              strokeWidth={1.8}
              fill="url(#trendFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
