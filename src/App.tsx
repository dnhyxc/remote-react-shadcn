import { NavigationProvider } from "@/router/NavigationContext";
import { AppRouter } from "@/router/AppRouter";
import type { HostBridgeProps } from "@/types/host";
import "@/styles.css";

type AppProps = Partial<Pick<HostBridgeProps, "api" | "plugin">>;

function App(props: AppProps = {}) {
	const hasBridge = !!(props.api && props.plugin);
	const initialPath = hasBridge ? "/info" : "/home";

	return (
		<NavigationProvider initialPath={initialPath}>
			<AppRouter bridge={hasBridge ? (props as HostBridgeProps) : undefined} />
		</NavigationProvider>
	);
}

/** Host 读 default.activate；须挂在 expose 的 default 上，挂 InfoPage 无效 */
App.activate = async (api: HostBridgeProps["api"]) => {
	console.log("[remote-react-shadcn] activate", {
		locale: api.locale,
		theme: api.theme,
	});
};

App.deactivate = () => {
	console.log("[remote-react-shadcn] deactivate");
};

export default App;
