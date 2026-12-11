// @vitest-environment happy-dom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/plugins/i18n'
import ContextMenu from './ContextMenu.vue'

vi.mock('@/assets/lang', () => ({ default: { en_us: {} } }))

const rows = [
	{ kind: 'item', label: 'Open', action: 'open' },
	{ kind: 'rule' },
	{ kind: 'head', label: 'Open {app} in', params: { app: 'Jellyfin' } },
	{ kind: 'radio', label: 'A window here', action: 'openIn:window', checked: true },
	{ kind: 'radio', label: 'A new browser tab', action: 'openIn:tab', checked: false },
]
const menu = () => mount(ContextMenu, { props: { rows, x: 10, y: 10 }, attachTo: document.body, global: { plugins: [i18n] } })

describe('a right-click menu', () => {
	it('is a menu of items and checkable rows', () => {
		const wrapper = menu()
		expect(wrapper.find('[role="menu"]').exists()).toBe(true)
		expect(wrapper.findAll('[role="menuitem"]')).toHaveLength(1)
		expect(wrapper.findAll('[role="menuitemradio"]').map(row => row.attributes('aria-checked'))).toEqual(['true', 'false'])
		wrapper.unmount()
	})

	it('picks the row clicked', async () => {
		const wrapper = menu()
		await wrapper.findAll('[role="menuitemradio"]')[1].trigger('click')
		expect(wrapper.emitted('pick')[0]).toEqual(['openIn:tab'])
		wrapper.unmount()
	})

	it('closes on Escape', async () => {
		const wrapper = menu()
		await wrapper.find('[role="menu"]').trigger('keydown', { key: 'Escape' })
		expect(wrapper.emitted('close')).toHaveLength(1)
		wrapper.unmount()
	})

	it('moves the focus down the rows it can pick with the arrow keys', async () => {
		const wrapper = menu()
		const picks = wrapper.findAll('button')
		expect(document.activeElement).toBe(picks[0].element)
		await wrapper.find('[role="menu"]').trigger('keydown', { key: 'ArrowDown' })
		expect(document.activeElement).toBe(picks[1].element)
		wrapper.unmount()
	})
})
