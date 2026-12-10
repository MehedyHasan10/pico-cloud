import { Trans, useLingui } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { getPagePath } from "@nanostores/router"
import { memo, useId, useMemo, useState } from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { $router, Link } from "@/components/router"
import { Card } from "@/components/ui/card"
import { ChartContainer, ChartTooltip } from "@/components/ui/chart"
import { MeterState } from "@/lib/enums"
import { $userSettings } from "@/lib/stores"
import { cn, decimalString, formatBytes, formatShortDate, hourWithMinutes } from "@/lib/utils"
import type { SystemRecord } from "@/types"
import {
	type FleetPoint,
	getFleetSnapshot,
	type MetricDef,
	type MetricKey,
	metricDefs,
	useFleetHistory,
} from "./fleet-data"

const meterColors = {
	[MeterState.Good]: "bg-green-500",
	[MeterState.Warn]: "bg-yellow-500",
	[MeterState.Crit]: "bg-red-500",
}

function useFormatter() {
	const { unitNet } = useStore($userSettings, { keys: ["unitNet"] })
	return (def: MetricDef, value: number | undefined) => {
		if (value === undefined) {
			return "—"
		}
		if (def.isRate) {
			const { value: v, unit } = formatBytes(value, true, unitNet, false)
			return `${decimalString(v, v >= 100 ? 0 : 1)} ${unit}`
		}
		return `${decimalString(value, value >= 10 ? 1 : 2)}%`
	}
}

/** Fleet utilization: per-metric tabs with sparklines, a detail chart and the busiest systems */
export const ResourceUtilization = memo(function ResourceUtilization({ systems }: { systems: SystemRecord[] }) {
	const { t } = useLingui()
	const [selected, setSelected] = useState<MetricKey>("cpu")
	const { points, loading, fleetWindow } = useFleetHistory(systems.length)
	const snapshot = useMemo(() => getFleetSnapshot(systems), [systems])
	const format = useFormatter()
	const def = metricDefs.find((d) => d.key === selected) ?? metricDefs[0]
	const tabsId = useId()

	const windowLabel = fleetWindow?.type === "10m" ? t`Last 12 hours` : t`Last hour`

	return (
		<Card className="flex min-w-0 flex-col overflow-hidden">
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-4 pt-4 sm:px-5 sm:pt-5">
				<div>
					<h2 className="font-semibold tracking-tight">
						<Trans>Resource Utilization</Trans>
					</h2>
					<p className="text-sm text-muted-foreground">
						<Trans>Fleet average across online systems</Trans>
					</p>
				</div>
				{fleetWindow && <span className="text-xs text-muted-foreground tabular-nums">{windowLabel}</span>}
			</div>

			<div
				role="tablist"
				aria-label={t`Resource Utilization`}
				className="mt-4 grid grid-cols-2 gap-2 px-4 sm:grid-cols-3 sm:px-5 lg:grid-cols-5"
			>
				{metricDefs.map((metric) => {
					const active = metric.key === selected
					const Icon = metric.icon
					return (
						<button
							key={metric.key}
							type="button"
							role="tab"
							id={`${tabsId}-${metric.key}`}
							aria-selected={active}
							aria-controls={`${tabsId}-panel`}
							onClick={() => setSelected(metric.key)}
							className={cn(
								"group relative flex min-w-0 flex-col items-start overflow-hidden rounded-lg border px-3 pt-2.5 pb-0 text-start transition-[border-color,background-color,box-shadow] duration-150 max-sm:last:col-span-2",
								"hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
								active ? "border-foreground/15 bg-accent/60 shadow-xs dark:border-foreground/20" : "border-border"
							)}
						>
							<span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
								<Icon className="size-3.5" aria-hidden="true" />
								{metric.label()}
							</span>
							<span dir="ltr" className="mt-0.5 text-lg font-semibold tabular-nums tracking-tight">
								{format(metric, snapshot[metric.key].value)}
							</span>
							<Sparkline points={points} metric={metric} />
							{active && (
								<span
									className="absolute inset-x-0 bottom-0 h-0.5"
									style={{ background: metric.color }}
									aria-hidden="true"
								/>
							)}
						</button>
					)
				})}
			</div>

			<div
				id={`${tabsId}-panel`}
				role="tabpanel"
				aria-labelledby={`${tabsId}-${selected}`}
				className="grid flex-1 gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_17rem]"
			>
				<div className="min-w-0">
					<FleetChart points={points} metric={def} loading={loading} hasHistory={!!fleetWindow} format={format} />
				</div>
				<TopSystems metric={def} ranked={snapshot[def.key].ranked} format={format} />
			</div>
		</Card>
	)
})

/** Tiny trend line inside a metric tab. The detail chart below carries the hover layer. */
const Sparkline = memo(function Sparkline({ points, metric }: { points: FleetPoint[]; metric: MetricDef }) {
	const gradientId = useId()
	const hasData = points.some((p) => p[metric.key] !== undefined)
	return (
		<div className="-mx-3 mt-1 h-9 w-[calc(100%+1.5rem)]" aria-hidden="true">
			{hasData && (
				<ChartContainer className="h-full w-full">
					<AreaChart data={points} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
						<defs>
							<linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
								<stop offset="0%" stopColor={metric.color} stopOpacity={0.28} />
								<stop offset="100%" stopColor={metric.color} stopOpacity={0} />
							</linearGradient>
						</defs>
						<YAxis hide domain={[0, "auto"]} />
						<Area
							dataKey={metric.key}
							type="monotoneX"
							stroke={metric.color}
							strokeWidth={1.5}
							fill={`url(#${gradientId})`}
							isAnimationActive={false}
							dot={false}
							activeDot={false}
						/>
					</AreaChart>
				</ChartContainer>
			)}
		</div>
	)
})

function FleetChart({
	points,
	metric,
	loading,
	hasHistory,
	format,
}: {
	points: FleetPoint[]
	metric: MetricDef
	loading: boolean
	hasHistory: boolean
	format: (def: MetricDef, value: number | undefined) => string
}) {
	const gradientId = useId()
	const { unitNet } = useStore($userSettings, { keys: ["unitNet"] })
	const hasData = points.filter((p) => p[metric.key] !== undefined).length > 1

	if (!hasData) {
		return (
			<div className="grid h-56 place-items-center rounded-lg border border-dashed text-center text-sm text-muted-foreground">
				<div className="max-w-64 px-4">
					{loading ? (
						<span className="inline-block size-5 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground" />
					) : !hasHistory ? (
						<Trans>History is not shown for fleets of this size. Open a system to see its charts.</Trans>
					) : metric.key === "gpu" ? (
						<Trans>No GPU data reported by online systems.</Trans>
					) : (
						<Trans>Waiting for enough records to display</Trans>
					)}
				</div>
			</div>
		)
	}

	const tickFormatter = (value: number) => {
		if (metric.isRate) {
			const { value: v, unit } = formatBytes(value, true, unitNet, false)
			return `${decimalString(v, v >= 10 ? 0 : 1)} ${unit}`
		}
		return `${value}%`
	}

	return (
		<div className="h-56">
			<ChartContainer className="h-full w-full">
				<AreaChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} accessibilityLayer>
					<defs>
						<linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stopColor={metric.color} stopOpacity={0.22} />
							<stop offset="100%" stopColor={metric.color} stopOpacity={0.01} />
						</linearGradient>
					</defs>
					<CartesianGrid vertical={false} />
					<XAxis
						dataKey="created"
						type="number"
						scale="time"
						domain={["dataMin", "dataMax"]}
						tickFormatter={(value: number) => hourWithMinutes(new Date(value).toISOString())}
						tickLine={false}
						axisLine={false}
						minTickGap={40}
						tickMargin={8}
					/>
					<YAxis
						direction="ltr"
						width={metric.isRate ? 72 : 44}
						domain={[0, "auto"]}
						allowDecimals={false}
						tickFormatter={tickFormatter}
						tickLine={false}
						axisLine={false}
						tickCount={5}
					/>
					<ChartTooltip
						cursor={{ strokeWidth: 1 }}
						animationDuration={120}
						content={({ active, payload }) => {
							const point = payload?.[0]?.payload as FleetPoint | undefined
							if (!active || !point) {
								return null
							}
							return (
								<div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-elevated">
									<div className="mb-1 text-muted-foreground">
										{formatShortDate(new Date(point.created).toISOString())}
									</div>
									<div className="flex items-center gap-2">
										<span className="h-2.5 w-1 rounded-full" style={{ background: metric.color }} />
										<span className="text-muted-foreground">{metric.label()}</span>
										<span dir="ltr" className="ms-auto ps-3 font-medium tabular-nums text-foreground">
											{format(metric, point[metric.key])}
										</span>
									</div>
								</div>
							)
						}}
					/>
					<Area
						dataKey={metric.key}
						name={metric.label()}
						type="monotoneX"
						stroke={metric.color}
						strokeWidth={2}
						fill={`url(#${gradientId})`}
						isAnimationActive={false}
						dot={false}
						activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
						connectNulls
					/>
				</AreaChart>
			</ChartContainer>
		</div>
	)
}

function TopSystems({
	metric,
	ranked,
	format,
}: {
	metric: MetricDef
	ranked: { value: number; system: SystemRecord }[]
	format: (def: MetricDef, value: number | undefined) => string
}) {
	const { colorWarn = 65, colorCrit = 90 } = useStore($userSettings, { keys: ["colorWarn", "colorCrit"] })
	const top = ranked.slice(0, 6)
	const max = metric.isRate ? Math.max(1, ...top.map((r) => r.value)) : 100

	return (
		<div className="min-w-0">
			<h3 className="mb-2.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
				<Trans>Top systems</Trans>
			</h3>
			{top.length === 0 ? (
				<p className="text-sm text-muted-foreground">
					<Trans>No data</Trans>
				</p>
			) : (
				<ol className="grid gap-2.5">
					{top.map(({ value, system }) => {
						const state = value >= colorCrit ? MeterState.Crit : value >= colorWarn ? MeterState.Warn : MeterState.Good
						return (
							<li key={system.id}>
								<Link
									href={getPagePath($router, "system", { id: system.id })}
									className="group block rounded-md outline-offset-2"
								>
									<div className="mb-1 flex items-center justify-between gap-3 text-[0.8125rem]">
										<span className="truncate font-medium group-hover:underline">{system.name}</span>
										<span dir="ltr" className="shrink-0 tabular-nums text-muted-foreground">
											{format(metric, value)}
										</span>
									</div>
									<div className="h-1.5 overflow-hidden rounded-full bg-muted">
										<div
											className={cn("h-full rounded-full", !metric.isRate && meterColors[state])}
											style={{
												width: `${Math.min(100, (value / max) * 100)}%`,
												background: metric.isRate ? metric.color : undefined,
											}}
										/>
									</div>
								</Link>
							</li>
						)
					})}
				</ol>
			)}
		</div>
	)
}
