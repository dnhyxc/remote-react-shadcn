# Sheet 组件重写与弹层层级对齐

> **文档角色**：主文档。本篇记录 `remote-react-shadcn` 将 Sheet 组件从 `forwardRef + cva + 内联 SVG` 重写为 `函数组件 + data-slot + 主题 token + lucide-react`，并修复 Dialog 弹层层级的改动。
>
> **延伸阅读**：同类「跟随主项目 UI」改造在 `remote-untrusted` 项目有更完整的组件主题层叠对齐文档（含 Popover / Select / Tooltip 的 z-100 提升，本项目本轮未涉及）。

## 1. 背景与目标

`remote-react-shadcn` 的 Sheet 组件基于 `@radix-ui/react-dialog` 原语封装。改动前存在三个问题：

1. **样式与主站主题脱节**：SheetOverlay 用 `bg-black/80`、SheetContent 用 `bg-background`，均不跟随 Host 下发的 `--theme-background` token；SheetTitle 用 `text-foreground` 而非 `text-textcolor`。
2. **代码风格老旧**：使用 `React.forwardRef` + `cva` 管理 side 变体 + 内联 SVG 关闭按钮，与 shadcn/ui 最新版（函数组件 + `data-slot`）不一致，且 `displayName` 样板冗余。
3. **Dialog 层级冲突**：DialogContent 用 `z-50`，与 DialogOverlay 同层，关闭动画 `slide-out-to-top-[48%]` 与居中 `top-[50%]` 不对齐，可能出现轻微位移。

本轮改动目标：

1. **Sheet 全量重写**：改为函数组件 + `data-slot` + 主题 token（`bg-theme-background` / `border-theme/10` / `text-textcolor`），关闭按钮改用 `lucide-react` 的 `XIcon`，side 变体从 `cva` 改为内联条件。
2. **Dialog 层级与动画对齐**：DialogContent `z-50` → `z-51`，关闭动画 `[48%]` → `[50%]` 与居中定位对齐。
3. **导出收敛**：从 `index.ts` 移除 `SheetPortal` / `SheetOverlay` 导出，避免业务直接使用未对齐主题的底层组件。

## 2. 改动范围

| 文件 | 改动 |
| ---- | ---- |
| `src/components/ui/sheet.tsx` | 全量重写：`forwardRef`→函数组件、`DialogPrimitive`→`SheetPrimitive` 别名、`cva`→内联条件、主题 token、`XIcon`、`[&>button]:hidden` |
| `src/components/ui/dialog.tsx` | DialogContent `z-50`→`z-51`、关闭动画 `[48%]`→`[50%]` |
| `src/components/ui/index.ts` | 移除 `SheetPortal` / `SheetOverlay` 导出 |

## 3. 实现思路

- **`DialogPrimitive` 重命名为 `SheetPrimitive`**：两者都来自 `@radix-ui/react-dialog`（Sheet 底层就是 Dialog），重命名仅为语义清晰，不改变原语行为。
- **从 `forwardRef` 到函数组件**：与 shadcn/ui 最新版对齐，去掉 `displayName` 样板；`data-slot` 属性便于父级通过 `[data-slot=sheet-content]` 选择器定制样式。
- **主题 token 取代硬编码色**：`bg-black/80` → `bg-theme-background/80`；`bg-background` → `bg-theme-background`；`text-foreground` → `text-textcolor`；裸 `border-l/r/t/b` → `border-theme/10`。Host 注入 token 后面板与遮罩跟随换肤。
- **`[&>button]:hidden`**：SheetContent 内部自带 Close 按钮，业务可能也传入一个，用 `[&>button]:hidden` 隐藏直接子级的裸 `<button>`，避免重复关闭按钮。
- **`cva` → 内联条件**：side 仅 4 个方向，用 `side === 'right' && '...'` 内联判断更直观，去掉 `class-variance-authority` 依赖（`VariantProps` 类型也随之移除）。
- **`XIcon` 替换内联 SVG**：减少手写 SVG 体积，与 Select 的 `CheckIcon` / `ChevronDownIcon` 保持一致用 `lucide-react`。
- **`SheetPortal` / `SheetOverlay` 内部化**：不再从 `index.ts` 导出，业务只能通过 `SheetContent`（内部已包含 portal + overlay）使用，确保主题对齐。

## 4. 关键代码对比与注释

### 4.1 `sheet.tsx` 整体结构（`src/components/ui/sheet.tsx`）

**对比范围**：文件顶部 import 与 `Sheet` / `SheetTrigger` / `SheetClose` / `SheetPortal` 四个符号的定义方式。

**改动前** · `src/components/ui/sheet.tsx`（基线：`HEAD~1`，约 L1–L9）

```tsx
// 旧版：先引入 React
import * as React from 'react';
// 旧版：Radix Dialog 原语命名为 DialogPrimitive
import * as DialogPrimitive from '@radix-ui/react-dialog';
// 旧版：引入 cva 与 VariantProps 用于 side 变体管理
import { cva, type VariantProps } from 'class-variance-authority';
// 引入类名合并工具
import { cn } from '@/lib/utils';

// 旧版：Sheet 直接取 DialogPrimitive.Root 常量
const Sheet = DialogPrimitive.Root;
// 旧版：SheetTrigger 直接取 Trigger 常量
const SheetTrigger = DialogPrimitive.Trigger;
// 旧版：SheetClose 直接取 Close 常量
const SheetClose = DialogPrimitive.Close;
// 旧版：SheetPortal 直接取 Portal 常量
const SheetPortal = DialogPrimitive.Portal;
```

**改动后** · `src/components/ui/sheet.tsx`（当前，约 L1–L27）

```tsx
// 新版：Radix Dialog 原语重命名为 SheetPrimitive，语义更清晰
import * as SheetPrimitive from '@radix-ui/react-dialog';
// 新版：引入 lucide-react 的 XIcon 替代内联 SVG
import { XIcon } from 'lucide-react';
// 引入 React
import * as React from 'react';
// 引入类名合并工具
import { cn } from '@/lib/utils';

// 新版：Sheet 改为函数组件，透传 props 并加 data-slot
function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
	// 渲染 Root 原语，data-slot 便于父级样式选择
	return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

// 新版：SheetTrigger 函数组件
function SheetTrigger({
	...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
	// 渲染 Trigger 原语
	return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

// 新版：SheetClose 函数组件
function SheetClose({
	...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
	// 渲染 Close 原语
	return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

// 新版：SheetPortal 函数组件（不再从 index.ts 导出）
function SheetPortal({
	...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
	// 渲染 Portal 原语
	return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}
```

**变更摘要**：import 顺序调整（`SheetPrimitive` 别名、新增 `XIcon`、移除 `cva`）；四个基础符号从「直接取原语常量」改为「函数组件 + `data-slot`」。

### 4.2 `SheetOverlay`（`src/components/ui/sheet.tsx`）

**对比范围**：`SheetOverlay` 组件定义。

**改动前** · `src/components/ui/sheet.tsx`（基线：`HEAD~1`，约 L11–L24）

```tsx
// 旧版：SheetOverlay 用 forwardRef 包裹
const SheetOverlay = React.forwardRef<
	// ref 类型指向 DialogPrimitive.Overlay 的元素
	React.ElementRef<typeof DialogPrimitive.Overlay>,
	// props 类型去掉 ref
	React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
// 解构 className 与其余 props，接收 ref
>(({ className, ...props }, ref) => (
	// 渲染 DialogPrimitive.Overlay
	<DialogPrimitive.Overlay
		// 旧版遮罩固定黑色 80% 透明，不跟随主题
		className={cn(
			'fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
			className,
		)}
		// 透传其余 props
		{...props}
		// 绑定 ref
		ref={ref}
	/>
));
// 设置 displayName 便于 DevTools 识别
SheetOverlay.displayName = DialogPrimitive.Overlay.displayName;
```

**改动后** · `src/components/ui/sheet.tsx`（当前，约 L29–L43）

```tsx
// 新版：SheetOverlay 改为函数组件，不再需要 forwardRef
function SheetOverlay({
	// 解构 className 用于合并
	className,
	// 其余 props 透传
	...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
	// 返回 JSX
	return (
		// 渲染 SheetPrimitive.Overlay
		<SheetPrimitive.Overlay
			// data-slot 便于父级选择
			data-slot="sheet-overlay"
			// 新版遮罩跟随主题背景色 80% 透明
			className={cn(
				'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-theme-background/80',
				className,
			)}
			// 透传其余 props
			{...props}
		/>
	);
}
```

**变更摘要**：`forwardRef` → 函数组件；`bg-black/80` → `bg-theme-background/80`；移除 `displayName`；新增 `data-slot="sheet-overlay"`。

### 4.3 `sheetVariants` 与 `SheetContent`（`src/components/ui/sheet.tsx`）

**对比范围**：`sheetVariants`（cva 定义）+ `SheetContent` 组件。

**改动前** · `src/components/ui/sheet.tsx`（基线：`HEAD~1`，约 L26–L81）

```tsx
// 旧版：用 cva 定义 side 变体
const sheetVariants = cva(
	// 基础样式：bg-background 不跟随主题
	'fixed z-50 gap-4 bg-background p-6 shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:duration-500',
	{
		variants: {
			side: {
				// top 方向样式
				top: 'inset-x-0 top-0 border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
				// bottom 方向样式
				bottom:
					'inset-x-0 bottom-0 border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
				// left 方向样式
				left: 'inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm',
				// right 方向样式（默认）
				right:
					'inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm',
			},
		},
		defaultVariants: {
			// 默认从右侧滑出
			side: 'right',
		},
	},
);

// 旧版：SheetContentProps 继承 DialogPrimitive.Content 的 props 与 cva 的 VariantProps
interface SheetContentProps
	extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>,
		VariantProps<typeof sheetVariants> {}

// 旧版：SheetContent 用 forwardRef
const SheetContent = React.forwardRef<
	React.ElementRef<typeof DialogPrimitive.Content>,
	SheetContentProps
// 解构 side（默认 right）、className、children 与其余 props，接收 ref
>(({ side = 'right', className, children, ...props }, ref) => (
	// 包裹 Portal
	<SheetPortal>
		// 渲染遮罩
		<SheetOverlay />
		// 渲染 Content 原语
		<DialogPrimitive.Content
			// 绑定 ref
			ref={ref}
			// 用 cva 拼类名
			className={cn(sheetVariants({ side }), className)}
			// 透传 props
			{...props}
		>
			// 渲染子内容
			{children}
			// 旧版关闭按钮：内联 SVG
			<DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary">
				// 内联 SVG X 图标
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="16"
					height="16"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<path d="M18 6 6 18" />
					<path d="m6 6 12 12" />
				</svg>
				// 屏幕阅读器文本
				<span className="sr-only">Close</span>
			</DialogPrimitive.Close>
		</DialogPrimitive.Content>
	</SheetPortal>
));
// 设置 displayName
SheetContent.displayName = DialogPrimitive.Content.displayName;
```

**改动后** · `src/components/ui/sheet.tsx`（当前，约 L45–L80）

```tsx
// 新版：SheetContent 函数组件，side 用内联条件而非 cva
function SheetContent({
	// 解构 className
	className,
	// 解构 children
	children,
	// 默认从右侧滑出
	side = 'right',
	// 其余 props 透传
	...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
	// 限制 side 为四个方向
	side?: 'top' | 'right' | 'bottom' | 'left';
}) {
	// 返回 JSX
	return (
		// 包裹 Portal
		<SheetPortal>
			// 渲染遮罩
			<SheetOverlay />
			// 渲染 Content 原语
			<SheetPrimitive.Content
				// data-slot 便于选择
				data-slot="sheet-content"
				// 新版：主题背景 + 主题边框 + [&>button]:hidden 隐藏业务裸按钮
				className={cn(
					'[&>button]:hidden bg-theme-background border-theme/10 data-[state=open]:animate-in data-[state=closed]:animate-out fixed z-50 flex flex-col gap-4 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500',
					// right 方向：从右滑入滑出
					side === 'right' &&
						'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm',
					// left 方向：从左滑入滑出
					side === 'left' &&
						'data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm',
					// top 方向：从顶部滑入滑出
					side === 'top' &&
						'data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 h-auto border-b',
					// bottom 方向：从底部滑入滑出
					side === 'bottom' &&
						'data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 h-auto border-t',
					// 合并外部 className
					className,
				)}
				// 透传 props
				{...props}
			>
				// 渲染子内容
				{children}
				// 新版关闭按钮：用 lucide-react XIcon
				<SheetPrimitive.Close className="ring-offset-background focus:ring-ring data-[state=open]:bg-secondary absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none">
					// X 图标
					<XIcon className="size-4" />
					// 屏幕阅读器文本（中文）
					<span className="sr-only">关闭</span>
				</SheetPrimitive.Close>
			</SheetPrimitive.Content>
		</SheetPortal>
	);
}
```

**变更摘要**：`cva` + `VariantProps` → 内联条件 + 字面量类型；`bg-background` → `bg-theme-background`；裸 `border-l/r/t/b` → `border-theme/10`；新增 `[&>button]:hidden`；内联 SVG → `XIcon`；`Close` 文本 `Close` → `关闭`；移除 `forwardRef` / `displayName` / `p-6`（改由 `SheetHeader`/`SheetFooter` 的 `p-2`/`p-4` 控制间距）。

### 4.4 `SheetHeader` / `SheetFooter` / `SheetTitle` / `SheetDescription`（`src/components/ui/sheet.tsx`）

**对比范围**：这四个子组件。

**改动前** · `src/components/ui/sheet.tsx`（基线：`HEAD~1`，约 L83–L136）

```tsx
// 旧版 SheetHeader：箭头函数，text-center sm:text-left
const SheetHeader = ({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) => (
	<div
		className={cn(
			'flex flex-col space-y-2 text-center sm:text-left',
			className,
		)}
		{...props}
	/>
);
SheetHeader.displayName = 'SheetHeader';

// 旧版 SheetFooter：flex-col-reverse 布局
const SheetFooter = ({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) => (
	<div
		className={cn(
			'flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2',
			className,
		)}
		{...props}
	/>
);
SheetFooter.displayName = 'SheetFooter';

// 旧版 SheetTitle：forwardRef，text-foreground
const SheetTitle = React.forwardRef<
	React.ElementRef<typeof DialogPrimitive.Title>,
	React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
	<DialogPrimitive.Title
		ref={ref}
		className={cn(
			'text-lg font-semibold text-foreground',
			className,
		)}
		{...props}
	/>
));
SheetTitle.displayName = DialogPrimitive.Title.displayName;

// 旧版 SheetDescription：forwardRef
const SheetDescription = React.forwardRef<
	React.ElementRef<typeof DialogPrimitive.Description>,
	React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
	<DialogPrimitive.Description
		ref={ref}
		className={cn('text-sm text-muted-foreground', className)}
		{...props}
	/>
));
SheetDescription.displayName = DialogPrimitive.Description.displayName;
```

**改动后** · `src/components/ui/sheet.tsx`（当前，约 L82–L126）

```tsx
// 新版 SheetHeader：函数组件 + data-slot，p-2 更紧凑
function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="sheet-header"
			className={cn('flex flex-col gap-1.5 p-2', className)}
			{...props}
		/>
	);
}

// 新版 SheetFooter：函数组件 + data-slot，mt-auto 推到底部
function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="sheet-footer"
			className={cn('mt-auto flex flex-col gap-2 p-4', className)}
			{...props}
		/>
	);
}

// 新版 SheetTitle：函数组件，text-textcolor 跟随主题文字色
function SheetTitle({
	className,
	...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
	return (
		<SheetPrimitive.Title
			data-slot="sheet-title"
			className={cn('text-textcolor font-semibold', className)}
			{...props}
		/>
	);
}

// 新版 SheetDescription：函数组件
function SheetDescription({
	className,
	...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
	return (
		<SheetPrimitive.Description
			data-slot="sheet-description"
			className={cn('text-muted-foreground text-sm', className)}
			{...props}
		/>
	);
}
```

**变更摘要**：全部改为函数组件 + `data-slot`；`text-foreground` → `text-textcolor`；`space-y-2` → `gap-1.5 p-2`；`space-x-2` → `gap-2 p-4`；SheetFooter 新增 `mt-auto` 推至面板底部；移除 `displayName`。

### 4.5 `index.ts` 导出收敛（`src/components/ui/index.ts`）

**对比范围**：Sheet 相关导出行。

**改动前** · `src/components/ui/index.ts`（基线：`HEAD~1`，约 L38–L47）

```typescript
export {
	Sheet,
	// 旧版导出 SheetPortal，业务可直接使用未对齐主题的底层 portal
	SheetPortal,
	// 旧版导出 SheetOverlay，业务可直接使用未对齐主题的遮罩
	SheetOverlay,
	SheetTrigger,
	SheetClose,
	SheetContent,
	SheetHeader,
	SheetFooter,
	SheetTitle,
	SheetDescription,
} from './sheet';
```

**改动后** · `src/components/ui/index.ts`（当前，约 L38–L47）

```typescript
export {
	Sheet,
	// 新版移除 SheetPortal / SheetOverlay 导出，内部化由 SheetContent 统一管理
	SheetTrigger,
	SheetClose,
	SheetContent,
	SheetHeader,
	SheetFooter,
	SheetTitle,
	SheetDescription,
} from './sheet';
```

**变更摘要**：移除 `SheetPortal` / `SheetOverlay` 导出，避免业务直接使用未对齐主题的底层组件；SheetContent 内部已包含 Portal + Overlay。

### 4.6 `DialogContent` 层级与动画（`src/components/ui/dialog.tsx`）

**对比范围**：`DialogContent` 的 `className` 字符串。

**改动前** · `src/components/ui/dialog.tsx`（基线：`HEAD~1`，约 L34）

```tsx
// 旧版：z-50 与 overlay 同层；关闭动画 slide-out-to-top-[48%] 与居中 top-[50%] 不对齐
"fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-theme-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=closed]:slide-out-to-left-1/2 data-[side=closed]:slide-out-to-top-[48%] data-[side=open]:slide-in-from-left-1/2 data-[side=open]:slide-in-from-top-[48%] sm:rounded-lg"
```

**改动后** · `src/components/ui/dialog.tsx`（当前，约 L34）

```tsx
// 新版：z-51 略高于 overlay(z-50)；关闭动画 slide-out-to-top-[50%] 与居中定位对齐
"fixed left-[50%] top-[50%] z-51 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-theme-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=closed]:slide-out-to-left-1/2 data-[side=closed]:slide-out-to-top-[50%] data-[side=open]:slide-in-from-left-1/2 data-[side=open]:slide-in-from-top-[48%] sm:rounded-lg"
```

**变更摘要**：`z-50` → `z-51`（确保 Content 叠在 Overlay 之上）；`data-[side=closed]:slide-out-to-top-[48%]` → `[50%]`（关闭动画终点与居中 `top-[50%]` 对齐，消除位移）。

## 5. 兼容性与影响

- **破坏性**：`SheetPortal` / `SheetOverlay` 不再从 `index.ts` 导出。若业务代码直接 `import { SheetPortal } from '@/components/ui'` 会编译失败，需改用 `SheetContent`（内部已包含 portal + overlay）。
- **行为变化**：Sheet 遮罩从固定黑色半透明变为跟随 Host `--theme-background`；SheetTitle 文字色从 `text-foreground` 变为 `text-textcolor`；SheetHeader/SheetFooter 间距与布局微调。
- **Dialog 层级**：DialogContent 从 `z-50` 升至 `z-51`，叠在 Overlay 之上，关闭动画更平滑。
- **回归风险点**：确认 Sheet 在明 / 暗主题下面板与遮罩颜色与 Host 一致；Dialog 打开/关闭无位移；业务代码无直接引用 `SheetPortal` / `SheetOverlay`。

## 6. 相关源码路径

| 说明 | 路径 |
| ---- | ---- |
| Sheet 全量重写 | [src/components/ui/sheet.tsx](../../src/components/ui/sheet.tsx) |
| Dialog 层级与动画 | [src/components/ui/dialog.tsx](../../src/components/ui/dialog.tsx) |
| 统一导出索引 | [src/components/ui/index.ts](../../src/components/ui/index.ts) |

---

（若与仓库最新源码不一致，以源码为准）
