import { Plural, Trans } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { getPagePath } from "@nanostores/router"
import { AlertOctagonIcon, BellIcon, CircleCheckIcon } from "lucide-react"
import { AlertTriggeredDesc, AlertLabel } from "@/components/active-alerts"
import { AlertBannerSheetItem } from "@/components/alert-banner-sheet"
import { $router, Link } from "@/components/router"
import { buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { $activeAlerts, alertInfo } from "@/lib/alerts"
import { $alertsPanelOpen, $allSystemsById, $direction } from "@/lib/stores"
import { cn } from "@/lib/utils"

/** Slide-over listing every triggered alert. Opened from the top bar bell and the sidebar. */
export default function ActiveAlertsPanel() {
	const open = useStore($alertsPanelOpen)
	const activeAlerts = useStore($activeAlerts)
	const systems = useStore($allSystemsById)
	const direction = useStore($direction)
	const close = () => $alertsPanelOpen.set(false)
	const alertCount = activeAlerts.length

	return (
		<Sheet open={open} onOpenChange={$alertsPanelOpen.set}>
			<SheetContent side={direction === "rtl" ? "left" : "right"} className="w-140 max-w-full! gap-0">
				<SheetHeader className="p-4 sm:p-6 pb-3 sm:pb-4 border-b">
					<SheetTitle className="flex items-center gap-2">
						<Trans>Active Alerts</Trans>
						{alertCount > 0 && (
							<span className="rounded-full bg-red-500/12 px-2 py-px text-xs font-semibold tabular-nums text-red-600 dark:text-red-400">
								{alertCount}
							</span>
						)}
					</SheetTitle>
					<SheetDescription>
						<Plural value={alertCount} one="# alert is currently triggered" other="# alerts are currently triggered" />
					</SheetDescription>
				</SheetHeader>
				<div className="flex-1 overflow-auto p-4 sm:p-6 pt-3 sm:pt-4 flex flex-col gap-2.5">
					{alertCount === 0 ? (
						<div className="m-auto grid max-w-xs justify-items-center gap-3 py-12 text-center">
							<span className="grid size-12 place-items-center rounded-full bg-green-500/10 text-green-600 dark:text-green-400">
								<CircleCheckIcon className="size-6" />
							</span>
							<p className="font-medium">
								<Trans>No active alerts</Trans>
							</p>
							<p className="text-sm text-muted-foreground">
								<Trans>All systems are within their alert thresholds.</Trans>
							</p>
						</div>
					) : (
						activeAlerts.map((alert) => {
							const info = alertInfo[alert.name as keyof typeof alertInfo]
							const system = systems[alert.system]
							return (
								<AlertBannerSheetItem
									key={alert.id}
									href={getPagePath($router, "system", { id: system?.id })}
									onClick={close}
									icon={info.icon}
									title={<AlertLabel alert={alert} systemName={system?.name} />}
									description={<AlertTriggeredDesc alert={alert} />}
								/>
							)
						})
					)}
				</div>
				<div className="grid grid-cols-2 gap-2 border-t p-4 sm:px-6">
					<Link
						href={getPagePath($router, "settings", { name: "alert-history" })}
						onClick={close}
						className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
					>
						<AlertOctagonIcon className="size-4" />
						<Trans>Alert History</Trans>
					</Link>
					<Link
						href={getPagePath($router, "settings", { name: "notifications" })}
						onClick={close}
						className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
					>
						<BellIcon className="size-4" />
						<Trans>Notifications</Trans>
					</Link>
				</div>
			</SheetContent>
		</Sheet>
	)
}
