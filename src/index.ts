/**
 * MF expose 入口。
 * - default = App（含 NavigationProvider，才能内部跳转）
 * - activate/deactivate：从 App 静态属性再导出，兼容只读 named export 的 Host
 *   （入口无 JSX，不影响 App.tsx Fast Refresh）
 */
import '@/styles.css';
import App from './App';

export default App;
