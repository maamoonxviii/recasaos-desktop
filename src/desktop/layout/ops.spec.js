import { describe, expect, it } from 'vitest'
import { addToFolder, fitToScreen, gridRows, makeFolder, moveItem, pin, placeItem, removeFromFolder, removeItem, renameFolder, setOpenIn, unpin } from './ops'
import { emptyLayout } from './schema'

const app = ref => ({ kind: 'app', ref })
const cells = layout => layout.desktop.items.map(item => [item.ref, item.col, item.row])
const ROWS = 3

function withApps(...refs) {
	return refs.reduce((layout, ref) => placeItem(layout, app(ref), undefined, ROWS), emptyLayout())
}

describe('placing things on the desktop', () => {
	it('has as many rows as fit above the taskbar', () => {
		expect(gridRows(900)).toBe(6)
		expect(gridRows(100)).toBe(1)
	})

	it('fills a column top to bottom, then the next', () => {
		expect(cells(withApps('a', 'b', 'c', 'd'))).toEqual([['a', 0, 0], ['b', 0, 1], ['c', 0, 2], ['d', 1, 0]])
	})

	it('gives each item an id of its own', () => {
		const ids = withApps('a', 'b').desktop.items.map(item => item.id)
		expect(new Set(ids).size).toBe(2)
	})

	it('puts an item on the cell asked for when it is free', () => {
		expect(cells(placeItem(emptyLayout(), app('a'), { col: 3, row: 1 }, ROWS))).toEqual([['a', 3, 1]])
	})

	it('moves an item to a free cell, and swaps with the one already there', () => {
		const layout = withApps('a', 'b')
		const [a, b] = layout.desktop.items
		expect(cells(moveItem(layout, a.id, { col: 2, row: 2 }))).toEqual([['a', 2, 2], ['b', 0, 1]])
		expect(cells(moveItem(layout, a.id, { col: b.col, row: b.row }))).toEqual([['a', 0, 1], ['b', 0, 0]])
	})

	it('removes an item', () => {
		const layout = withApps('a', 'b')
		expect(cells(removeItem(layout, layout.desktop.items[0].id))).toEqual([['b', 0, 1]])
	})
})

describe('folders', () => {
	it('takes the apps it is made of off the desktop', () => {
		const { layout, id } = makeFolder(withApps('a', 'b', 'c'), 'Media', ['a', 'b'], undefined, ROWS)
		expect(layout.folders[id]).toEqual({ name: 'Media', items: ['a', 'b'] })
		expect(cells(layout).map(([ref]) => ref)).toEqual(['c', id])
		expect(layout.desktop.items.find(item => item.ref === id).kind).toBe('folder')
	})

	it('takes in an app once, and takes its icon off the desktop', () => {
		const { layout, id } = makeFolder(withApps('a', 'b'), 'Media', ['a'], undefined, ROWS)
		const twice = addToFolder(addToFolder(layout, id, 'b'), id, 'b')
		expect(twice.folders[id].items).toEqual(['a', 'b'])
		expect(cells(twice).map(([ref]) => ref)).toEqual([id])
	})

	it('puts an app taken out back on a free cell', () => {
		const { layout, id } = makeFolder(withApps('a'), 'Media', ['a'], undefined, ROWS)
		const out = removeFromFolder(layout, id, 'a', undefined, ROWS)
		expect(out.folders[id].items).toEqual([])
		expect(cells(out).map(([ref]) => ref)).toContain('a')
	})

	it('is renamed, and keeps its old name when the new one is blank', () => {
		const { layout, id } = makeFolder(emptyLayout(), 'Media', [], undefined, ROWS)
		expect(renameFolder(layout, id, '  Films ').folders[id].name).toBe('Films')
		expect(renameFolder(layout, id, '   ').folders[id].name).toBe('Media')
	})
})

describe('pins and how apps open', () => {
	it('pins once, and unpins', () => {
		const pinned = pin(pin(emptyLayout(), 'taskbar', 'a'), 'taskbar', 'a')
		expect(pinned.taskbar.pinned).toEqual(['a'])
		expect(unpin(pinned, 'taskbar', 'a').taskbar.pinned).toEqual([])
		expect(pin(emptyLayout(), 'start', 'a').start.pinned).toEqual(['a'])
	})

	it('remembers how an app opens, and ignores a way it does not know', () => {
		const layout = setOpenIn(emptyLayout(), 'a', 'tab')
		expect(layout.openIn.apps).toEqual({ a: 'tab' })
		expect(setOpenIn(layout, 'a', 'sideways')).toBe(layout)
	})

	it('never changes the layout it was given', () => {
		const layout = withApps('a')
		const before = JSON.stringify(layout)
		pin(layout, 'taskbar', 'a')
		moveItem(layout, layout.desktop.items[0].id, { col: 4, row: 0 })
		makeFolder(layout, 'X', ['a'], undefined, ROWS)
		expect(JSON.stringify(layout)).toBe(before)
	})

	it('brings icons that are off screen back to free cells on it', () => {
		let layout = emptyLayout()
		layout = placeItem(layout, app('a'), { col: 0, row: 0 }, 6)
		layout = placeItem(layout, app('b'), { col: 0, row: 5 }, 6)
		layout = placeItem(layout, app('c'), { col: 20, row: 1 }, 6)
		const fitted = fitToScreen(layout, 3, 4)
		for (const item of fitted.desktop.items)
			expect(item.row < 3 && item.col < 4).toBe(true)
		expect(fitted.desktop.items.find(item => item.ref === 'a')).toMatchObject({ col: 0, row: 0 })
		expect(fitToScreen(fitted, 3, 4)).toBe(fitted)
	})
})
