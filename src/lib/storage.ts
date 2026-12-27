/** Keep in sync with the inline theme script in index.html. */
const PREFIX = 'puzzles:'

function read<T>(area: () => Storage, key: string, fallback: T, isValid: (value: unknown) => value is T): T {
  try {
    const raw = area().getItem(PREFIX + key)
    if (raw === null) return fallback
    const value: unknown = JSON.parse(raw)
    return isValid(value) ? value : fallback
  } catch {
    return fallback
  }
}

function write(area: () => Storage, key: string, value: unknown): void {
  try {
    area().setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage may be full or disabled (private browsing); the game still works without it.
  }
}

function remove(area: () => Storage, key: string): void {
  try {
    area().removeItem(PREFIX + key)
  } catch {
    // See write.
  }
}

// Just naming a storage area can throw where it is blocked, so that is left to the functions above.
const local = () => localStorage
const tab = () => sessionStorage

/** Reads a JSON value from localStorage, falling back when it is missing, invalid or blocked. */
export const readStored = <T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T =>
  read(local, key, fallback, isValid)
export const writeStored = (key: string, value: unknown): void => write(local, key, value)
export const removeStored = (key: string): void => remove(local, key)

/** The same for this browser tab only: it survives a reload, but other tabs don't see it. */
export const readTabStored = <T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T =>
  read(tab, key, fallback, isValid)
export const writeTabStored = (key: string, value: unknown): void => write(tab, key, value)
export const removeTabStored = (key: string): void => remove(tab, key)

export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'

export const isInteger = (value: unknown): value is number => Number.isInteger(value)
