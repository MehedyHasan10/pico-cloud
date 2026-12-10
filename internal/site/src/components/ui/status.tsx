import type { ClassValue } from "clsx"
import { SystemStatus } from "@/lib/enums"
import { cn } from "@/lib/utils"
import type { SystemRecord } from "@/types"

/** Dot color for each system status */
export const statusDotColors: Record<SystemRecord["status"], string> = {
	[SystemStatus.Up]: "bg-green-500",
	[SystemStatus.Down]: "bg-red-500",
	[SystemStatus.Paused]: "bg-muted-foreground/40",
	[SystemStatus.Pending]: "bg-yellow-500",
}

/** Small status dot. `pulse` adds a soft ping ring, used for live / up states. */
export function StatusDot({
	status,
	pulse = false,
	className,
}: {
	status: SystemRecord["status"]
	pulse?: boolean
	className?: ClassValue
}) {
	const color = statusDotColors[status] ?? statusDotColors[SystemStatus.Pending]
	return (
		<span className={cn("relative inline-flex size-2 shrink-0", className)} aria-hidden="true">
			{pulse && <span className={cn("absolute inset-0 rounded-full opacity-60 animate-live-ping", color)} />}
			<span className={cn("relative inline-flex size-full rounded-full", color)} />
		</span>
	)
}
