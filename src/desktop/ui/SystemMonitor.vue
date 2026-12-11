<template>
	<div class="dk-monitor" :class="{ 'is-stale': stats.stale }">
		<div class="dk-gauges" :style="{ gridTemplateColumns: `repeat(${gauges.length}, minmax(0, 1fr))` }">
			<div v-for="gauge in gauges" :key="gauge.key" class="dk-gauge">
				<div class="dk-gauge-head">
					<span>{{ $t(gauge.name) }}</span><span>{{ gauge.note }}</span>
				</div>
				<div class="dk-gauge-value">
					{{ gauge.value }}
				</div>
				<svg aria-hidden="true" height="40" preserveAspectRatio="none" viewBox="0 0 200 48" width="100%">
					<polyline :points="gauge.spark.area" fill="var(--dk-accent-soft)" />
					<polyline :points="gauge.spark.line" fill="none" stroke="var(--dk-accent, #F2B54A)" stroke-width="1.6" vector-effect="non-scaling-stroke" />
				</svg>
			</div>
		</div>

		<div v-if="canWrite" class="dk-apps">
			<table>
				<thead>
					<tr>
						<th>{{ $t('App') }}</th>
						<th>{{ $t('State') }}</th>
						<th class="is-num">
							{{ $t('CPU') }}
						</th>
						<th class="dk-mem-col">
							{{ $t('Memory') }}
						</th>
						<th class="is-num">
							{{ $t('GPU') }}
						</th>
						<th><span class="is-sr-only">{{ $t('Actions') }}</span></th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="app in rows" :key="app.name">
						<td class="dk-app-name">
							{{ app.title }}
						</td>
						<td>
							<span aria-hidden="true" class="dk-state-dot" :class="`is-${app.stateClass}`"></span>{{ $t(app.stateLabel) }}
							<span v-if="usage.error[app.name]" class="dk-app-error">{{ usage.error[app.name] }}</span>
						</td>
						<td class="is-num">
							{{ app.cpu.toFixed(1) }}%
						</td>
						<td>
							<span class="dk-mem"><span class="dk-mem-bar"><span :style="{ width: `${app.memoryShare}%` }"></span></span><span class="is-num">{{ bytes(app.memory) }}</span></span>
						</td>
						<td class="is-num">
							{{ app.gpu }}
						</td>
						<td class="is-end">
							<button :aria-label="$t('Restart {app}', { app: app.title })" class="dk-restart dk-hover" :disabled="!['running', 'crashed'].includes(app.state) || usage.restarting.has(app.name)"
								type="button" @click="usage.restart(app.name)">
								{{ usage.restarting.has(app.name) ? $t('Restarting…') : $t('Restart') }}
							</button>
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	</div>
</template>

<script>
// The System monitor window: five live graphs, and for an owner every app with Restart.
import { formatBytes, formatSpeed } from '../stats/format'

function spark(points, max = 100) {
	const values = (points || []).filter(p => Number.isFinite(p?.v)).slice(-60)
	if (values.length < 2)
		return { line: '', area: '' }
	const top = max || Math.max(1, ...values.map(p => p.v))
	const coords = values.map((p, i) => `${(i * 200 / (values.length - 1)).toFixed(1)},${(46 - Math.min(top, p.v) / top * 42).toFixed(1)}`)
	return { line: coords.join(' '), area: `0,48 ${coords.join(' ')} 200,48` }
}

export default {
	name: 'SystemMonitor',
	props: {
		stats: { type: Object, required: true },
		usage: { type: Object, required: true },
		titles: { type: Object, default: () => ({}) }, // app name → title
		gpuApps: { type: Array, default: () => [] },
		canWrite: { type: Boolean, default: false },
	},
	computed: {
		gauges() {
			const s = this.stats.sample
			const c = this.stats.curves || {}
			if (!s)
				return []
			const gauges = [
				{ key: 'cpu', name: 'CPU', note: s.cpu.cores ? this.$t('{n} cores', { n: s.cpu.cores }) : '', value: `${Math.round(s.cpu.percent)}%`, spark: spark(c.cpu) },
				{ key: 'ram', name: 'RAM', note: formatBytes(s.mem.total), value: formatBytes(s.mem.used), spark: spark(c.mem) },
			]
			s.gpus.slice(0, 1).forEach((gpu) => {
				gauges.push({ key: 'gpu', name: 'GPU', note: gpu.name, value: `${Math.round(gpu.load)}%`, spark: spark(c.gpu?.[0]) })
			})
			gauges.push(
				{ key: 'disk', name: 'Storage', note: formatBytes(s.disk.size), value: formatBytes(s.disk.used), spark: spark(c.read, 0) },
				{ key: 'net', name: 'Network', note: this.$t('Down'), value: formatSpeed(this.stats.speed?.down), spark: spark(c.rx, 0) },
			)
			return gauges
		},
		rows() {
			const most = Math.max(1, ...this.usage.items.map(item => item.memory))
			const gpuLoad = this.stats.sample?.gpus?.[0]?.load
			return [...this.usage.items].sort((a, b) => b.memory - a.memory).map((item) => {
				const title = this.titles[item.name] || item.name
				const usesGpu = this.gpuApps.includes(title) || this.gpuApps.includes(item.name)
				const restarting = this.usage.restarting.has(item.name)
				return {
					...item,
					title,
					memoryShare: Math.round(item.memory / most * 100),
					gpu: usesGpu && Number.isFinite(gpuLoad) ? `${Math.round(gpuLoad)}%` : this.$t('None'),
					stateLabel: restarting ? 'Restarting' : item.state === 'running' ? 'Running' : item.state === 'crashed' ? 'Crashed' : 'Stopped',
					stateClass: restarting ? 'busy' : item.state === 'running' ? 'on' : item.state === 'crashed' ? 'bad' : 'off',
				}
			})
		},
	},
	methods: {
		bytes: formatBytes,
	},
}
</script>

<style scoped>
.dk-monitor {
	container-type: inline-size;
	flex: 1;
	min-height: 0;
	display: flex;
	flex-direction: column;
	gap: 14px;
	padding: 4px 16px 16px;
}

.dk-gauges {
	display: grid;
	gap: 10px;
}

.dk-monitor.is-stale .dk-gauge-value,
.dk-monitor.is-stale svg {
	opacity: 0.45;
}

.dk-gauge {
	padding: 12px 14px;
	border-radius: 10px;
	background: rgb(var(--dk-well) / 0.45);
}

.dk-gauge-head {
	display: flex;
	justify-content: space-between;
	gap: 8px;
	font-size: 12.5px;
	color: var(--dk-secondary);
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.dk-gauge-value {
	margin: 6px 0 4px;
	font-size: 22px;
	font-weight: 300;
	font-variant-numeric: tabular-nums;
}

.dk-apps {
	flex: 1;
	min-height: 0;
	overflow: auto;
	border-radius: 10px;
	background: rgb(var(--dk-well) / 0.35);
}

table {
	width: 100%;
	border-collapse: collapse;
	font-size: 13.5px;
}

th {
	padding: 10px;
	font-weight: 400;
	font-size: 12.5px;
	color: var(--dk-secondary);
	text-align: left;
}

td {
	padding: 7px 10px;
	border-top: 1px solid rgb(var(--dk-ink) / 0.06);
}

.is-num {
	text-align: right;
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
}

.is-end {
	text-align: right;
}

.dk-mem-col {
	width: 220px;
}

/* a narrow window (a phone): the gauges two by two, the table scrolls sideways */
@container (max-width: 560px) {
	.dk-gauges {
		grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
	}

	.dk-mem-col {
		width: 120px;
	}

	table {
		min-width: 460px;
	}
}

.dk-mem {
	display: flex;
	align-items: center;
	gap: 10px;
}

.dk-mem-bar {
	flex: 1;
	height: 5px;
	border-radius: 5px;
	background: rgb(var(--dk-ink) / 0.1);
	overflow: hidden;
}

.dk-mem-bar span {
	display: block;
	height: 100%;
	background: var(--dk-text);
}

.dk-state-dot {
	display: inline-block;
	width: 7px;
	height: 7px;
	margin-right: 7px;
	border-radius: 50%;
	background: var(--dk-muted);
}

.dk-state-dot.is-on {
	background: var(--dk-accent);
}

.dk-state-dot.is-bad {
	background: var(--dk-bad);
}

.dk-app-error {
	display: block;
	font-size: 12px;
	color: var(--dk-bad-text);
}

.dk-restart {
	height: 32px;
	padding: 0 12px;
	border: 1px solid var(--dk-edge);
	border-radius: 8px;
	background: transparent;
	font-size: 12.5px;
}

.dk-restart:disabled {
	opacity: 0.45;
	cursor: default;
}
</style>
