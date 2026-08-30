"use client";

import { useMemo, useState } from "react";
import { TrendingUp, ShoppingBag, BarChart2, Activity } from "lucide-react";

interface OrderItem {
  createdAt: string;
  grandTotal: number;
}

interface AnalyticsChartsProps {
  orders: OrderItem[];
}

type TimeFrame = "daily" | "weekly" | "monthly" | "yearly";
type MetricType = "revenue" | "orders";
type ChartType = "line" | "bar";

export function ChartCard({ orders, metric }: { orders: OrderItem[], metric: MetricType }) {
  const [timeframe, setTimeframe] = useState<TimeFrame>("weekly");
  const [chartType, setChartType] = useState<ChartType>("line");
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; label: string; value: string } | null>(null);

  // Group and aggregate data based on timeframe
  const chartData = useMemo(() => {
    const now = new Date();
    const parsedOrders = orders.map(o => ({
      date: new Date(o.createdAt),
      grandTotal: o.grandTotal,
    }));

    let points: { label: string; value: number }[] = [];

    if (timeframe === "daily") {
      // Last 24 Hours: Group by 3-hour intervals
      for (let i = 24; i >= 0; i -= 3) {
        const d = new Date(now.getTime() - i * 60 * 60 * 1000);
        const label = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
        
        // Sum orders in this 3-hour window
        const windowStart = new Date(d.getTime() - 1.5 * 60 * 60 * 1000);
        const windowEnd = new Date(d.getTime() + 1.5 * 60 * 60 * 1000);
        
        const matching = parsedOrders.filter(o => o.date >= windowStart && o.date < windowEnd);
        const value = metric === "revenue" 
          ? matching.reduce((sum, o) => sum + o.grandTotal, 0)
          : matching.length;
          
        points.push({ label, value });
      }
    } else if (timeframe === "weekly") {
      // Last 7 Days: Group by day
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const label = d.toLocaleDateString("en-IN", { weekday: "short" });
        
        const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);
        const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
        
        const matching = parsedOrders.filter(o => o.date >= dayStart && o.date <= dayEnd);
        const value = metric === "revenue"
          ? matching.reduce((sum, o) => sum + o.grandTotal, 0)
          : matching.length;
          
        points.push({ label, value });
      }
    } else if (timeframe === "monthly") {
      // Last 30 Days: Group into 6 points (5-day blocks)
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 5 * 24 * 60 * 60 * 1000);
        const label = `${d.getDate()} ${d.toLocaleDateString("en-IN", { month: "short" })}`;
        
        const windowStart = new Date(d.getTime() - 2.5 * 24 * 60 * 60 * 1000);
        const windowEnd = new Date(d.getTime() + 2.5 * 24 * 60 * 60 * 1000);
        
        const matching = parsedOrders.filter(o => o.date >= windowStart && o.date < windowEnd);
        const value = metric === "revenue"
          ? matching.reduce((sum, o) => sum + o.grandTotal, 0)
          : matching.length;
          
        points.push({ label, value });
      }
    } else if (timeframe === "yearly") {
      // Last 12 Months: Group by month
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const label = d.toLocaleDateString("en-IN", { month: "short" });
        
        const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
        const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
        
        const matching = parsedOrders.filter(o => o.date >= monthStart && o.date <= monthEnd);
        const value = metric === "revenue"
          ? matching.reduce((sum, o) => sum + o.grandTotal, 0)
          : matching.length;
          
        points.push({ label, value });
      }
    }

    return points;
  }, [orders, timeframe, metric]);

  // Total summary calculation
  const totalStats = useMemo(() => {
    const revenue = orders.reduce((sum, o) => sum + o.grandTotal, 0);
    const count = orders.length;
    return { revenue, count };
  }, [orders]);

  // SVG dimensions
  const width = 500;
  const height = 200;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const maxVal = useMemo(() => {
    const max = Math.max(...chartData.map(d => d.value), 0);
    return max === 0 ? 10 : max * 1.1; // Add 10% breathing room
  }, [chartData]);

  const svgPoints = useMemo(() => {
    if (chartData.length === 0) return [];
    
    return chartData.map((d, index) => {
      const x = paddingLeft + (index / (chartData.length - 1)) * (width - paddingLeft - paddingRight);
      const y = height - paddingBottom - (d.value / maxVal) * (height - paddingTop - paddingBottom);
      return { x, y, label: d.label, value: d.value };
    });
  }, [chartData, maxVal]);

  const pathD = useMemo(() => {
    if (svgPoints.length === 0) return "";
    return svgPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  }, [svgPoints]);

  const areaD = useMemo(() => {
    if (svgPoints.length === 0) return "";
    const startX = svgPoints[0].x;
    const endX = svgPoints[svgPoints.length - 1].x;
    const baseY = height - paddingBottom;
    return `${pathD} L ${endX} ${baseY} L ${startX} ${baseY} Z`;
  }, [svgPoints, pathD]);

  return (
    <div className="rounded-2xl border bg-card p-3.5 sm:p-5 shadow-sm space-y-4 sm:space-y-6">
      {/* Chart controls */}
      <div className="flex flex-col gap-4 border-b pb-4 items-start">
        <div>
          <h3 className="font-bold text-base flex items-center gap-4">
            {metric === "revenue" ? (
              <TrendingUp className="size-4.5 text-emerald-500" />
            ) : (
              <ShoppingBag className="size-4.5 text-primary" />
            )}
            {metric === "revenue" ? "Revenue Analytics" : "Order Analytics"}
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            Total sales: <span className="font-semibold text-foreground">₹{totalStats.revenue.toFixed(2)}</span> ({totalStats.count} orders)
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {/* Chart Type Selector */}
          <div className="inline-flex rounded-lg border bg-muted p-0.5 mr-2">
            <button
              onClick={() => setChartType("line")}
              className={`rounded-md px-2.5 py-1 flex items-center justify-center transition-all ${
                chartType === "line" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
              title="Line Chart"
            >
              <Activity className="size-4" />
            </button>
            <button
              onClick={() => setChartType("bar")}
              className={`rounded-md px-2.5 py-1 flex items-center justify-center transition-all ${
                chartType === "bar" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
              title="Bar Chart"
            >
              <BarChart2 className="size-4" />
            </button>
          </div>

          {/* Timeframe Selector */}
          <div className="inline-flex rounded-lg border bg-muted p-0.5">
            {(["daily", "weekly", "monthly", "yearly"] as TimeFrame[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-all ${
                  timeframe === tf ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[400px] h-auto select-none overflow-visible">
          <defs>
            <linearGradient id={`chartGradient-${metric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={metric === "revenue" ? "#10b981" : "#3b82f6"} stopOpacity="0.25" />
              <stop offset="100%" stopColor={metric === "revenue" ? "#10b981" : "#3b82f6"} stopOpacity="0.00" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = paddingTop + ratio * (height - paddingTop - paddingBottom);
            const val = maxVal * (1 - ratio);
            return (
              <g key={i} className="opacity-40">
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={width - paddingRight}
                  y2={y}
                  stroke="currentColor"
                  strokeWidth="0.5"
                  strokeDasharray="3 3"
                  className="text-muted-foreground/30"
                />
                <text
                  x={paddingLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="8"
                  className="fill-muted-foreground font-mono font-medium"
                >
                  {metric === "revenue" ? `₹${Math.round(val)}` : Math.round(val)}
                </text>
              </g>
            );
          })}

          {/* X Axis Labels */}
          {svgPoints.map((p, i) => (
            <text
              key={i}
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="8"
              className="fill-muted-foreground font-medium"
            >
              {p.label}
            </text>
          ))}

          {/* Area under curve (Line Chart Only) */}
          {chartType === "line" && areaD && (
            <path
              d={areaD}
              fill={`url(#chartGradient-${metric})`}
            />
          )}

          {/* Line path (Line Chart Only) */}
          {chartType === "line" && pathD && (
            <path
              d={pathD}
              fill="none"
              stroke={metric === "revenue" ? "#10b981" : "#3b82f6"}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Bar Chart Bars */}
          {chartType === "bar" && svgPoints.map((p, i) => {
            const barWidth = Math.max(10, (width - paddingLeft - paddingRight) / (svgPoints.length * 1.5));
            const barHeight = height - paddingBottom - p.y;
            return (
              <rect
                key={`bar-${i}`}
                x={p.x - barWidth / 2}
                y={p.y}
                width={barWidth}
                height={Math.max(0, barHeight)}
                rx="2"
                fill={metric === "revenue" ? "#10b981" : "#3b82f6"}
                fillOpacity="0.8"
                className="transition-all hover:fill-opacity-100 cursor-pointer"
                onMouseEnter={() => {
                  setHoveredPoint({
                    x: p.x,
                    y: p.y,
                    label: p.label,
                    value: metric === "revenue" ? `₹${p.value.toFixed(2)}` : `${p.value} orders`,
                  });
                }}
                onMouseLeave={() => setHoveredPoint(null)}
              />
            );
          })}

          {/* Scatter dots & Hover interactive zones (Line Chart Only) */}
          {chartType === "line" && svgPoints.map((p, i) => (
            <g key={i} className="group">
              <circle
                cx={p.x}
                cy={p.y}
                r="3.5"
                fill="currentColor"
                className={metric === "revenue" ? "text-emerald-500" : "text-primary"}
              />
              <circle
                cx={p.x}
                cy={p.y}
                r="2"
                className="fill-card"
              />
              
              {/* Invisible touch target */}
              <circle
                cx={p.x}
                cy={p.y}
                r="12"
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={(e) => {
                  setHoveredPoint({
                    x: p.x,
                    y: p.y,
                    label: p.label,
                    value: metric === "revenue" ? `₹${p.value.toFixed(2)}` : `${p.value} orders`,
                  });
                }}
                onMouseLeave={() => setHoveredPoint(null)}
              />
            </g>
          ))}

          {/* Tooltip render */}
          {hoveredPoint && (
            <g>
              {/* Tooltip Background */}
              <rect
                x={hoveredPoint.x - 55}
                y={hoveredPoint.y - 38}
                width="110"
                height="28"
                rx="6"
                className="fill-foreground stroke-border shadow-2xl dark:fill-card dark:stroke-border"
                strokeWidth="1"
              />
              {/* Tooltip Value */}
              <text
                x={hoveredPoint.x}
                y={hoveredPoint.y - 26}
                textAnchor="middle"
                fontSize="8"
                fontWeight="bold"
                className="font-mono fill-background dark:fill-foreground"
              >
                {hoveredPoint.value}
              </text>
              {/* Tooltip Label */}
              <text
                x={hoveredPoint.x}
                y={hoveredPoint.y - 15}
                textAnchor="middle"
                fontSize="7"
                fontWeight="medium"
                className="fill-muted dark:fill-muted-foreground"
              >
                {hoveredPoint.label}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

export default function AnalyticsCharts({ orders }: AnalyticsChartsProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 w-full">
      <ChartCard orders={orders} metric="revenue" />
      <ChartCard orders={orders} metric="orders" />
    </div>
  );
}
