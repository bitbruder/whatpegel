import type { PegelHistoryPoint, PegelStation, StationLevel, StationOption } from '@/types/pegel'

const API_BASE = 'https://www.pegelonline.wsv.de/webservices/rest-api/v2'
const STATIONS_ENDPOINT = `${API_BASE}/stations.json?includeTimeseries=true&includeCurrentMeasurement=true`
const HISTORY_START = 'P7D'
const FAVORITES_STORAGE_KEY = 'whatpegel:favorites'

export function usePegel() {
  const selectedStationIds = ref<string[]>([])
  const stations = ref<PegelStation[]>([])
  const historyByStationId = ref<Record<string, PegelHistoryPoint[]>>({})
  const favoriteStationIds = ref<string[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const stationOptions = computed<StationOption[]>(() => {
    const favoriteSet = new Set(favoriteStationIds.value)

    return stations.value
      .map((station) => {
        const stationName = station.longname || station.shortname
        const waterName = station.water?.longname || station.water?.shortname || 'Unbekanntes Gewaesser'
        const isFavorite = favoriteSet.has(station.uuid)

        return {
          value: station.uuid,
          title: `${isFavorite ? '★ ' : ''}${stationName} (${waterName})`,
          isFavorite
        }
      })
      .sort(
        (a, b) =>
          Number(b.isFavorite) - Number(a.isFavorite) || a.title.localeCompare(b.title, 'de')
      )
      .map(({ value, title }) => ({ value, title }))
  })

  const selectedStations = computed<StationLevel[]>(() => {
    if (selectedStationIds.value.length === 0) {
      return []
    }

    return stations.value
      .filter((station) => selectedStationIds.value.includes(station.uuid))
      .map((station) => {
        const waterSeries = station.timeseries?.find((series) => series.shortname === 'W')
        const fallbackSeries = station.timeseries?.find((series) => !!series.currentMeasurement)
        const measurement = waterSeries?.currentMeasurement || fallbackSeries?.currentMeasurement

        if (!measurement) {
          return null
        }

        return {
          id: station.uuid,
          stationName: station.longname || station.shortname,
          waterShortname: station.water?.shortname || '',
          levelCm: measurement.value,
          timestamp: measurement.timestamp,
          trendValues: (historyByStationId.value[station.uuid] || []).map((point) => point.value),
          isFavorite: favoriteStationIds.value.includes(station.uuid)
        }
      })
      .filter((entry): entry is StationLevel => !!entry)
      .sort(
        (a, b) =>
          Number(b.isFavorite) - Number(a.isFavorite) || a.stationName.localeCompare(b.stationName, 'de')
      )
  })

  function initFavorites() {
    if (!import.meta.client) {
      return
    }

    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY)
      if (!raw) {
        return
      }

      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        favoriteStationIds.value = parsed.filter((id): id is string => typeof id === 'string')
      }
    } catch {
      favoriteStationIds.value = []
    }
  }

  function isFavorite(stationId: string) {
    return favoriteStationIds.value.includes(stationId)
  }

  function toggleFavorite(stationId: string) {
    if (isFavorite(stationId)) {
      favoriteStationIds.value = favoriteStationIds.value.filter((id) => id !== stationId)
      return
    }

    favoriteStationIds.value = [...favoriteStationIds.value, stationId]
  }

  async function fetchStationHistory(stationId: string) {
    if (Object.prototype.hasOwnProperty.call(historyByStationId.value, stationId)) {
      return
    }

    const endpoint = `${API_BASE}/stations/${stationId}/W/measurements.json?start=${HISTORY_START}`

    try {
      const response = await $fetch<PegelHistoryPoint[]>(endpoint)
      const trendValues = response.filter((entry) => Number.isFinite(entry.value) && !!entry.timestamp)

      historyByStationId.value = {
        ...historyByStationId.value,
        [stationId]: trendValues
      }
    } catch {
      historyByStationId.value = {
        ...historyByStationId.value,
        [stationId]: []
      }
    }
  }

  async function fetchHistoriesForSelection() {
    const missingStationIds = selectedStationIds.value.filter(
      (stationId) => !Object.prototype.hasOwnProperty.call(historyByStationId.value, stationId)
    )

    if (missingStationIds.length === 0) {
      return
    }

    await Promise.allSettled(missingStationIds.map((stationId) => fetchStationHistory(stationId)))
  }

  async function fetchStations() {
    loading.value = true
    error.value = null

    try {
      const response = await $fetch<PegelStation[]>(STATIONS_ENDPOINT)
      stations.value = response

      if (favoriteStationIds.value.length > 0) {
        const validStationIds = new Set(stations.value.map((station) => station.uuid))
        favoriteStationIds.value = favoriteStationIds.value.filter((id) => validStationIds.has(id))
      }

      if (selectedStationIds.value.length === 0) {
        if (favoriteStationIds.value.length > 0) {
          selectedStationIds.value = [...favoriteStationIds.value]
          await fetchHistoriesForSelection()
        } else {
          const mannheimRhineStation = stations.value.find((station) => {
            const stationName = (station.longname || station.shortname || '').toLowerCase()
            const waterName = (station.water?.longname || station.water?.shortname || '').toLowerCase()

            return stationName.includes('mannheim') && waterName.includes('rhein')
          })

          if (mannheimRhineStation) {
            selectedStationIds.value = [mannheimRhineStation.uuid]
            await fetchHistoriesForSelection()
          }
        }
      }
    } catch (err) {
      stations.value = []
      error.value = err instanceof Error ? err.message : 'Fehler beim Laden der Pegel.'
    } finally {
      loading.value = false
    }
  }

  function getStationById(stationId: string) {
    return stations.value.find((station) => station.uuid === stationId) || null
  }

  function getHistoryByStationId(stationId: string) {
    return historyByStationId.value[stationId] || []
  }

  watch(
    selectedStationIds,
    () => {
      void fetchHistoriesForSelection()
    },
    { deep: true }
  )

  watch(
    favoriteStationIds,
    (ids) => {
      if (!import.meta.client) {
        return
      }

      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids))
    },
    { deep: true }
  )

  return {
    selectedStationIds,
    stationOptions,
    selectedStations,
    favoriteStationIds,
    loading,
    error,
    initFavorites,
    isFavorite,
    toggleFavorite,
    fetchStations,
    getStationById,
    getHistoryByStationId
  }
}
