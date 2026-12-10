import { SystemStatus } from "@/lib/enums"
import type { SystemRecord } from "@/types"

/** Overall health of a system, derived from its status and resource usage thresholds */
export enum Health {
	Healthy = "healthy",
	Warning = "warning",
	Critical = "critical",
	Offline = "offline",
	Paused = "paused",
	Pending = "pending",
}

/** Display order for health groups, most urgent first */
export const healthOrder = [
	Health.Offline,
	Health.Critical,
	Health.Warning,
	Health.Healthy,
	Health.Pending,
	Health.Paused,
] as const

/** Background color class for each health state (paired with a text label wherever it is shown) */
export const healthColors: Record<Health, string> = {
	[Health.Healthy]: "bg-green-500",
	[Health.Warning]: "bg-yellow-500",
	[Health.Critical]: "bg-orange-500",
	[Health.Offline]: "bg-red-500",
	[Health.Paused]: "bg-muted-foreground/35",
	[Health.Pending]: "bg-sky-500",
}

/** Highest utilization percentage across CPU, memory, disk and GPU */
export function getPeakUsage(system: SystemRecord): number {
	const { cpu = 0, mp = 0, dp = 0, g = 0, efs } = system.info ?? {}
	let peak = Math.max(cpu, mp, dp, g)
	if (efs) {
		for (const pct of Object.values(efs)) {
			peak = Math.max(peak, pct)
		}
	}
	return peak
}

/** Classify a system using the user's warning / critical meter thresholds */
export function getSystemHealth(system: SystemRecord, warn = 65, crit = 90): Health {
	switch (system.status) {
		case SystemStatus.Down:
			return Health.Offline
		case SystemStatus.Paused:
			return Health.Paused
		case SystemStatus.Pending:
			return Health.Pending
	}
	const peak = getPeakUsage(system)
	if (peak >= crit) {
		return Health.Critical
	}
	if (peak >= warn) {
		return Health.Warning
	}
	return Health.Healthy
}

/** Current network throughput in bytes per second (older agents only report MB/s) */
export function getSystemBandwidth(system: SystemRecord): number {
	const { bb, b } = system.info ?? {}
	if (bb !== undefined) {
		return bb
	}
	return (b ?? 0) * 1024 * 1024
}
