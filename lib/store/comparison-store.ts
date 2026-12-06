"use client"

import { useSyncExternalStore } from "react"
import { toast } from "sonner"

export interface PropertyForComparison {
  id: string
  title: string
  price: number
  location: string
  area: string
  bedrooms: number
  bathrooms: number
  size: number
  property_type: "sale" | "rent"
  thumbnail_url?: string
}

interface ComparisonState {
  properties: PropertyForComparison[]
  addProperty: (property: PropertyForComparison) => void
  removeProperty: (propertyId: string) => void
  clearProperties: () => void
  isInComparison: (propertyId: string) => boolean
  count: () => number
  canAddMore: () => boolean
}

const STORAGE_KEY = "property-comparison-storage"
const MAX_COMPARISONS = 4
const listeners = new Set<() => void>()
let properties: PropertyForComparison[] = []
let hydrated = false

function persist() {
  if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(properties))
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return
  hydrated = true
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]")
    if (Array.isArray(saved)) properties = saved.slice(0, MAX_COMPARISONS)
  } catch {
    properties = []
  }
}

function emit() {
  persist()
  listeners.forEach((listener) => listener())
}

function state(): ComparisonState {
  hydrate()
  return {
    properties,
    addProperty(property) {
      if (properties.some((item) => item.id === property.id)) return toast.error("Property already in comparison")
      if (properties.length >= MAX_COMPARISONS) return toast.error(`Maximum ${MAX_COMPARISONS} properties can be compared`)
      properties = [...properties, property]
      emit()
      toast.success("Property added to comparison")
    },
    removeProperty(propertyId) {
      properties = properties.filter((item) => item.id !== propertyId)
      emit()
      toast.success("Property removed from comparison")
    },
    clearProperties() {
      properties = []
      emit()
      toast.success("Comparison list cleared")
    },
    isInComparison: (propertyId) => properties.some((item) => item.id === propertyId),
    count: () => properties.length,
    canAddMore: () => properties.length < MAX_COMPARISONS,
  }
}

let snapshot = state()
function getSnapshot() {
  const next = state()
  if (next.properties !== snapshot.properties) snapshot = next
  return snapshot
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useComparisonStore<T = ComparisonState>(selector: (value: ComparisonState) => T = (value) => value as T) {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return selector(current)
}
