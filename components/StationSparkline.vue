<script setup lang="ts">
const props = defineProps<{
  values: number[]
}>()

const width = 92
const height = 30
const padding = 2

const points = computed(() => {
  const source = props.values

  if (!source || source.length === 0) {
    return ''
  }

  if (source.length === 1) {
    const y = height / 2
    return `${padding},${y} ${width - padding},${y}`
  }

  const min = Math.min(...source)
  const max = Math.max(...source)
  const range = max - min || 1
  const innerWidth = width - padding * 2
  const innerHeight = height - padding * 2

  return source
    .map((value, index) => {
      const x = padding + (index / (source.length - 1)) * innerWidth
      const normalized = (value - min) / range
      const y = padding + (1 - normalized) * innerHeight
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})
</script>

<template>
  <div class="sparkline" aria-hidden="true">
    <svg :viewBox="`0 0 ${width} ${height}`" role="presentation" preserveAspectRatio="none">
      <polyline class="sparkline-line" :points="points" />
    </svg>
  </div>
</template>
