import { Plural, Trans, useLingui } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { getPagePath } from "@nanostores/router"
import { ServerIcon, ServerOffIcon, ShieldAlertIcon, WifiIcon } from "lucide-react"
import { memo, type ReactNode } from "react"
import { $router, Link } from "@/components/router"
import { $activeAlerts } from "@/lib/alerts"
import { SystemStatus } from "@/lib/enums"
import { $alertsPanelOpen, $statusFilterRequest } from "@/lib/stores"
import { cn } from "@/lib/utils"
import type { SystemRecord } from "@/types"

type Tone = "neutral" | "good" | "bad" | "warn"

const toneStyles: Record<Tone, string> = {
	neutral: "bg-muted text-foreground/80",
	good: "bg-green-500/12 text-green-700 dark:text-green-400",
	bad: "bg-red-500/12 text-red-600 dark:text-red-400",
	warn: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
}

function requestFilter(status: "all" | SystemRecord["status"]) {
	$statusFilterRequest.set({ status, at: Date.now() })
}

function StatCard({
	label,
	value,
	icon: Icon,
	tone,
	footer,
	onClick,
	actionLabel,
	index,
}: {
	label: ReactNode
	value: ReactNode
	icon: React.ElementType
	tone: Tone
	footer: ReactNode
	onClick?: () => void
	actionLabel?: string
	index: number
}) {
	return (
		<div
			className="group relative rounded-xl border bg-card p-4 shadow-card transition-[border-color,box-shadow] duration-150 animate-enter has-[button:hover]:border-input has-[button:hover]:shadow-elevated sm:p-5"
			style={{ animationDelay: `${index * 40}ms` }}
		>
			<div className="flex items-start justify-between gap-3">
				<p className="text-sm font-medium text-muted-foreground">{label}</p>
				<span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", toneStyles[tone])}>
					<Icon className="size-4" aria-hidden="true" />
				</span>
			</div>
			<p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
			<div className="mt-2 min-h-5 truncate text-xs text-muted-foreground">{footer}</div>
			{onClick && (
				<button
					type="button"
					onClick={onClick}
					aria-label={actionLabel}
					className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				/>
			)}
		</div>
	)
}

/** Headline counts: total, online, offline and alerting */
export const StatCards = memo(function StatCards({ systems }: { systems: SystemRecord[] }) {
	const { t } = useLingui()
	const activeAlerts = useStore($activeAlerts)

	let up = 0
	let down = 0
	let paused = 0
	let pending = 0
	const downSystems: SystemRecord[] = []
	for (const system of systems) {
		if (system.status === SystemStatus.Up) up++
		else if (system.status === SystemStatus.Down) {
			down++
			downSystems.push(system)
		} else if (system.status === SystemStatus.Paused) paused++
		else pending++
	}
	const total = systems.length
	const monitored = total - paused
	const availability = monitored ? Math.round((up / monitored) * 1000) / 10 : 0
	const alertCount = activeAlerts.length
	const systemCount = new Set(activeAlerts.map((a) => a.system)).size

	return (
		<div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
			<StatCard
				index={0}
				label={<Trans>Total Systems</Trans>}
				value={total}
				icon={ServerIcon}
				tone="neutral"
				onClick={() => requestFilter("all")}
				actionLabel={t`Show all systems`}
				footer={
					<span className="flex items-center gap-1.5">
						{paused > 0 && (
							<span>
								{paused} <Trans>Paused</Trans>
							</span>
						)}
						{paused > 0 && pending > 0 && <span aria-hidden="true">·</span>}
						{pending > 0 && (
							<span>
								{pending} <Trans>Pending</Trans>
							</span>
						)}
						{paused === 0 && pending === 0 && <Trans>All systems monitored</Trans>}
					</span>
				}
			/>
			<StatCard
				index={1}
				label={<Trans>Online</Trans>}
				value={up}
				icon={WifiIcon}
				tone={up > 0 ? "good" : "neutral"}
				onClick={() => requestFilter(SystemStatus.Up)}
				actionLabel={t`Show online systems`}
				footer={
					monitored > 0 ? (
						<span>
							<span className="font-medium tabular-nums text-foreground/80">{availability}%</span>{" "}
							<Trans>availability</Trans>
						</span>
					) : null
				}
			/>
			<StatCard
				index={2}
				label={<Trans>Offline</Trans>}
				value={down}
				icon={ServerOffIcon}
				tone={down > 0 ? "bad" : "neutral"}
				onClick={() => requestFilter(SystemStatus.Down)}
				actionLabel={t`Show offline systems`}
				footer={
					down === 0 ? (
						<Trans>All systems reachable</Trans>
					) : (
						<span className="relative z-10 flex min-w-0 items-center gap-1">
							{downSystems.slice(0, 3).map((system, i) => (
								<span key={system.id} className="flex min-w-0 items-center gap-1">
									{i > 0 && <span aria-hidden="true">·</span>}
									<Link
										href={getPagePath($router, "system", { id: system.id })}
										className="truncate text-red-600 hover:underline dark:text-red-400"
									>
										{system.name}
									</Link>
								</span>
							))}
							{down > 3 && <span className="shrink-0">+{down - 3}</span>}
						</span>
					)
				}
			/>
			<StatCard
				index={3}
				label={<Trans>Active Alerts</Trans>}
				value={alertCount}
				icon={ShieldAlertIcon}
				tone={alertCount > 0 ? "warn" : "neutral"}
				onClick={() => $alertsPanelOpen.set(true)}
				actionLabel={t`View alerts`}
				footer={
					alertCount > 0 ? (
						<Plural value={systemCount} one="Across # system" other="Across # systems" />
					) : (
						<Trans>No active alerts</Trans>
					)
				}
			/>
		</div>
	)
})
