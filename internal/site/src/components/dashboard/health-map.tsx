import { t } from "@lingui/core/macro"
import { Trans } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { getPagePath } from "@nanostores/router"
import { CircleCheckIcon } from "lucide-react"
import { memo, useMemo, useRef, useState } from "react"
import { $router, Link } from "@/components/router"
import { Card } from "@/components/ui/card"
import { getPeakUsage, getSystemHealth, Health, healthColors, healthOrder } from "@/lib/health"
import { $userSettings } from "@/lib/stores"
import { cn, decimalString } from "@/lib/utils"
import type { SystemRecord } from "@/types"

export const healthLabels: Record<Health, () => string> = {
	[Health.Healthy]: () => t`Healthy`,
	[Health.Warning]: () => t({ message: "Warning", comment: "System health: usage above the warning threshold" }),
	[Health.Critical]: () => t({ message: "Critical", comment: "System health: usage above the critical threshold" }),
	[Health.Offline]: () => t`Offline`,
	[Health.Paused]: () => t`Paused`,
	[Health.Pending]: () => t`Pending`,
}

/** One tile per system, colored by health, with a legend that always names each state */
export const HealthMap = memo(function HealthMap({ systems }: { systems: SystemRecord[] }) {
	const { colorWarn = 65, colorCrit = 90 } = useStore($userSettings, { keys: ["colorWarn", "colorCrit"] })
	const containerRef = useRef<HTMLDivElement>(null)
	const [hovered, setHovered] = useState<{ system: SystemRecord; health: Health; x: number; y: number } | null>(null)

	const { tiles, counts } = useMemo(() => {
		const counts = Object.fromEntries(healthOrder.map((h) => [h, 0])) as Record<Health, number>
		const tiles = systems.map((system) => {
			const health = getSystemHealth(system, colorWarn, colorCrit)
			counts[health]++
			return { system, health }
		})
		// most urgent first so problems are easy to spot
		tiles.sort(
			(a, b) =>
				healthOrder.indexOf(a.health) - healthOrder.indexOf(b.health) || a.system.name.localeCompare(b.system.name)
		)
		return { tiles, counts }
	}, [systems, colorWarn, colorCrit])

	const total = systems.length
	const tileSize = total <= 24 ? "2.25rem" : total <= 120 ? "1.5rem" : "1rem"

	const show = (el: HTMLElement, system: SystemRecord, health: Health) => {
		const box = containerRef.current?.getBoundingClientRect()
		const rect = el.getBoundingClientRect()
		if (!box) return
		setHovered({ system, health, x: rect.left - box.left + rect.width / 2, y: rect.top - box.top })
	}

	return (
		<Card className="flex min-w-0 flex-col p-4 sm:p-5">
			<div>
				<h2 className="font-semibold tracking-tight">
					<Trans>Fleet Health</Trans>
				</h2>
				<p className="text-sm text-muted-foreground">
					<Trans>Based on status and usage thresholds</Trans>
				</p>
			</div>

			{/* proportion bar */}
			{total > 0 && (
				<div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
					{healthOrder.map((health) =>
						counts[health] ? (
							<span
								key={health}
								className={cn("h-full first:rounded-s-full last:rounded-e-full", healthColors[health])}
								style={{ flexGrow: counts[health] }}
							/>
						) : null
					)}
				</div>
			)}

			<ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[0.8125rem]">
				{healthOrder.map((health) => {
					if (health === Health.Pending && !counts[health]) return null
					return (
						<li key={health} className="flex items-center gap-2">
							<span className={cn("size-2 shrink-0 rounded-full", healthColors[health])} aria-hidden="true" />
							<span className="text-muted-foreground">{healthLabels[health]()}</span>
							<span className="ms-auto font-medium tabular-nums">{counts[health]}</span>
						</li>
					)
				})}
			</ul>

			<div ref={containerRef} className="relative mt-4 border-t pt-4">
				<ul
					className="grid gap-1"
					style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${tileSize}, 1fr))` }}
					onMouseLeave={() => setHovered(null)}
				>
					{tiles.map(({ system, health }) => (
						<li key={system.id} className="aspect-square">
							<Link
								href={getPagePath($router, "system", { id: system.id })}
								aria-label={`${system.name}: ${healthLabels[health]()}`}
								onMouseEnter={(e) => show(e.currentTarget, system, health)}
								onFocus={(e) => show(e.currentTarget, system, health)}
								onBlur={() => setHovered(null)}
								className={cn(
									"block size-full rounded-[0.3rem] transition-[transform,opacity] duration-100 hover:scale-110 focus-visible:scale-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
									healthColors[health],
									health === Health.Paused && "opacity-70"
								)}
							/>
						</li>
					))}
				</ul>
				{hovered && <HealthTooltip {...hovered} />}
			</div>

			<NeedsAttention tiles={tiles} />
		</Card>
	)
})

const attentionStates = new Set([Health.Offline, Health.Critical, Health.Warning])

/** Short list of the systems that are down or over a usage threshold, most urgent first */
function NeedsAttention({ tiles }: { tiles: { system: SystemRecord; health: Health }[] }) {
	const flagged = tiles.filter((tile) => attentionStates.has(tile.health))
	const shown = flagged.slice(0, 5)
	return (
		<div className="mt-4 border-t pt-4">
			<h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
				<Trans>Needs attention</Trans>
			</h3>
			{flagged.length === 0 ? (
				<p className="flex items-center gap-2 text-sm text-muted-foreground">
					<CircleCheckIcon className="size-4 text-green-600 dark:text-green-400" aria-hidden="true" />
					<Trans>All online systems are within thresholds.</Trans>
				</p>
			) : (
				<ul className="grid gap-1">
					{shown.map(({ system, health }) => {
						const peak = health === Health.Offline ? undefined : getPeakUsage(system)
						return (
							<li key={system.id}>
								<Link
									href={getPagePath($router, "system", { id: system.id })}
									className="-mx-2 flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[0.8125rem] transition-colors hover:bg-accent"
								>
									<span className={cn("size-2 shrink-0 rounded-full", healthColors[health])} aria-hidden="true" />
									<span className="min-w-0 flex-1 truncate font-medium">{system.name}</span>
									<span className="shrink-0 text-muted-foreground">
										{healthLabels[health]()}
										{peak !== undefined && <span className="tabular-nums"> · {decimalString(peak, 0)}%</span>}
									</span>
								</Link>
							</li>
						)
					})}
					{flagged.length > shown.length && (
						<li className="px-0.5 pt-1 text-xs text-muted-foreground tabular-nums">+{flagged.length - shown.length}</li>
					)}
				</ul>
			)}
		</div>
	)
}

function HealthTooltip({ system, health, x, y }: { system: SystemRecord; health: Health; x: number; y: number }) {
	const { cpu, mp, dp } = system.info ?? {}
	const online = health !== Health.Offline && health !== Health.Paused && health !== Health.Pending
	return (
		<div
			role="tooltip"
			className="pointer-events-none absolute z-20 w-max max-w-56 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-3 py-2 text-xs shadow-elevated animate-in fade-in-0 zoom-in-95 duration-100"
			style={{ left: x, top: y - 6 }}
		>
			<div className="flex items-center gap-2 font-medium">
				<span className={cn("size-2 rounded-full", healthColors[health])} />
				<span className="truncate">{system.name}</span>
			</div>
			<div className="mt-0.5 text-muted-foreground">{healthLabels[health]()}</div>
			{online && (
				<div className="mt-1.5 grid grid-cols-3 gap-3 tabular-nums">
					<Stat label="CPU" value={cpu} />
					<Stat label={t`Memory`} value={mp} />
					<Stat label={t`Disk`} value={dp} />
				</div>
			)}
		</div>
	)
}

function Stat({ label, value }: { label: string; value?: number }) {
	return (
		<div className="grid">
			<span className="text-[0.6875rem] text-muted-foreground">{label}</span>
			<span className="font-medium">{value === undefined ? "—" : `${decimalString(value, value >= 10 ? 0 : 1)}%`}</span>
		</div>
	)
}
