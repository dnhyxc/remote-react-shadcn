import { FlaskConical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigation } from '@/router/NavigationContext';

export default function HomePage() {
	const { navigate } = useNavigation();

	return (
		<div className="flex h-full min-h-0 flex-col items-start justify-center gap-4 bg-theme-background p-8 text-textcolor">
			<div className="flex items-center gap-2 text-teal-500">
				<FlaskConical className="size-6" />
				<span className="text-sm font-medium">
					remote-react-shadcn
				</span>
			</div>
			<h1 className="text-2xl font-semibold">
				React + shadcn/ui MF 子应用
			</h1>
			<p className="max-w-xl text-sm text-muted-foreground">
				独立预览端口
				<code className="text-teal-500">9010</code>
				。嵌入 Host 时 expose
				<code className="text-teal-500">./InfoPage</code>
				（
				<code className="text-teal-500">React Component</code>
				+
				<code className="text-teal-500">framework: react</code>
				）。
			</p>
			<Button
				onClick={() => navigate('/info')}
				className="bg-teal-500 text-white hover:bg-teal-600"
			>
				打开说明页
			</Button>
		</div>
	);
}