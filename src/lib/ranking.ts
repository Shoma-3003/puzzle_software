import { Difficulty, RankingData, RankingEntry } from '../types/puzzle'

const STORAGE_KEY = 'photo-puzzle-ranking'
const MAX_ENTRIES = 10

export function loadRanking(): RankingData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function saveRankingEntry(entry: RankingEntry): number {
  const data = loadRanking()
  const list = data[entry.difficulty] ?? []
  list.push(entry)
  list.sort((a, b) => b.score - a.score)
  data[entry.difficulty] = list.slice(0, MAX_ENTRIES)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  return list.findIndex(e => e === list.find(x => x.score === entry.score && x.date === entry.date)) + 1
}

export function getRankingByDifficulty(difficulty: Difficulty): RankingEntry[] {
  return loadRanking()[difficulty] ?? []
}
