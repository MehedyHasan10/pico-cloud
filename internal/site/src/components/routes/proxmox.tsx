import { useLingui } from "@lingui/react/macro"
import { memo, useEffect, useMemo } from "react"
import ProxmoxTable from "@/components/proxmox-table/proxmox-table"

export default memo(() => {
	const { t } = useLingui()

	useEffect(() => {
		document.title = `${t`Proxmox Guests`} / Pico Cloud`
	}, [t])

	return useMemo(
		() => (
			<>
				<ProxmoxTable />
			</>
		),
		[]
	)
})
