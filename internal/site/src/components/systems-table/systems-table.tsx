import { useLingui as useLinguiContext } from "@lingui/react"
import { Trans, useLingui } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { subscribeKeys } from "nanostores"
import { getPagePath } from "@nanostores/router"
import {
	type ColumnDef,
	type ColumnFiltersState,
	flexRender,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type Row,
	type SortingState,
	type Table as TableType,
	useReactTable,
	type VisibilityState,
} from "@tanstack/react-table"
import {
	ArrowDownIcon,
	ArrowUpDownIcon,
	ArrowUpIcon,
	EyeIcon,
	LayoutGridIcon,
	LayoutListIcon,
	LoaderCircleIcon,
	SearchIcon,
	Settings2Icon,
	XIcon,
} from "lucide-react"
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DataTablePagination, usePagination } from "@/components/ui/data-table-pagination"
import { Input } from "@/components/ui/input"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SystemStatus } from "@/lib/enums"
import { queueUserSettings } from "@/lib/api"
import {
	$downSystems,
	$pausedSystems,
	$statusFilterRequest,
	$systems,
	$systemsLoaded,
	$upSystems,
	$userSettings,
} from "@/lib/stores"
import { cn, getHostDisplayValue, runOnce } from "@/lib/utils"
import type { SystemRecord } from "@/types"
import AlertButton from "../alerts/alert-button"
import { $router, Link } from "../router"
import { Card, CardDescription, CardHeader, CardTitle } from "../ui/card"
import { StatusDot } from "../ui/status"
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip"
import { ActionsButton } from "../system-actions-button"
import { SystemsTableColumns } from "./systems-table-columns"

type ViewMode = "table" | "grid"
type StatusFilter = "all" | SystemRecord["status"]

const preloadSystemDetail = runOnce(() => import("@/components/routes/system.tsx"))

export default function SystemsTable() {
	const data = useStore($systems)
	const systemsLoaded = useStore($systemsLoaded)
	const downSystems = $downSystems.get()
	const upSystems = $upSystems.get()
	const pausedSystems = $pausedSystems.get()
	const { i18n, t } = useLingui()
	const [filter, setFilter] = useState<string>("")
	const [statusFilter, setStatusFilter] = useState<StatusFilter>(
		() =>
			$userSettings.get().statusFilter ??
			(JSON.parse(localStorage.getItem("besz-statusFilter") || "null") as StatusFilter | null) ??
			"all"
	)
	const [sorting, setSorting] = useState<SortingState>(
		() =>
			$userSettings.get().sortMode ??
			JSON.parse(sessionStorage.getItem("besz-sortMode") || "null") ?? [{ id: "system", desc: false }]
	)
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
	const { pagination, onPaginationChange, resetPageIndex } = usePagination()
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
		() => $userSettings.get().cols ?? JSON.parse(localStorage.getItem("besz-cols") || "{}")
	)

	// Apply settings from server once they load (handles incognito / new devices)
	const applied = useRef(new Set<string>())
	useEffect(() => {
		return subscribeKeys($userSettings, ["cols", "statusFilter", "viewMode", "sortMode"], (vals) => {
			if (!applied.current.has("cols") && vals.cols !== undefined) {
				applied.current.add("cols")
				setColumnVisibility(vals.cols)
			}
			if (!applied.current.has("statusFilter") && vals.statusFilter !== undefined) {
				applied.current.add("statusFilter")
				setStatusFilter(vals.statusFilter)
			}
			if (!applied.current.has("viewMode") && vals.viewMode !== undefined) {
				applied.current.add("viewMode")
				setViewMode(vals.viewMode)
			}
			if (!applied.current.has("sortMode") && vals.sortMode !== undefined) {
				applied.current.add("sortMode")
				setSorting(vals.sortMode)
			}
		})
	}, [])

	const handleColumnVisibilityChange = useCallback(
		(updater: VisibilityState | ((prev: VisibilityState) => VisibilityState)) => {
			setColumnVisibility((prev) => {
				const next = typeof updater === "function" ? updater(prev) : updater
				localStorage.setItem("besz-cols", JSON.stringify(next))
				$userSettings.setKey("cols", next)
				queueUserSettings({ cols: next })
				return next
			})
		},
		[]
	)

	const handleStatusFilterChange = useCallback(
		(value: string) => {
			const next = value as StatusFilter
			setStatusFilter(next)
			resetPageIndex()
			localStorage.setItem("besz-statusFilter", JSON.stringify(next))
			$userSettings.setKey("statusFilter", next)
			queueUserSettings({ statusFilter: next })
		},
		[resetPageIndex]
	)

	const handleViewModeChange = useCallback((view: string) => {
		const next = view as ViewMode
		setViewMode(next)
		localStorage.setItem("besz-viewMode", JSON.stringify(next))
		$userSettings.setKey("viewMode", next)
		queueUserSettings({ viewMode: next })
	}, [])

	const handleSortingChange = useCallback(
		(updater: SortingState | ((prev: SortingState) => SortingState)) => {
			setSorting((prev) => {
				const next = typeof updater === "function" ? updater(prev) : updater
				sessionStorage.setItem("besz-sortMode", JSON.stringify(next))
				$userSettings.setKey("sortMode", next)
				queueUserSettings({ sortMode: next })
				return next
			})
			resetPageIndex()
		},
		[resetPageIndex]
	)

	const locale = i18n.locale
	const cardRef = useRef<HTMLDivElement>(null)

	// stat cards on the dashboard can ask the list to show a given status
	useEffect(
		() =>
			$statusFilterRequest.listen((request) => {
				if (!request) return
				handleStatusFilterChange(request.status)
				cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
			}),
		[handleStatusFilterChange]
	)

	// Filter data based on status filter
	const filteredData = useMemo(() => {
		if (statusFilter === "all") {
			return data
		}
		if (statusFilter === SystemStatus.Up) {
			return Object.values(upSystems) ?? []
		}
		if (statusFilter === SystemStatus.Down) {
			return Object.values(downSystems) ?? []
		}
		return Object.values(pausedSystems) ?? []
	}, [data, statusFilter])

	const [viewMode, setViewMode] = useState<ViewMode>(
		() =>
			$userSettings.get().viewMode ??
			(JSON.parse(localStorage.getItem("besz-viewMode") || "null") as ViewMode | null) ??
			// show grid view on mobile if there are less than 200 systems (looks better but table is more efficient)
			(window.innerWidth < 1024 && filteredData.length < 200 ? "grid" : "table")
	)

	useEffect(() => {
		if (filter !== undefined) {
			table.getColumn("system")?.setFilterValue(filter)
			resetPageIndex()
		}
	}, [filter])

	const columnDefs = useMemo(() => SystemsTableColumns(viewMode), [viewMode])

	const table = useReactTable({
		data: filteredData,
		columns: columnDefs,
		getCoreRowModel: getCoreRowModel(),
		onSortingChange: handleSortingChange,
		getSortedRowModel: getSortedRowModel(),
		onColumnFiltersChange: setColumnFilters,
		getFilteredRowModel: getFilteredRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		autoResetPageIndex: false,
		onPaginationChange,
		onColumnVisibilityChange: handleColumnVisibilityChange,
		state: {
			sorting,
			columnFilters,
			columnVisibility,
			pagination,
		},
		defaultColumn: {
			invertSorting: true,
			sortUndefined: "last",
			minSize: 0,
			size: 900,
			maxSize: 900,
		},
	})

	const rows = table.getRowModel().rows
	const columns = table.getAllColumns()
	const visibleColumns = table.getVisibleLeafColumns()

	const [upSystemsLength, downSystemsLength, pausedSystemsLength] = useMemo(() => {
		return [Object.values(upSystems).length, Object.values(downSystems).length, Object.values(pausedSystems).length]
	}, [upSystems, downSystems, pausedSystems])

	const CardHead = useMemo(() => {
		const statusOptions = [
			{ value: "all", label: <Trans>All</Trans>, count: data.length, dot: undefined },
			{ value: SystemStatus.Up, label: <Trans>Up</Trans>, count: upSystemsLength, dot: SystemStatus.Up },
			{ value: SystemStatus.Down, label: <Trans>Down</Trans>, count: downSystemsLength, dot: SystemStatus.Down },
			{ value: SystemStatus.Paused, label: <Trans>Paused</Trans>, count: pausedSystemsLength, dot: SystemStatus.Paused },
		] as const
		const viewModes = [
			{ mode: "table", Icon: LayoutListIcon, label: t`Table` },
			{ mode: "grid", Icon: LayoutGridIcon, label: t`Grid` },
		] as const
		return (
			<CardHeader className="gap-4 p-0 mb-4">
				<div className="px-1">
					<CardTitle>
						<Trans>All Systems</Trans>
					</CardTitle>
					<CardDescription className="mt-1 flex">
						<Trans>Click on a system to view more information.</Trans>
					</CardDescription>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<div className="relative min-w-0 flex-1 basis-52 md:max-w-80">
						<SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							placeholder={t`Filter...`}
							aria-label={t`Filter...`}
							onChange={(e) => setFilter(e.target.value)}
							value={filter}
							className="ps-9 pe-9 w-full"
						/>
						{filter && (
							<Button
								type="button"
								variant="ghost"
								size="icon"
								aria-label={t`Clear`}
								className="absolute end-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
								onClick={() => setFilter("")}
							>
								<XIcon className="h-4 w-4" />
							</Button>
						)}
					</div>

					{/* status filter */}
					<fieldset className="order-last flex h-9 w-full min-w-0 items-center gap-0.5 overflow-x-auto rounded-lg border bg-muted/60 p-0.5 scrollbar-hide sm:order-none sm:w-auto">
						<legend className="sr-only">
							<Trans>Status</Trans>
						</legend>
						{statusOptions.map((option) => {
							const checked = statusFilter === option.value
							return (
								<button
									key={option.value}
									type="button"
									aria-pressed={checked}
									onClick={() => handleStatusFilterChange(option.value)}
									className={cn(
										"flex h-full flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[0.8125rem] font-medium text-muted-foreground transition-colors sm:flex-none",
										"hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
										checked && "bg-card text-foreground shadow-xs dark:bg-accent"
									)}
								>
									{option.dot && <StatusDot status={option.dot} />}
									{option.label}
									<span className="tabular-nums text-muted-foreground">{option.count}</span>
								</button>
							)
						})}
					</fieldset>

					<div className="ms-auto flex items-center gap-2">
						{/* view switcher */}
						<fieldset className="flex h-9 items-center gap-0.5 rounded-lg border bg-muted/60 p-0.5">
							<legend className="sr-only">
								<Trans>Layout</Trans>
							</legend>
							{viewModes.map(({ mode, Icon, label }) => (
								<button
									key={mode}
									type="button"
									aria-pressed={viewMode === mode}
									aria-label={label}
									title={label}
									onClick={() => handleViewModeChange(mode)}
									className={cn(
										"grid h-full w-8 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
										viewMode === mode && "bg-card text-foreground shadow-xs dark:bg-accent"
									)}
								>
									<Icon className="size-4" />
								</button>
							))}
						</fieldset>

						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button aria-label={t`View`} variant="outline" size="icon">
									<Settings2Icon className="size-4 opacity-80" />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="h-72 md:h-auto min-w-48 md:min-w-auto overflow-y-auto">
								<div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-s md:divide-y-0">
									<div>
										<DropdownMenuLabel className="pt-2 px-3.5 flex items-center gap-2">
											<ArrowUpDownIcon className="size-4" />
											<Trans>Sort By</Trans>
										</DropdownMenuLabel>
										<DropdownMenuSeparator />
										<div className="px-1 pb-1">
											{columns.map((column) => {
												if (!column.getCanSort()) return null
												let Icon = <span className="w-6"></span>
												// if current sort column, show sort direction
												if (sorting[0]?.id === column.id) {
													if (sorting[0]?.desc) {
														Icon = <ArrowUpIcon className="me-2 size-4" />
													} else {
														Icon = <ArrowDownIcon className="me-2 size-4" />
													}
												}
												return (
													<DropdownMenuItem
														onSelect={(e) => {
															e.preventDefault()
															handleSortingChange([
																{ id: column.id, desc: sorting[0]?.id === column.id && !sorting[0]?.desc },
															])
														}}
														key={column.id}
													>
														{Icon}
														{/* @ts-ignore */}
														{column.columnDef.name()}
													</DropdownMenuItem>
												)
											})}
										</div>
									</div>

									<div>
										<DropdownMenuLabel className="pt-2 px-3.5 flex items-center gap-2">
											<EyeIcon className="size-4" />
											<Trans>Visible Fields</Trans>
										</DropdownMenuLabel>
										<DropdownMenuSeparator />
										<div className="px-1.5 pb-1">
											{columns
												.filter((column) => column.getCanHide())
												.map((column) => {
													return (
														<DropdownMenuCheckboxItem
															key={column.id}
															onSelect={(e) => e.preventDefault()}
															checked={column.getIsVisible()}
															onCheckedChange={(value) => column.toggleVisibility(!!value)}
														>
															{/* @ts-ignore */}
															{column.columnDef.name()}
														</DropdownMenuCheckboxItem>
													)
												})}
										</div>
									</div>
								</div>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>
			</CardHeader>
		)
	}, [
		visibleColumns.length,
		sorting,
		viewMode,
		locale,
		statusFilter,
		upSystemsLength,
		downSystemsLength,
		pausedSystemsLength,
		filter,
		data.length,
	])

	return (
		<Card ref={cardRef} id="all-systems" className="w-full scroll-mt-20 px-3 py-4 sm:p-5">
			{CardHead}
			{viewMode === "table" ? (
				// table layout
				<div className="rounded-md">
					<AllSystemsTable table={table} rows={rows} colLength={visibleColumns.length} isLoading={!systemsLoaded} />
				</div>
			) : (
				// grid layout
				<div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
					{rows?.length ? (
						rows.map((row) => {
							return <SystemCard key={row.original.id} row={row} table={table} colLength={visibleColumns.length} />
						})
					) : (
						<div className="col-span-full text-center py-8">
							{systemsLoaded ? (
								<Trans>No systems found.</Trans>
							) : (
								<LoaderCircleIcon className="animate-spin size-10 opacity-60 mx-auto" />
							)}
						</div>
					)}
				</div>
			)}
			<DataTablePagination table={table} showSelected={false} />
		</Card>
	)
}

const AllSystemsTable = memo(
	({
		table,
		rows,
		colLength,
		isLoading,
	}: {
		table: TableType<SystemRecord>
		rows: Row<SystemRecord>[]
		colLength: number
		isLoading: boolean
	}) => {
		// based on all filtered rows rather than the current page, so every page uses the same height
		const rowHeight = table.getPrePaginationRowModel().rows.length > 10 ? 56 : 60
		return (
			<div className="max-w-full relative overflow-auto border rounded-lg">
				<table className="text-sm w-full h-full">
					<SystemsTableHead table={table} />
					<TableBody onMouseEnter={preloadSystemDetail}>
						{rows.length ? (
							rows.map((row) => <SystemTableRow key={row.id} row={row} rowHeight={rowHeight} colLength={colLength} />)
						) : (
							<TableRow>
								<TableCell colSpan={colLength} className="h-37 text-center pointer-events-none">
									{isLoading ? (
										<LoaderCircleIcon className="animate-spin size-10 opacity-60 mx-auto" />
									) : (
										<Trans>No systems found.</Trans>
									)}
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</table>
			</div>
		)
	}
)

function SystemsTableHead({ table }: { table: TableType<SystemRecord> }) {
	useLinguiContext()
	return (
		<TableHeader className="sticky top-0 z-50 w-full border-b">
			{table.getHeaderGroups().map((headerGroup) => (
				<tr key={headerGroup.id}>
					{headerGroup.headers.map((header) => {
						return (
							<TableHead className="h-10 px-1.5" key={header.id}>
								{flexRender(header.column.columnDef.header, header.getContext())}
							</TableHead>
						)
					})}
				</tr>
			))}
		</TableHeader>
	)
}

const SystemTableRow = memo(
	({ row, rowHeight, colLength }: { row: Row<SystemRecord>; rowHeight: number; colLength: number }) => {
		const system = row.original
		const { t } = useLingui()
		return useMemo(() => {
			return (
				<TableRow
					// data-state={row.getIsSelected() && "selected"}
					className={cn("cursor-pointer transition-opacity relative safari:transform-3d", {
						"opacity-50": system.status === SystemStatus.Paused,
					})}
				>
					{row.getVisibleCells().map((cell) => (
						<TableCell
							key={cell.id}
							style={{
								width: cell.column.getSize(),
								height: rowHeight,
							}}
							className="py-0 ps-4.5"
						>
							{flexRender(cell.column.columnDef.cell, cell.getContext())}
						</TableCell>
					))}
				</TableRow>
			)
		}, [system, system.status, colLength, rowHeight, t])
	}
)

/** columns shown as meters at the top of a grid card */
const meterColumnIds = new Set(["cpu", "memory", "disk", "gpu"])

const SystemCard = memo(
	({ row, table, colLength }: { row: Row<SystemRecord>; table: TableType<SystemRecord>; colLength: number }) => {
		const system = row.original
		const { t } = useLingui()

		return useMemo(() => {
			const cells = row.getAllCells()
			const visibleColumns = table
				.getAllColumns()
				.filter((column) => column.getIsVisible() && column.id !== "system" && column.id !== "actions")
			const meterColumns = visibleColumns.filter((column) => meterColumnIds.has(column.id))
			const detailColumns = visibleColumns.filter((column) => !meterColumnIds.has(column.id))

			const renderCell = (columnId: string) => {
				const cell = cells.find((c) => c.column.id === columnId)
				return cell ? flexRender(cell.column.columnDef.cell, cell.getContext()) : null
			}
			const hasValue = (columnId: string) => {
				const value = cells.find((c) => c.column.id === columnId)?.getValue()
				// skip empty readings (e.g. no agent version yet, or a zero load sum / temperature)
				if (value === undefined || value === null || value === "") return false
				return !((columnId === "temp" || columnId === "loadAverage") && !value)
			}

			return (
				<Card
					onMouseEnter={preloadSystemDetail}
					className={cn(
						"group relative flex flex-col overflow-hidden transition-[border-color,box-shadow] duration-150 hover:border-input hover:shadow-elevated",
						{
							"opacity-60": system.status === SystemStatus.Paused,
						}
					)}
				>
					<div className="flex items-center gap-2.5 px-4 pt-3.5 pb-3">
						<StatusDot status={system.status} pulse={system.status === SystemStatus.Up} />
						<div className="min-w-0 flex-1">
							<h3 className="truncate text-sm font-semibold leading-tight">{system.name}</h3>
							<p className="mt-0.5 truncate text-xs text-muted-foreground">{getHostDisplayValue(system)}</p>
						</div>
						{table.getColumn("actions")?.getIsVisible() && (
							<div className="relative z-10 -me-1.5 flex shrink-0 gap-0.5">
								<AlertButton system={system} />
								<ActionsButton system={system} />
							</div>
						)}
					</div>

					{meterColumns.length > 0 && (
						<div className="grid gap-2 px-4 pb-3.5">
							{meterColumns.map((column) => {
								if (column.id === "gpu" && !hasValue("gpu")) return null
								// @ts-expect-error custom column meta
								const { Icon, name } = column.columnDef as ColumnDef<SystemRecord, unknown>
								return (
									<div
										key={column.id}
										className="grid grid-cols-[minmax(4.5rem,auto)_minmax(0,1fr)] items-center gap-3 text-[0.8125rem]"
									>
										<span className="flex items-center gap-1.5 text-muted-foreground">
											{Icon && <Icon className="size-3.5 shrink-0" />}
											<span className="truncate">{name()}</span>
										</span>
										<div className="min-w-0">{renderCell(column.id)}</div>
									</div>
								)
							})}
						</div>
					)}

					{detailColumns.length > 0 && (
						<div className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2 border-t bg-muted/25 px-4 py-3 text-[0.8125rem] dark:bg-muted/15">
							{detailColumns.map((column) => {
								if (!hasValue(column.id)) return null
								// @ts-expect-error custom column meta
								const { Icon, name } = column.columnDef as ColumnDef<SystemRecord, unknown>
								const IconEl = Icon ?? EyeIcon
								return (
									<div key={column.id} className="flex min-w-0 items-center gap-2">
										<Tooltip>
											<TooltipTrigger asChild>
												<span className="relative z-10 shrink-0 text-muted-foreground">
													<IconEl className="size-3.5" aria-hidden="true" />
												</span>
											</TooltipTrigger>
											<TooltipContent>{name()}</TooltipContent>
										</Tooltip>
										<span className="sr-only">{name()}:</span>
										<div className="min-w-0 truncate">{renderCell(column.id)}</div>
									</div>
								)
							})}
						</div>
					)}

					<Link
						href={getPagePath($router, "system", { id: row.original.id })}
						className="inset-0 absolute w-full h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					>
						<span className="sr-only">{row.original.name}</span>
					</Link>
				</Card>
			)
		}, [system, colLength, t])
	}
)
