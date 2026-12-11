// @vitest-environment happy-dom

import { mount } from '@vue/test-utils'
import Buefy from 'buefy'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/plugins/i18n'
import SystemMonitor from './SystemMonitor.vue'

vi.mock('@/assets/lang', () => ({ default: { en_us: {} } }))

const sample = {
	cpu: { percent: 14, temperature: 46, cores: 8 },
	mem: { used: 5e9, total: 12e9, percent: 42 },
	disk: { used: 56e9, size: 256e9 },
	net: [],
	gpus: [{ index: 0, name: 'Intel UHD 630', load: 23, temperature: 52 }],
}
const stats = { sample, speed: { up: 1, down: 2 }, stale: false, curves: { cpu: [], mem: [], gpu: [[]], rx: [], read: [] } }

function monitor({ canWrite = true, items } = {}) {
	const usage = {
		items: items ?? [
			{ name: 'jellyfin', state: 'running', cpu: 4, memory: 820e6, memoryLimit: 0 },
			{ name: 'frigate', state: 'running', cpu: 18, memory: 2150e6, memoryLimit: 0 },
			{ name: 'stremio', state: 'stopped', cpu: 0, memory: 0, memoryLimit: 0 },
		],
		restarting: new Set(),
		error: {},
		restart: vi.fn(),
	}
	const wrapper = mount(SystemMonitor, {
		props: { stats, usage, titles: { frigate: 'Frigate', jellyfin: 'Jellyfin', stremio: 'Stremio' }, gpuApps: ['Frigate'], canWrite },
		global: { plugins: [Buefy, i18n] },
	})
	return { wrapper, usage }
}

describe('the System monitor', () => {
	it('shows a graph for the CPU, the RAM, the graphics card, the disks and the network', () => {
		expect(monitor().wrapper.findAll('.dk-gauge')).toHaveLength(5)
	})

	it('has no graphics card graph on a box without one', () => {
		const { wrapper } = monitor()
		expect(wrapper.findAll('.dk-gauge')).toHaveLength(5)
		const bare = mount(SystemMonitor, {
			props: { stats: { ...stats, sample: { ...sample, gpus: [] } }, usage: { items: [], restarting: new Set(), error: {}, restart: vi.fn() }, titles: {}, gpuApps: [], canWrite: true },
			global: { plugins: [Buefy, i18n] },
		})
		expect(bare.findAll('.dk-gauge')).toHaveLength(4)
	})

	it('lists the apps, most memory first', () => {
		expect(monitor().wrapper.findAll('tbody tr .dk-app-name').map(cell => cell.text())).toEqual(['Frigate', 'Jellyfin', 'Stremio'])
	})

	it('restarts a running app, and cannot restart a stopped one', async () => {
		const { wrapper, usage } = monitor()
		const buttons = wrapper.findAll('tbody tr button')
		await buttons[0].trigger('click')
		expect(usage.restart).toHaveBeenCalledWith('frigate')
		expect(buttons[2].attributes('disabled')).toBeDefined()
	})

	it('shows the graphs but no apps to an account that may not manage them', () => {
		const { wrapper } = monitor({ canWrite: false })
		expect(wrapper.findAll('.dk-gauge').length).toBeGreaterThan(0)
		expect(wrapper.find('table').exists()).toBe(false)
	})

	it('restarts a crashed app too', () => {
		const { wrapper } = monitor({ items: [{ name: 'frigate', state: 'crashed', cpu: 0, memory: 10, memoryLimit: 0 }] })
		expect(wrapper.find('tbody tr button').attributes('disabled')).toBeUndefined()
	})
})
