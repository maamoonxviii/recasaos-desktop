// The dashboard's own tools, as desktop apps: the same gates as the Classic dashboard
// (AppSection builtInsOf, TopBar), opened through the same functions it uses.
import { assetUrl } from '@/plugins/assetUrl'
import { openPage } from '@/router/pageTabs'

const TOOLS = [
	{ id: 'files', title: 'Files', icon: () => assetUrl('/img/app/files.svg'), may: g => g.canReadModule('files') },
	{ id: 'appstore', title: 'App Store', icon: () => assetUrl('/img/app/appstore.svg'), may: g => g.canWrite },
	{ id: 'terminal', title: 'Terminal', glyph: 'console', may: g => g.canWrite },
	{ id: 'logs', title: 'Logs', icon: () => assetUrl('/img/app/logs.svg'), may: g => g.canWrite },
	{ id: 'storage', title: 'Storage', glyph: 'harddisk', may: g => g.canReadModule('storage') },
	{ id: 'monitor', title: 'System monitor', glyph: 'chart-line', may: g => g.canReadModule('system') },
	{ id: 'stats', title: 'Statistics', icon: () => assetUrl('/img/app/stats.svg'), may: g => g.canReadModule('system') },
	{ id: 'vms', title: 'Virtual Machines', icon: () => assetUrl('/img/app/vms.svg'), may: g => g.canReadModule('vm') },
]

/**
 * @param {{ canWrite: boolean, canReadModule: (module: string) => boolean }} getters the store's getters
 * @returns {object[]} the tools this account may open, as DesktopApps of kind 'tool'
 */
export function toolsFor(getters) {
	return TOOLS.filter(tool => tool.may(getters)).map(tool => ({
		ref: `tool:${tool.id}`,
		title: tool.title,
		icon: tool.icon ? tool.icon() : '',
		glyph: tool.glyph || '',
		kind: 'tool',
		status: 'running',
		url: null,
		raw: { id: tool.id },
	}))
}

/**
 * Opens a tool the way the Classic dashboard does: its panel, or its page in a new tab.
 * @param {string} id the tool's id (the part after `tool:`)
 * @param {{ openFiles?: Function, homeShowFiles?: Function, openMonitor?: Function, store: object, buefy: object, eventBus: object }} ctx what the desktop has at hand
 */
export function openTool(id, ctx) {
	switch (id) {
		case 'files':
			if (ctx.openFiles)
				ctx.openFiles()
			else if (ctx.homeShowFiles)
				ctx.homeShowFiles()
			else
				openPage('files')
			break
		case 'appstore':
			openPage('appstore')
			break
		case 'terminal':
			openPage('terminal')
			break
		// the dashboard's own openers are loaded when a tool is opened, not with the desktop
		case 'logs':
			import('@/components/Logs/entry').then(m => m.openLogs(ctx.buefy, ctx.store.state, {}))
			break
		case 'storage':
			ctx.eventBus.$emit('casaUI:openStorageManager')
			break
		case 'stats':
			import('@/components/Stats/entry').then(m => m.openStatistics(ctx.buefy, ctx.store.state, {}))
			break
		case 'vms':
			import('@/components/VirtualMachines/entry').then(m => m.openVirtualMachines(ctx.buefy, ctx.store.state))
			break
		case 'monitor':
			ctx.openMonitor?.()
			break
	}
}
