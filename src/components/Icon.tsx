const paths = {
  tree: (
    <>
      <circle cx="12" cy="5" r="3.3" />
      <circle cx="4.5" cy="18.5" r="3.3" />
      <circle cx="19.5" cy="18.5" r="3.3" />
      <path d="m6 15.5 4.5-7.6m3 0 4.5 7.6" />
    </>
  ),
  moon: <path d="M20.9 13.6A9 9 0 1 1 10.4 3.1a7.1 7.1 0 0 0 10.5 10.5Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  arrow: <path d="M3 12h17m-7-7 7 7-7 7" />,
  back: <path d="M21 12H4m7-7-7 7 7 7" />,
  shuffle: (
    <path d="M3 6h2c5 0 7 12 12 12h4m-3 3 3-3-3-3M3 18h2c2 0 3-1 4-3m6-9h6m-3-3 3 3-3 3M14.5 6q-1 0-1.8 1.5" />
  ),
  list: (
    <>
      <path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1" />
      <circle cx="3" cy="5" r=".6" />
      <circle cx="3" cy="12" r=".6" />
      <circle cx="3" cy="19" r=".6" />
    </>
  ),
  right: <path d="m9 5 7 7-7 7" />,
  left: <path d="m15 5-7 7 7 7" />,
  mark: <path d="M5 21V4q0-2 2-2h10q2 0 2 2v17l-7-4.5Z" />,
  check: <path d="m5 12 5 5L20 6" />,
  x: <path d="m6 6 12 12M6 18 18 6" />,
  bulb: <path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9H9Zm1 4h4" />,
  play: <path d="M5 4q0-2 2-1l13 8q1 1 0 2L7 21q-2 1-2-1Z" />,
  reset: <path d="M3 4v6h6M3 10a9 9 0 1 1 2 8" />,
  file: <path d="M14 2H5v20h14V7l-5-5v5h5M8 11h8m-8 4h6" />,
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 5V3H3v13h2" />
    </>
  ),
  code: <path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" />,
  layers: <path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5" />,
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
