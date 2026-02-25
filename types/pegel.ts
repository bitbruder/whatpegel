export interface PegelWater {
  shortname: string
  longname: string
}

export interface PegelCurrentMeasurement {
  value: number
  timestamp: string
}

export interface PegelTimeseries {
  shortname?: string
  currentMeasurement?: PegelCurrentMeasurement
}

export interface PegelStation {
  uuid: string
  shortname: string
  longname: string
  water?: PegelWater
  timeseries?: PegelTimeseries[]
}

export interface WaterOption {
  title: string
  value: string
}

export interface StationOption {
  title: string
  value: string
}

export interface PegelHistoryPoint {
  value: number
  timestamp: string
}

export interface StationLevel {
  id: string
  stationName: string
  waterShortname: string
  levelCm: number
  timestamp: string
  trendValues: number[]
  isFavorite: boolean
}
