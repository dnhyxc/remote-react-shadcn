import App from '@/App';
import '@/styles.css';

export default App;

export function activate() {
	console.log('[remote-react-shadcn] activate');
}

export function deactivate() {
	console.log('[remote-react-shadcn] deactivate');
}
