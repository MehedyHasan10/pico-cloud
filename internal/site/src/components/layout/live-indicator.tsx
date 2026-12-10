import { Trans, useLingui } from "@lingui/react/macro"
import { useEffect, useState } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { pb } from "@/lib/api"
import { $allSystemsById } from "@/lib/stores"
import { cn } from "@/lib/utils"

/** Relative "x seconds ago" text in the active locale */
function useRelativeTime(timestamp: number, now: number) {
	const { i18n } = useLingui()
	const seconds = Math.round((timestamp - now) / 1000)
	const rtf = new Intl.RelativeTimeFormat(i18n.locale, { numeric: "auto" })
	if (Math.abs(seconds) < 60) {
		return rtf.format(seconds, "second")
	}
	return rtf.format(Math.round(seconds / 60), "minute")
}

/**
 * Shows whether the realtime (SSE) connection to the hub is open and when data last arrived.
 * Polls the connection flag rather than hooking PocketBase's connect callbacks so it never
 * interferes with the subscriptions owned by the systems / alerts managers.
 */
export function LiveIndicator({ className }: { className?: string }) {
	const [connected, setConnected] = useState(() => pb.realtime.isConnected)
	const [lastUpdate, setLastUpdate] = useState(() => Date.now())
	const [now, setNow] = useState(() => Date.now())

	useEffect(() => {
		const interval = setInterval(() => {
			setConnected(pb.realtime.isConnected)
			setNow(Date.now())
		}, 2000)
		const unsubscribe = $allSystemsById.listen(() => {
			setLastUpdate(Date.now())
			setConnected(pb.realtime.isConnected)
		})
		return () => {
			clearInterval(interval)
			unsubscribe()
		}
	}, [])

	const relative = useRelativeTime(lastUpdate, Math.max(now, lastUpdate))

	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<div
					aria-live="polite"
					className={cn(
						"flex h-7 items-center gap-2 rounded-full border px-2.5 text-xs font-medium tabular-nums",
						connected
							? "border-green-500/25 bg-green-500/8 text-green-700 dark:text-green-400"
							: "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300",
						className
					)}
				>
					<span className="relative flex size-1.5" aria-hidden="true">
						{connected && <span className="absolute inset-0 rounded-full bg-green-500 animate-live-ping" />}
						<span className={cn("relative size-1.5 rounded-full", connected ? "bg-green-500" : "bg-yellow-500")} />
					</span>
					{connected ? <Trans comment="Realtime data connection is active">Live</Trans> : <Trans>Connecting…</Trans>}
				</div>
			</TooltipTrigger>
			<TooltipContent align="end">
				<div className="grid gap-0.5">
					<span className="font-medium">
						{connected ? <Trans>Receiving real-time updates</Trans> : <Trans>Waiting for real-time connection</Trans>}
					</span>
					<span className="text-xs text-muted-foreground">
						<Trans>Last update {relative}</Trans>
					</span>
				</div>
			</TooltipContent>
		</Tooltip>
	)
}
