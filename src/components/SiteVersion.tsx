/** Filled in by vite.config.ts when the site is built. */
declare const __COMMIT__: string
declare const __BUILT_AT__: string

const builtAt = new Date(__BUILT_AT__)
const builtAtText = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(builtAt)

/** Which version of the site this is, to tell whether an update has gone live. */
export function SiteVersion() {
  return (
    <footer className="site-version">
      Version {__COMMIT__} · updated <time dateTime={__BUILT_AT__}>{builtAtText}</time>
    </footer>
  )
}
