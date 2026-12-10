import logoDarkUrl from "@/assets/pico-logo-dark.png"
import logoUrl from "@/assets/pico-logo.png"
import markUrl from "@/assets/pico-mark.png"
import { cn } from "@/lib/utils"

const brandName = "Pico Cloud"

/**
 * Full Pico Public Cloud logo. Switches to the light-on-dark variant with the theme;
 * pass `onDark` where it always sits on a dark background.
 */
export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
	if (onDark) {
		return <img src={logoDarkUrl} alt={brandName} width={486} height={256} className={cn("w-auto", className)} />
	}
	return (
		<span role="img" aria-label={brandName} className={cn("block w-fit", className)}>
			<img src={logoUrl} alt="" width={486} height={256} className="h-full w-auto dark:hidden" />
			<img src={logoDarkUrl} alt="" width={486} height={256} className="hidden h-full w-auto dark:block" />
		</span>
	)
}

/** Compact "P" mark, used where the full logo doesn't fit */
export function LogoMark({ className }: { className?: string }) {
	return <img src={markUrl} alt="" width={128} height={128} className={cn("w-auto", className)} />
}
