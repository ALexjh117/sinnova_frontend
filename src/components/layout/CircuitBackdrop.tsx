export function CircuitBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full text-red-sinova/20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="circuitos-sinova" width="440" height="520" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="square">
              <path d="M24 36H150V110H86V190H210V250" />
              <path d="M210 250H320V150H270V70H390" />
              <path d="M86 190V310H170V400H40" />
              <path d="M250 400H360V330H300" />
              <path d="M40 430H130V360" />
              <path d="M320 150H400V220" />
              <path d="M150 36V8" />
              <path d="M390 70V40H420" />
            </g>
            <g fill="currentColor">
              <circle cx="150" cy="36" r="3.2" />
              <circle cx="150" cy="110" r="3.2" />
              <circle cx="86" cy="110" r="3.2" />
              <circle cx="86" cy="190" r="3.2" />
              <circle cx="210" cy="190" r="3.2" />
              <circle cx="210" cy="250" r="3.2" />
              <circle cx="320" cy="250" r="3.2" />
              <circle cx="320" cy="150" r="3.2" />
              <circle cx="270" cy="150" r="3.2" />
              <circle cx="270" cy="70" r="3.2" />
              <circle cx="390" cy="70" r="3.2" />
              <circle cx="170" cy="310" r="3.2" />
              <circle cx="170" cy="400" r="3.2" />
              <circle cx="40" cy="430" r="3.2" />
              <circle cx="300" cy="330" r="3.2" />
            </g>
            <rect x="228" y="286" width="54" height="32" rx="3" fill="none" stroke="currentColor" strokeWidth="1.35" />
            <path d="M242 286v-10M268 286v-10" stroke="currentColor" strokeWidth="1.35" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#circuitos-sinova)" />
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#fff_0%,rgba(255,255,255,0.88)_34%,rgba(255,255,255,0.35)_62%,transparent_80%)]" />
    </div>
  )
}
