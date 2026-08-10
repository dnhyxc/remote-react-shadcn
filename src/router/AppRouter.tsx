import { useNavigation } from './NavigationContext';
import HomePage from '@/views/home/HomePage';
import InfoPage from '@/views/info/InfoPage';
import DetailPage from '@/views/detail/DetailPage';
import type { HostBridgeProps } from '@/types/host';

interface AppRouterProps {
	bridge?: HostBridgeProps;
}

export function AppRouter({ bridge }: AppRouterProps) {
	const { path } = useNavigation();

	switch (path) {
		case '/info':
			return <InfoPage bridge={bridge} />;
		case '/detail':
			return <DetailPage />;
		case '/home':
		default:
			return <HomePage />;
	}
}