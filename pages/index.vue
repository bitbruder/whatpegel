<script setup lang="ts">
const {
  selectedStationIds,
  stationOptions,
  selectedStations,
  initFavorites,
  toggleFavorite,
  getStationById,
  getHistoryByStationId,
  loading,
  error,
  fetchStations
} = usePegel()

const stationSearch = ref('')
const activeStationId = ref<string | null>(null)

onMounted(() => {
  initFavorites()
  fetchStations()
})

const filteredStationOptions = computed(() => {
  const query = stationSearch.value.trim().toLowerCase()
  if (!query) {
    return stationOptions.value
  }

  return stationOptions.value.filter((option) => option.title.toLowerCase().includes(query))
})

const visibleStationOptions = computed(() => filteredStationOptions.value.slice(0, 120))
const hiddenOptionCount = computed(() =>
  Math.max(0, filteredStationOptions.value.length - visibleStationOptions.value.length)
)

function isSelected(stationId: string) {
  return selectedStationIds.value.includes(stationId)
}

function toggleStation(stationId: string, checked: boolean) {
  if (checked) {
    if (!selectedStationIds.value.includes(stationId)) {
      selectedStationIds.value = [...selectedStationIds.value, stationId]
    }
    return
  }

  selectedStationIds.value = selectedStationIds.value.filter((id) => id !== stationId)
}

function openStationModal(stationId: string) {
  activeStationId.value = stationId
}

function closeStationModal() {
  activeStationId.value = null
}

const activeStationLevel = computed(() =>
  selectedStations.value.find((station) => station.id === activeStationId.value) || null
)

const activeStation = computed(() =>
  activeStationId.value ? getStationById(activeStationId.value) : null
)

const activeStationHistory = computed(() =>
  activeStationId.value ? getHistoryByStationId(activeStationId.value) : []
)

const activeStationTimeseries = computed(() => {
  if (!activeStation.value?.timeseries) {
    return []
  }

  return activeStation.value.timeseries
    .filter((series) => !!series.currentMeasurement)
    .map((series) => ({
      shortname: series.shortname || 'Unbekannt',
      value: series.currentMeasurement?.value,
      timestamp: series.currentMeasurement?.timestamp || ''
    }))
})

const formattedUpdatedAt = (timestamp: string) => {
  return new Intl.DateTimeFormat('de-DE', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(new Date(timestamp))
}
</script>

<template>
  <main class="app-shell">
    <div class="container py-4 py-md-5 app-wrap">
      <header>
        <h1 class="river-title">WhatPegel</h1>
        <p class="river-subtitle">Pegelstand direkt nach Station suchen</p>
      </header>

      <section class="card river-card shadow-sm">
        <div class="card-body">
          <label for="station-search" class="form-label fw-semibold">Stationen</label>
          <input
            id="station-search"
            v-model="stationSearch"
            type="search"
            class="form-control"
            placeholder="Stationen suchen"
            :disabled="loading || stationOptions.length === 0"
          >

          <div class="station-picker list-group mt-2">
            <label
              v-for="option in visibleStationOptions"
              :key="option.value"
              class="list-group-item list-group-item-action d-flex align-items-center gap-2"
            >
              <input
                class="form-check-input mt-0"
                type="checkbox"
                :checked="isSelected(option.value)"
                @change="toggleStation(option.value, ($event.target as HTMLInputElement).checked)"
              >
              <span class="small">{{ option.title }}</span>
            </label>
          </div>

          <p v-if="hiddenOptionCount > 0" class="helper-text mt-2 mb-0 small">
            +{{ hiddenOptionCount }} weitere Stationen. Suche verfeinern, um mehr zu sehen.
          </p>
        </div>

        <div class="card-body border-top">
          <div v-if="loading" class="d-flex align-items-center gap-2 helper-text">
            <div class="spinner-border spinner-border-sm text-primary" role="status" aria-hidden="true" />
            <span>Lade Messstellen...</span>
          </div>

          <div v-else-if="error" class="alert alert-danger mb-0" role="alert">
            {{ error }}
          </div>

          <p v-else-if="selectedStationIds.length === 0" class="helper-text mb-0">
            Bitte eine oder mehrere Stationen auswaehlen.
          </p>

          <ul v-else-if="selectedStations.length > 0" class="list-group result-list">
            <li
              v-for="station in selectedStations"
              :key="station.id"
              class="list-group-item result-item"
              @click="openStationModal(station.id)"
            >
              <div class="d-flex justify-content-between align-items-start gap-3">
                <div>
                  <div class="station-title-row">
                    <button
                      type="button"
                      class="btn btn-link favorite-btn p-0 text-decoration-none"
                      :aria-label="station.isFavorite ? 'Favorit entfernen' : 'Als Favorit markieren'"
                      @click.stop="toggleFavorite(station.id)"
                    >
                      {{ station.isFavorite ? '★' : '☆' }}
                    </button>
                    <span class="fw-semibold">{{ station.stationName }}</span>
                  </div>
                  <small class="helper-text">
                    {{ station.waterShortname }} • Aktualisiert: {{ formattedUpdatedAt(station.timestamp) }}
                  </small>
                </div>
                <div class="metric-wrap">
                  <StationSparkline :values="station.trendValues" />
                  <span class="level-badge">{{ station.levelCm }} cm</span>
                </div>
              </div>
            </li>
          </ul>

          <p v-else class="helper-text mb-0">
            Keine aktuellen Wasserstaende fuer die Auswahl gefunden.
          </p>
        </div>
      </section>
    </div>

    <div
      v-if="activeStation && activeStationLevel"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="station-modal-title"
      @click.self="closeStationModal"
    >
      <div class="modal-dialog modal-dialog-scrollable modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 id="station-modal-title" class="modal-title">
              {{ activeStation.longname || activeStation.shortname }}
            </h5>
            <button type="button" class="btn-close" aria-label="Close" @click="closeStationModal" />
          </div>
          <div class="modal-body">
            <div class="row g-3 mb-3">
              <div class="col-12 col-md-6">
                <div class="small text-secondary">Station</div>
                <div>{{ activeStation.longname || activeStation.shortname }}</div>
              </div>
              <div class="col-12 col-md-6">
                <div class="small text-secondary">UUID</div>
                <div class="text-break">{{ activeStation.uuid }}</div>
              </div>
              <div class="col-12 col-md-6">
                <div class="small text-secondary">Fluss</div>
                <div>
                  {{ activeStation.water?.longname || activeStation.water?.shortname || 'Unbekannt' }}
                </div>
              </div>
              <div class="col-12 col-md-6">
                <div class="small text-secondary">Aktueller Wasserstand</div>
                <div>{{ activeStationLevel.levelCm }} cm</div>
              </div>
              <div class="col-12">
                <div class="small text-secondary">Stand</div>
                <div>{{ formattedUpdatedAt(activeStationLevel.timestamp) }}</div>
              </div>
            </div>

            <h6>Aktuelle Messreihen</h6>
            <ul class="list-group mb-3">
              <li
                v-for="series in activeStationTimeseries"
                :key="`${activeStation.uuid}-${series.shortname}`"
                class="list-group-item d-flex justify-content-between align-items-center"
              >
                <div>
                  <strong>{{ series.shortname }}</strong>
                  <div class="small text-secondary">
                    {{ formattedUpdatedAt(series.timestamp) }}
                  </div>
                </div>
                <span>{{ series.value }}</span>
              </li>
              <li v-if="activeStationTimeseries.length === 0" class="list-group-item">
                Keine aktuellen Messreihen verfuegbar.
              </li>
            </ul>

            <h6>Diagramme</h6>
            <StationDetailCharts :points="activeStationHistory" />

            <h6>Stations-Rohdaten</h6>
            <pre class="station-json mb-0">{{ JSON.stringify(activeStation, null, 2) }}</pre>
          </div>
        </div>
      </div>
    </div>
    <div v-if="activeStation && activeStationLevel" class="modal-backdrop fade show" />
  </main>
</template>
