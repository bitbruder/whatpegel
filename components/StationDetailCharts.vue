<script setup lang="ts">
import type { PegelHistoryPoint } from '@/types/pegel'

const props = defineProps<{
  points: PegelHistoryPoint[]
}>()

const lineWidth = 420
const lineHeight = 170
const padX = 14
const padY = 12
const yTop = computed(() => Math.round(maxValue.value))
const yBottom = computed(() => Math.round(minValue.value))

const values = computed(() => props.points.map((point) => point.value))

const minValue = computed(() => (values.value.length ? Math.min(...values.value) : 0))
const maxValue = computed(() => (values.value.length ? Math.max(...values.value) : 0))
const avgValue = computed(() => {
  if (values.value.length === 0) {
    return 0
  }

  const sum = values.value.reduce((acc, value) => acc + value, 0)
  return sum / values.value.length
})

const linePoints = computed(() => {
  if (values.value.length === 0) {
    return ''
  }

  const innerWidth = lineWidth - padX * 2
  const innerHeight = lineHeight - padY * 2
  const min = minValue.value
  const max = maxValue.value
  const range = max - min || 1

  if (values.value.length === 1) {
    const y = lineHeight / 2
    return `${padX},${y} ${lineWidth - padX},${y}`
  }

  return values.value
    .map((value, index) => {
      const x = padX + (index / (values.value.length - 1)) * innerWidth
      const y = padY + (1 - (value - min) / range) * innerHeight
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})

const areaPoints = computed(() => {
  if (!linePoints.value) {
    return ''
  }

  return `${padX},${lineHeight - padY} ${linePoints.value} ${lineWidth - padX},${lineHeight - padY}`
})

const deltas = computed(() => {
  if (values.value.length < 2) {
    return []
  }

  return values.value.slice(1).map((value, idx) => value - values.value[idx])
})

const deltaBars = computed(() => {
  if (deltas.value.length === 0) {
    return []
  }

  const width = 420
  const height = 120
  const chartPad = 10
  const baseline = height / 2
  const maxAbs = Math.max(...deltas.value.map((delta) => Math.abs(delta)), 1)
  const usableWidth = width - chartPad * 2
  const barWidth = Math.max(2, usableWidth / deltas.value.length - 1)

  return deltas.value.map((delta, index) => {
    const x = chartPad + index * (usableWidth / deltas.value.length)
    const magnitude = (Math.abs(delta) / maxAbs) * (height / 2 - chartPad)
    const y = delta >= 0 ? baseline - magnitude : baseline

    return {
      x,
      y,
      width: barWidth,
      height: magnitude,
      positive: delta >= 0
    }
  })
})

const histogramBins = computed(() => {
  if (values.value.length === 0) {
    return []
  }

  const binCount = 8
  const min = minValue.value
  const max = maxValue.value
  const range = max - min || 1
  const bins = new Array(binCount).fill(0)

  for (const value of values.value) {
    const normalized = (value - min) / range
    const index = Math.min(binCount - 1, Math.floor(normalized * binCount))
    bins[index] += 1
  }

  const maxCount = Math.max(...bins, 1)

  return bins.map((count) => ({
    count,
    ratio: count / maxCount
  }))
})

const formattedStats = computed(() => ({
  min: Math.round(minValue.value),
  max: Math.round(maxValue.value),
  avg: Math.round(avgValue.value)
}))
</script>

<template>
  <div>
    <div v-if="points.length === 0" class="text-secondary small mb-3">
      Keine historischen Daten fuer Diagramme verfuegbar.
    </div>

    <div v-else class="chart-stack">
      <div>
        <h6 class="mb-2">Verlauf (letzte 7 Tage)</h6>
        <div class="chart-legend small mb-2">
          <span class="legend-item"><i class="legend-line" /> Wasserstand (cm)</span>
          <span class="legend-item"><i class="legend-area" /> Verlaufsspanne</span>
        </div>
        <svg viewBox="0 0 420 170" class="detail-chart w-100" role="img" aria-label="Wasserstandsverlauf">
          <line x1="14" y1="158" x2="406" y2="158" class="chart-grid" />
          <text x="8" y="18" class="chart-axis-label">{{ yTop }} cm</text>
          <text x="8" y="156" class="chart-axis-label">{{ yBottom }} cm</text>
          <text x="378" y="166" class="chart-axis-label">Zeit</text>
          <polygon :points="areaPoints" class="chart-area" />
          <polyline :points="linePoints" class="chart-line" />
        </svg>
        <div class="d-flex gap-3 mt-2 small text-secondary">
          <span>Min: <strong>{{ formattedStats.min }} cm</strong></span>
          <span>Ø: <strong>{{ formattedStats.avg }} cm</strong></span>
          <span>Max: <strong>{{ formattedStats.max }} cm</strong></span>
        </div>
      </div>

      <div>
        <h6 class="mb-2">Aenderung pro Messpunkt</h6>
        <div class="chart-legend small mb-2">
          <span class="legend-item"><i class="legend-pos" /> Anstieg (cm)</span>
          <span class="legend-item"><i class="legend-neg" /> Rueckgang (cm)</span>
        </div>
        <svg viewBox="0 0 420 120" class="detail-chart w-100" role="img" aria-label="Aenderungen im Wasserstand">
          <line x1="10" y1="60" x2="410" y2="60" class="chart-grid" />
          <text x="12" y="16" class="chart-axis-label">+ cm / Intervall</text>
          <text x="12" y="112" class="chart-axis-label">- cm / Intervall</text>
          <text x="378" y="112" class="chart-axis-label">Zeit</text>
          <rect
            v-for="(bar, index) in deltaBars"
            :key="index"
            :x="bar.x"
            :y="bar.y"
            :width="bar.width"
            :height="bar.height"
            :class="bar.positive ? 'chart-bar-pos' : 'chart-bar-neg'"
          />
        </svg>
      </div>

      <div>
        <h6 class="mb-2">Verteilung der Werte</h6>
        <div class="chart-legend small mb-2">
          <span class="legend-item"><i class="legend-dist" /> Anzahl Messungen je Bereich</span>
        </div>
        <svg viewBox="0 0 420 120" class="detail-chart w-100" role="img" aria-label="Verteilung der Wasserstaende">
          <line x1="10" y1="108" x2="410" y2="108" class="chart-grid" />
          <text x="12" y="16" class="chart-axis-label">Haeufigkeit</text>
          <text x="330" y="116" class="chart-axis-label">Wasserstand (cm)</text>
          <rect
            v-for="(bin, index) in histogramBins"
            :key="index"
            :x="12 + index * 50"
            :y="108 - bin.ratio * 90"
            width="34"
            :height="Math.max(2, bin.ratio * 90)"
            class="chart-bar-dist"
          />
        </svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chart-stack {
  display: grid;
  gap: 1rem;
}

.detail-chart {
  border: 1px solid #d9e4ed;
  border-radius: 0.5rem;
  background: #f8fcff;
}

.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  color: #496377;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.legend-item i {
  display: inline-block;
  width: 14px;
  height: 8px;
  border-radius: 4px;
}

.legend-line {
  background: #0b78bd;
}

.legend-area {
  background: rgba(11, 120, 189, 0.28);
}

.legend-pos {
  background: rgba(17, 142, 84, 0.85);
}

.legend-neg {
  background: rgba(187, 59, 59, 0.85);
}

.legend-dist {
  background: rgba(11, 120, 189, 0.78);
}

.chart-axis-label {
  font-size: 10px;
  fill: #5f788a;
}

.chart-grid {
  stroke: #c9d9e8;
  stroke-width: 1;
}

.chart-line {
  fill: none;
  stroke: #0b78bd;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.chart-area {
  fill: rgba(11, 120, 189, 0.18);
}

.chart-bar-pos {
  fill: rgba(17, 142, 84, 0.85);
}

.chart-bar-neg {
  fill: rgba(187, 59, 59, 0.85);
}

.chart-bar-dist {
  fill: rgba(11, 120, 189, 0.78);
}
</style>
