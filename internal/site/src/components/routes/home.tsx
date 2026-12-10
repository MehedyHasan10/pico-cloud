import { Trans, useLingui } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { memo, Suspense, useEffect } from "react"
import { HealthMap } from "@/components/dashboard/health-map"
import { ResourceUtilization } from "@/components/dashboard/resource-utilization"
import { StatCards } from "@/components/dashboard/stat-cards"
import { LiveIndicator } from "@/components/layout/live-indicator"
import { PageHeader } from "@/components/layout/page-header"
import SystemsTable from "@/components/systems-table/systems-table"
import { $systems } from "@/lib/stores"

export default memo(() => {
	const { t } = useLingui()
	const systems = useStore($systems)

	useEffect(() => {
		document.title = `${t`Dashboard`} / Pico Cloud`
	}, [t])

	return (
		<div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
			<PageHeader
				title={<Trans>Dashboard</Trans>}
				description={<Trans>Real-time overview of your infrastructure.</Trans>}
				actions={<LiveIndicator className="xl:hidden" />}
			/>
			<StatCards systems={systems} />
			{systems.length > 0 && (
				<div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
					<ResourceUtilization systems={systems} />
					<HealthMap systems={systems} />
				</div>
			)}
			<Suspense>
				<SystemsTable />
			</Suspense>
		</div>
	)
})
