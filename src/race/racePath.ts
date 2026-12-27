import { normalizeCode } from './protocol'

export const RACE_PATH = '/race'

export const isRacePath = (pathname: string) => pathname === RACE_PATH || pathname.startsWith(`${RACE_PATH}/`)

/** The code in an invitation link such as /race/tiger, or '' without one. */
export const codeInPath = (pathname: string) => normalizeCode(pathname.slice(RACE_PATH.length + 1))

export const inviteLink = (code: string) => `${window.location.origin}${RACE_PATH}/${code.toLowerCase()}`
