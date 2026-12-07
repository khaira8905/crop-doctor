import type { ClassId, CropId } from '../data/catalog'
import type { Diagnosis, Status } from './diagnose'

export interface HistoryEntry {
  id: string
  /** ISO 8601 time of the check. */
  at: string
  crop: CropId
  status: Status
  classId: ClassId | null
  confidence: number | null
  /** Confidence band shown at the time. Missing in checks saved before December 2026. */
  band?: Diagnosis['confidence']
  /** The crop the farmer picked, when the photo looked like another crop (`crop`). */
  pickedCrop?: CropId
  /** For not_a_crop: what the photo seemed to show. */
  looksLike?: string
  thumb: string
}

const KEY = 'crop-doctor:history'
const MAX = 20

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    const list = raw ? (JSON.parse(raw) as HistoryEntry[]) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function addHistory(entry: HistoryEntry): HistoryEntry[] {
  const list = [entry, ...loadHistory()].slice(0, MAX)
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Storage full: keep the newest few.
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 5)))
  }
  return list
}

export function clearHistory() {
  localStorage.removeItem(KEY)
}
