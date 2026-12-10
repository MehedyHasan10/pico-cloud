import { plural } from "@lingui/core/macro"
import { Trans, useLingui } from "@lingui/react/macro"
import {
	AppleIcon,
	ChevronRightSquareIcon,
	ClockArrowUp,
	CpuIcon,
	GlobeIcon,
	HardDriveIcon,
	MemoryStickIcon,
	MonitorIcon,
	Settings2Icon,
} from "lucide-react"
import { useStore } from "@nanostores/react"
import { useMemo } from "react"
import ChartTimeSelect from "@/components/charts/chart-time-select"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ActionsButton } from "@/components/system-actions-button"
import {
	EthernetIcon,
	FreeBsdIcon,
	GpuIcon,
	HourglassIcon,
	ThermometerIcon,
	TuxIcon,
	WebSocketIcon,
	WindowsIcon,
} from "@/components/ui/icons"
import { StatusDot } from "@/components/ui/status"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ConnectionType, connectionTypeLabels, MeterState, Os, SystemStatus } from "@/lib/enums"
import { getSystemBandwidth } from "@/lib/health"
import { $userSettings } from "@/lib/stores"
import {
	cn,
	decimalString,
	formatBytes,
	formatTemperature,
	getHostDisplayValue,
	secondsToUptimeString,
	toFixedFloat,
} from "@/lib/utils"
import type { ChartData, SystemDetailsRecord, SystemRecord } from "@/types"

export default function InfoBar({
	system,
	chartData,
	grid,
	setGrid,
	displayMode,
	setDisplayMode,
	details,
}: {
	system: SystemRecord
	chartData: ChartData
	grid: boolean
	setGrid: (grid: boolean) => void
	displayMode: "default" | "tabs"
	setDisplayMode: (mode: "default" | "tabs") => void
	details: SystemDetailsRecord | null
}) {
	const { t } = useLingui()

	// values for system info bar - use details with fallback to system.info
	const systemInfo = useMemo(() => {
		if (!system.info) {
			return []
		}

		// Use details if available, otherwise fall back to system.info
		const hostname = details?.hostname ?? system.info.h
		const kernel = details?.kernel ?? system.info.k
		const cores = details?.cores ?? system.info.c
		const threads = details?.threads ?? system.info.t ?? 0
		const cpuModel = details?.cpu ?? system.info.m
		const sockets = details?.sockets ?? 0
		const os = details?.os ?? system.info.os ?? Os.Linux
		const osName = details?.os_name
		const arch = details?.arch
		const memory = details?.memory

		const osInfo = {
			[Os.Linux]: {
				Icon: TuxIcon,
				// show kernel in tooltip if os name is available, otherwise show the kernel
				value: osName || kernel,
				label: osName ? kernel : undefined,
			},
			[Os.Darwin]: {
				Icon: AppleIcon,
				value: osName || `macOS ${kernel}`,
			},
			[Os.Windows]: {
				Icon: WindowsIcon,
				value: osName || kernel,
				label: osName ? kernel : undefined,
			},
			[Os.FreeBSD]: {
				Icon: FreeBsdIcon,
				value: osName || kernel,
				label: osName ? kernel : undefined,
			},
		}

		const info = [
			{ value: getHostDisplayValue(system), Icon: GlobeIcon },
			{
				value: hostname,
				Icon: MonitorIcon,
				label: "Hostname",
				// hide if hostname is same as host or name
				hide: hostname === system.host || hostname === system.name,
			},
			{ value: secondsToUptimeString(system.info.u), Icon: ClockArrowUp, label: t`Uptime`, hide: !system.info.u },
			osInfo[os],
			{
				// 0 means the agent did not report a socket count
				value: sockets > 1 ? `${sockets}x ${cpuModel}` : cpuModel,
				Icon: CpuIcon,
				hide: !cpuModel,
				label: `${plural(cores, { one: "# core", other: "# cores" })} / ${plural(threads, { one: "# thread", other: "# threads" })}${arch ? ` / ${arch}` : ""}`,
			},
		] as {
			value: string | number | undefined
			label?: string
			Icon: React.ElementType
			hide?: boolean
		}[]

		if (memory) {
			const memValue = formatBytes(memory, false, undefined, false)
			info.push({
				value: `${toFixedFloat(memValue.value, memValue.value >= 10 ? 1 : 2)} ${memValue.unit}`,
				Icon: MemoryStickIcon,
				hide: !memory,
				label: t`Memory`,
			})
		}

		return info
	}, [system, details, t])

	let translatedStatus: string = system.status
	if (system.status === SystemStatus.Up) {
		translatedStatus = t({ message: "Up", comment: "Context: System is up" })
	} else if (system.status === SystemStatus.Down) {
		translatedStatus = t({ message: "Down", comment: "Context: System is down" })
	}

	const isUp = system.status === SystemStatus.Up

	return (
		<Card className="overflow-hidden">
			<div className="flex flex-col gap-4 px-4 pt-4 sm:px-5 sm:pt-5 xl:flex-row xl:items-start">
				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
						<h1 className="min-w-0 truncate text-2xl font-semibold tracking-tight sm:text-[1.6rem]">{system.name}</h1>
						<Tooltip>
							<TooltipTrigger asChild>
								<span
									className={cn(
										"inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium capitalize",
										statusBadgeStyles[system.status] ?? statusBadgeStyles.pending
									)}
								>
									<StatusDot status={system.status} pulse={isUp} />
									{translatedStatus}
								</span>
							</TooltipTrigger>
							{!!system.info.ct && (
								<TooltipContent>
									<div className="flex gap-1 items-center">
										{system.info.ct === ConnectionType.WebSocket ? (
											<WebSocketIcon className="size-4" />
										) : (
											<ChevronRightSquareIcon className="size-4" strokeWidth={2} />
										)}
										{connectionTypeLabels[system.info.ct as ConnectionType]}
									</div>
								</TooltipContent>
							)}
						</Tooltip>
					</div>
					<div className="-mx-4 mt-3 flex items-center gap-1.5 overflow-x-auto px-4 text-[0.8125rem] text-nowrap scrollbar-hide sm:-mx-5 sm:px-5 xl:mx-0 xl:flex-wrap xl:px-0">
						{systemInfo.map(({ value, label, Icon, hide }) =>
							hide || !value ? null : <InfoChip key={value} value={value} label={label} Icon={Icon} />
						)}
					</div>
				</div>
				<div className="flex items-center gap-2 xl:ms-auto">
					<ChartTimeSelect className="w-full xl:w-40" agentVersion={chartData.agentVersion} />
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button aria-label={t`View`} variant="outline" size="icon" className="hidden xl:flex">
								<Settings2Icon className="size-4 opacity-80" />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent className="min-w-38">
							<DropdownMenuLabel className="px-3.5">
								<Trans context="Layout display options">Display</Trans>
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
							<DropdownMenuRadioGroup
								className="px-1 pb-1"
								value={displayMode}
								onValueChange={(v) => setDisplayMode(v as "default" | "tabs")}
							>
								<DropdownMenuRadioItem value="default" onSelect={(e) => e.preventDefault()}>
									<Trans context="Default system layout option">Default</Trans>
								</DropdownMenuRadioItem>
								<DropdownMenuRadioItem value="tabs" onSelect={(e) => e.preventDefault()}>
									<Trans context="Tabs system layout option">Tabs</Trans>
								</DropdownMenuRadioItem>
							</DropdownMenuRadioGroup>
							<DropdownMenuSeparator />
							<DropdownMenuLabel className="px-3.5">
								<Trans>Chart width</Trans>
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
							<DropdownMenuRadioGroup
								className="px-1 pb-1"
								value={grid ? "grid" : "full"}
								onValueChange={(v) => setGrid(v === "grid")}
							>
								<DropdownMenuRadioItem value="grid" onSelect={(e) => e.preventDefault()}>
									<Trans>Grid</Trans>
								</DropdownMenuRadioItem>
								<DropdownMenuRadioItem value="full" onSelect={(e) => e.preventDefault()}>
									<Trans>Full</Trans>
								</DropdownMenuRadioItem>
							</DropdownMenuRadioGroup>
						</DropdownMenuContent>
					</DropdownMenu>
					<ActionsButton system={system} variant="outline" showAlerts />
				</div>
			</div>
			<LiveMetrics system={system} />
		</Card>
	)
}

const statusBadgeStyles: Record<string, string> = {
	[SystemStatus.Up]: "border-green-500/25 bg-green-500/10 text-green-700 dark:text-green-400",
	[SystemStatus.Down]: "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400",
	[SystemStatus.Paused]: "border-border bg-muted text-muted-foreground",
	[SystemStatus.Pending]: "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300",
}

const meterColors = {
	[MeterState.Good]: "bg-green-500",
	[MeterState.Warn]: "bg-yellow-500",
	[MeterState.Crit]: "bg-red-500",
}

/** Current readings from the latest system record, refreshed in real time */
function LiveMetrics({ system }: { system: SystemRecord }) {
	const { t } = useLingui()
	const { colorWarn = 65, colorCrit = 90, unitNet, unitTemp } = useStore($userSettings, {
		keys: ["colorWarn", "colorCrit", "unitNet", "unitTemp"],
	})
	const { info } = system
	const isUp = system.status === SystemStatus.Up

	const percent = (value: number | undefined) => (value === undefined ? undefined : `${decimalString(value, value >= 10 ? 1 : 2)}%`)
	const bandwidth = info.bb === undefined && info.b === undefined ? undefined : getSystemBandwidth(system)
	const net = bandwidth === undefined ? undefined : formatBytes(bandwidth, true, unitNet, false)
	const temp = info.dt ? formatTemperature(info.dt, unitTemp) : undefined

	const items: { key: string; label: string; Icon: React.ElementType; value?: string; pct?: number; hide?: boolean }[] =
		[
			{ key: "cpu", label: t`CPU`, Icon: CpuIcon, value: percent(info.cpu), pct: info.cpu },
			{ key: "mem", label: t`Memory`, Icon: MemoryStickIcon, value: percent(info.mp), pct: info.mp },
			{ key: "disk", label: t`Disk`, Icon: HardDriveIcon, value: percent(info.dp), pct: info.dp },
			{ key: "gpu", label: "GPU", Icon: GpuIcon, value: percent(info.g), pct: info.g, hide: info.g === undefined },
			{
				key: "net",
				label: t`Net`,
				Icon: EthernetIcon,
				value: net ? `${decimalString(net.value, net.value >= 100 ? 1 : 2)} ${net.unit}` : undefined,
				hide: net === undefined,
			},
			{
				key: "load",
				label: t({ message: "Load Avg", comment: "Short label for load average" }),
				Icon: HourglassIcon,
				value: info.la?.map((la) => decimalString(la, la >= 10 ? 1 : 2)).join(" "),
				hide: !info.la?.length,
			},
			{
				key: "temp",
				label: t({ message: "Temp", comment: "Temperature label in systems table" }),
				Icon: ThermometerIcon,
				value: temp ? `${decimalString(temp.value, temp.value >= 100 ? 1 : 2)} ${temp.unit}` : undefined,
				hide: !temp,
			},
		]

	return (
		<div className="mt-4 grid grid-cols-2 border-t sm:grid-cols-3 md:grid-cols-4 xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none">
			{items.map(({ key, label, Icon, value, pct, hide }) => {
				if (hide) return null
				const state =
					pct === undefined ? undefined : pct >= colorCrit ? MeterState.Crit : pct >= colorWarn ? MeterState.Warn : MeterState.Good
				return (
					<div key={key} className="min-w-0 border-b border-e px-4 py-3 last:border-e-0 sm:px-5 xl:border-b-0">
						<div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
							<Icon className="size-3.5 shrink-0" aria-hidden="true" />
							<span className="truncate">{label}</span>
						</div>
						<div dir="ltr" className={cn("mt-1 truncate text-base font-semibold tabular-nums rtl:text-end", !isUp && "text-muted-foreground")}>
							{isUp && value ? value : "—"}
						</div>
						{pct !== undefined && state !== undefined && (
							<div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
								<div
									className={cn("h-full rounded-full transition-[width] duration-500", isUp ? meterColors[state] : "bg-muted-foreground/30")}
									style={{ width: `${isUp ? Math.min(100, pct) : 0}%` }}
								/>
							</div>
						)}
					</div>
				)
			})}
		</div>
	)
}

/** Host / OS / hardware detail chip, with a tooltip when the value needs a label */
function InfoChip({ value, label, Icon }: { value: string | number; label?: string; Icon: React.ElementType }) {
	const content = (
		<span className="flex h-7 items-center gap-1.5 rounded-md border bg-muted/40 px-2 text-foreground/85 dark:bg-muted/30">
			<Icon className="size-3.5 shrink-0 text-muted-foreground" /> {value}
		</span>
	)
	if (!label) {
		return content
	}
	return (
		<Tooltip delayDuration={100}>
			<TooltipTrigger asChild>{content}</TooltipTrigger>
			<TooltipContent>{label}</TooltipContent>
		</Tooltip>
	)
}
