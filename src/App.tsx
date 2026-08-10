import { NavigationProvider } from '@/router/NavigationContext';
import { AppRouter } from '@/router/AppRouter';
import type { HostBridgeProps } from '@/types/host';

type AppProps = Partial<Pick<HostBridgeProps, 'api' | 'plugin'>>;

export default function App(props: AppProps = {}) {
	const hasBridge = !!(props.api && props.plugin);
	const initialPath = hasBridge ? '/info' : '/home';

	return (
		<NavigationProvider initialPath={initialPath}>
			<AppRouter bridge={hasBridge ? props as HostBridgeProps : undefined} />
		</NavigationProvider>
	);
}
