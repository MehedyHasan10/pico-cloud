import { t } from "@lingui/core/macro"
import { CpuIcon, HardDriveIcon, MemoryStickIcon, NetworkIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { GpuIcon } from "@/components/ui/icons"
import { pb } from "@/lib/api"
import { SystemStatus } from "@/lib/enums"
import { getSystemBandwidth } from "@/lib/health"
import type { SystemRecord } from "@/types"

export type MetricKey = "cpu" | "mp" | "dp" | "gpu" | "net"

export interface MetricDef {
	key: MetricKey
	label: () => string
	icon: React.ElementType
	/** chart series color (fixed per metric so it follows the metric everywhere) */
	color: string
	/** network is a rate in bytes/s; everything else is a percentage */
	isRate?: boolean
	fromSystem: (system: SystemRecord) => number | undefined
}

export const metricDefs: MetricDef[] = [
	{ key: "cpu", label: () => t`CPU`, icon: CpuIcon, color: "var(--chart-1)", fromSystem: (s) => s.info.cpu },
	{ key: "mp", label: () => t`Memory`, icon: MemoryStickIcon, color: "var(--chart-2)", fromSystem: (s) => s.info.mp },
	{ key: "dp", label: () => t`Disk`, icon: HardDriveIcon, color: "var(--chart-3)", fromSystem: (s) => s.info.dp },
	{ key: "gpu", label: () => "GPU", icon: GpuIcon, color: "var(--chart-4)", fromSystem: (s) => s.info.g },
	{
		key: "net",
		label: () => t`Network`,
		icon: NetworkIcon,
		color: "var(--chart-5)",
		isRate: true,
		fromSystem: (s) => (s.info.bb === undefined && s.info.b === undefined ? undefined : getSystemBandwidth(s)),
	},
]

export interface MetricSnapshot {
	/** average across reporting systems (total for network) */
	value: number | undefined
	peak: { value: number; system: SystemRecord } | undefined
	/** online systems reporting this metric, sorted by value descending */
	ranked: { value: number; system: SystemRecord }[]
}

/** Current fleet-wide values for every metric, computed from the latest system records */
export function getFleetSnapshot(systems: SystemRecord[]): Record<MetricKey, MetricSnapshot> {
	const result = {} as Record<MetricKey, MetricSnapshot>
	const online = systems.filter((s) => s.status === SystemStatus.Up)
	for (const def of metricDefs) {
		const ranked: MetricSnapshot["ranked"] = []
		let sum = 0
		for (const system of online) {
			const value = def.fromSystem(system)
			if (value === undefined || Number.isNaN(value)) {
				continue
			}
			ranked.push({ value, system })
			sum += value
		}
		ranked.sort((a, b) => b.value - a.value)
		result[def.key] = {
			value: ranked.length ? (def.isRate ? sum : sum / ranked.length) : undefined,
			peak: ranked[0],
			ranked,
		}
	}
	return result
}

/** One aggregated point in the fleet history (averages for percentages, sum for network) */
export interface FleetPoint {
	created: number
	cpu?: number
	mp?: number
	dp?: number
	gpu?: number
	net?: number
}

interface StatsRow {
	system: string
	created: string
	stats: {
		cpu?: number
		mp?: number
		dp?: number
		g?: Record<string, { u?: number }>
		b?: [number, number]
		ns?: number
		nr?: number
	}
}

export interface FleetWindow {
	type: "1m" | "10m"
	/** history length in ms */
	span: number
	/** bucket width in ms */
	bucket: number
}

/**
 * Pick a history resolution that keeps the request small: one-minute records for the last hour on
 * smaller fleets, ten-minute records for the last 12 hours on larger ones, and no history at all for
 * very large fleets (the dashboard then shows current values only).
 */
export function getFleetWindow(systemCount: number): FleetWindow | null {
	if (systemCount <= 50) {
		return { type: "1m", span: 60 * 60_000, bucket: 60_000 }
	}
	if (systemCount <= 300) {
		return { type: "10m", span: 12 * 60 * 60_000, bucket: 10 * 60_000 }
	}
	return null
}

// only the stats needed for the overview, not the full (much larger) stats objects
const STATS_FIELDS = "system,created,stats.cpu,stats.mp,stats.dp,stats.g,stats.b,stats.ns,stats.nr"

const toPbDate = (ms: number) => new Date(ms).toISOString().replace("T", " ").slice(0, 19)

function aggregate(rows: Map<string, StatsRow>, fleetWindow: FleetWindow): FleetPoint[] {
	// bucket -> system -> stats (one record per system per bucket)
	const buckets = new Map<number, Map<string, StatsRow["stats"]>>()
	for (const row of rows.values()) {
		const created = new Date(row.created).getTime()
		const bucket = Math.round(created / fleetWindow.bucket) * fleetWindow.bucket
		let systems = buckets.get(bucket)
		if (!systems) {
			systems = new Map()
			buckets.set(bucket, systems)
		}
		systems.set(row.system, row.stats)
	}

	const points: FleetPoint[] = []
	const sortedKeys = [...buckets.keys()].sort((a, b) => a - b)
	for (const created of sortedKeys) {
		const systems = buckets.get(created) as Map<string, StatsRow["stats"]>
		let cpu = 0
		let mp = 0
		let dp = 0
		let gpu = 0
		let gpuCount = 0
		let net = 0
		let netCount = 0
		for (const stats of systems.values()) {
			cpu += stats.cpu ?? 0
			mp += stats.mp ?? 0
			dp += stats.dp ?? 0
			if (stats.g) {
				let max = 0
				for (const g of Object.values(stats.g)) {
					max = Math.max(max, g.u ?? 0)
				}
				gpu += max
				gpuCount++
			}
			if (stats.b) {
				net += stats.b[0] + stats.b[1]
				netCount++
			} else if (stats.ns !== undefined || stats.nr !== undefined) {
				net += ((stats.ns ?? 0) + (stats.nr ?? 0)) * 1024 * 1024
				netCount++
			}
		}
		const n = systems.size
		points.push({
			created,
			cpu: cpu / n,
			mp: mp / n,
			dp: dp / n,
			gpu: gpuCount ? gpu / gpuCount : undefined,
			net: netCount ? net : undefined,
		})
	}

	// the newest bucket is usually still filling up; drop it until it has caught up so
	// the network total doesn't appear to fall off at the right edge
	const last = sortedKeys.at(-1)
	const prev = sortedKeys.at(-2)
	if (last !== undefined && prev !== undefined) {
		const lastCount = buckets.get(last)?.size ?? 0
		const prevCount = buckets.get(prev)?.size ?? 0
		if (lastCount < prevCount) {
			points.pop()
		}
	}
	return points
}

/**
 * Fleet-wide history for the dashboard charts, built from recorded system stats.
 * Fetches once, then incrementally every minute while the tab is visible.
 */
export function useFleetHistory(systemCount: number) {
	const fleetWindow = getFleetWindow(systemCount)
	const windowKey = fleetWindow?.type
	const [points, setPoints] = useState<FleetPoint[]>([])
	const [loading, setLoading] = useState(!!fleetWindow)
	const rowsRef = useRef(new Map<string, StatsRow>())

	useEffect(() => {
		if (!fleetWindow || !systemCount) {
			setLoading(false)
			return
		}
		let cancelled = false
		let lastCreated = 0
		rowsRef.current = new Map()

		async function load() {
			if (document.hidden || !fleetWindow) {
				return
			}
			const now = Date.now()
			// re-request a little overlap so records that were written late are not missed
			const since = lastCreated ? lastCreated - fleetWindow.bucket * 2 : now - fleetWindow.span
			try {
				const records = await pb.collection<StatsRow>("system_stats").getFullList({
					filter: pb.filter("type = {:type} && created > {:since}", { type: fleetWindow.type, since: toPbDate(since) }),
					fields: STATS_FIELDS,
					sort: "created",
					batch: 1000,
					requestKey: "dashboard-fleet-history",
				})
				if (cancelled) {
					return
				}
				const rows = rowsRef.current
				for (const record of records) {
					rows.set(`${record.system}${record.created}`, record)
					lastCreated = Math.max(lastCreated, new Date(record.created).getTime())
				}
				// prune anything that has scrolled out of the fleetWindow
				const cutoff = Date.now() - fleetWindow.span
				for (const [key, row] of rows) {
					if (new Date(row.created).getTime() < cutoff) {
						rows.delete(key)
					}
				}
				setPoints(aggregate(rows, fleetWindow))
			} catch (error) {
				// auto-cancelled duplicate requests are expected
				if (!(error as { isAbort?: boolean })?.isAbort) {
					console.error("fleet history", error)
				}
			} finally {
				if (!cancelled) {
					setLoading(false)
				}
			}
		}

		load()
		const interval = setInterval(load, 60_000)
		const onVisible = () => !document.hidden && load()
		document.addEventListener("visibilitychange", onVisible)
		return () => {
			cancelled = true
			clearInterval(interval)
			document.removeEventListener("visibilitychange", onVisible)
		}
		// systemCount only matters for crossing a fleetWindow threshold
	}, [windowKey, systemCount > 0])

	return { points, loading, fleetWindow }
}
