import { useLingui } from "@lingui/react/macro"
import { memo, useEffect, useMemo } from "react"
import ContainersTable from "@/components/containers-table/containers-table"

export default memo(() => {
	const { t } = useLingui()

	useEffect(() => {
		document.title = `${t`All Containers`} / Pico Cloud`
	}, [t])

	return useMemo(
		() => (
			<>
				<ContainersTable />
			</>
		),
		[]
	)
})
