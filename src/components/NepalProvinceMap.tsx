'use client'

export type NepalProvinceKey =
  | 'koshi'
  | 'madhesh'
  | 'bagmati'
  | 'gandaki'
  | 'lumbini'
  | 'karnali'
  | 'sudurpashchim'

export interface ProvinceMapMeta {
  key: NepalProvinceKey
  id: number
  accent: string
  labelEn: string
  labelNe: string
  cx: number
  cy: number
}

export const NEPAL_PROVINCES_META: ProvinceMapMeta[] = [
  { key: 'koshi', id: 1, accent: '#0EA5E9', labelEn: 'Koshi', labelNe: 'कोशी', cx: 562, cy: 255 },
  { key: 'madhesh', id: 2, accent: '#F59E0B', labelEn: 'Madhesh', labelNe: 'मधेश', cx: 448, cy: 280 },
  { key: 'bagmati', id: 3, accent: '#3B82F6', labelEn: 'Bagmati', labelNe: 'बागमती', cx: 416, cy: 217 },
  { key: 'gandaki', id: 4, accent: '#10B981', labelEn: 'Gandaki', labelNe: 'गण्डकी', cx: 315, cy: 165 },
  { key: 'lumbini', id: 5, accent: '#8B5CF6', labelEn: 'Lumbini', labelNe: 'लुम्बिनी', cx: 204, cy: 186 },
  { key: 'karnali', id: 6, accent: '#EC4899', labelEn: 'Karnali', labelNe: 'कर्णाली', cx: 176, cy: 94 },
  { key: 'sudurpashchim', id: 7, accent: '#EF4444', labelEn: 'Sudurpashchim', labelNe: 'सुदूरपश्चिम', cx: 72, cy: 100 },
]

/**
 * Simplified 7-province vector map of Nepal (MIT-licensed base geometry from
 * dipbazz/Nepal-map-with-7-states-in-svg, normalized to a 640x324 viewBox).
 */
const PROVINCE_PATHS: Record<NepalProvinceKey, string> = {
  koshi:
    'M544 307L546 303L549 303L551 313L556 317L563 317L569 321L572 316L578 315L584 315L590 318L597 314L602 317L605 312L609 314L613 311L616 316L623 320L628 314L629 305L635 293L634 287L630 273L624 268L620 261L625 245L624 241L626 237L624 233L632 218L636 205L628 204L627 202L610 200L608 198L599 209L595 209L594 206L590 208L587 204L579 207L575 206L575 205L571 207L562 206L555 207L544 197L523 191L522 186L518 186L515 188L509 185L505 195L509 201L509 209L507 220L495 228L483 241L484 249L482 251L491 252L495 256L493 261L491 262L493 263L494 273L483 280L499 278L509 285L512 294L528 292L531 294L538 289L544 294L541 307L544 307Z',
  madhesh:
    'M534 311L540 306L543 296L537 291L530 296L530 294L524 296L511 295L508 291L509 289L506 288L507 285L502 281L498 279L494 281L483 282L477 277L483 278L480 274L465 271L459 262L453 262L446 258L442 257L438 261L426 261L417 255L401 252L393 243L381 243L367 237L354 236L351 242L349 243L357 245L363 254L360 268L376 270L376 272L383 274L385 277L392 279L390 282L401 281L402 287L404 290L416 290L437 281L444 286L444 298L455 304L463 297L468 297L476 301L491 301L504 307L506 306L510 311L522 316L525 313L531 314L534 311Z',
  bagmati:
    'M309 237L313 236L317 231L321 231L326 236L329 235L332 240L341 242L350 240L352 235L371 237L381 242L392 242L401 251L418 254L427 259L437 259L445 256L452 258L454 260L456 259L460 261L464 268L474 269L485 276L492 273L492 264L488 262L494 257L486 252L480 251L482 247L481 242L495 225L506 219L508 211L507 202L504 197L496 201L494 199L482 195L481 184L479 181L472 187L471 192L474 198L470 201L464 200L461 198L462 193L457 189L456 185L452 179L447 178L442 164L436 173L433 174L432 170L427 168L420 168L417 172L414 172L409 171L402 167L395 167L391 169L389 174L385 177L384 184L381 186L375 185L373 193L367 199L371 205L370 208L363 209L356 204L350 208L344 208L346 213L341 218L336 218L327 221L318 229L307 229L305 235L309 237Z',
  gandaki:
    'M304 234L306 228L317 227L324 221L336 216L341 216L345 212L342 210L342 207L348 207L355 202L358 202L364 208L369 207L366 201L367 197L372 192L374 184L379 184L383 182L383 176L389 172L393 166L395 165L395 156L401 151L402 145L395 140L391 141L384 148L381 147L375 149L363 144L363 141L357 136L347 136L343 133L339 126L327 124L328 113L324 112L324 106L322 103L324 96L318 96L316 93L310 93L306 90L294 92L292 96L283 99L285 106L281 108L280 117L271 125L269 133L259 137L244 136L240 144L229 145L230 150L225 150L223 156L229 164L236 168L240 173L246 171L253 177L259 178L264 182L275 184L278 194L268 196L267 198L285 198L294 202L310 204L311 206L308 214L286 216L287 218L293 218L295 220L294 224L299 228L301 236L302 236L304 234Z',
  lumbini:
    'M105 146L98 142L81 160L81 163L91 165L93 171L100 177L100 182L104 182L104 179L108 179L113 187L125 194L129 194L144 204L146 204L150 199L157 199L162 203L169 205L187 218L208 215L211 226L211 232L245 235L255 245L258 244L262 240L261 233L278 234L298 244L301 242L298 241L298 229L296 229L292 224L293 220L285 220L283 215L307 213L310 205L301 203L293 203L286 200L281 201L275 199L265 199L265 198L268 194L277 194L277 192L274 190L274 185L263 183L259 179L251 178L246 173L238 174L235 169L226 165L221 157L224 149L228 150L227 147L229 144L239 143L242 136L237 133L223 129L213 131L210 128L203 127L198 134L201 138L200 141L197 143L192 142L198 145L199 148L186 153L181 161L182 168L187 174L184 180L175 175L161 174L157 176L153 181L140 172L137 172L133 169L134 165L126 162L105 146Z',
  karnali:
    'M271 96L267 94L263 83L261 82L257 76L252 76L252 70L248 68L245 69L243 67L237 68L232 64L228 64L226 61L218 62L211 56L207 56L209 50L202 51L202 47L197 41L192 42L179 34L165 32L168 26L161 19L161 10L152 12L125 3L118 5L118 8L116 9L107 5L109 7L107 9L108 14L106 20L100 25L96 26L97 32L110 36L112 44L113 42L123 41L129 41L137 44L136 53L133 55L130 61L131 65L137 67L138 82L132 90L126 91L121 87L114 94L114 101L118 104L118 106L110 111L108 115L116 125L121 133L120 135L115 135L107 123L102 125L98 122L91 123L82 119L76 119L82 125L85 123L87 126L92 126L100 143L126 160L134 163L134 168L153 180L156 175L161 173L175 173L183 178L186 174L181 169L182 165L180 160L184 153L197 147L190 142L196 142L199 140L199 137L196 134L203 125L211 127L213 129L226 128L238 132L240 134L248 135L259 135L268 132L270 124L278 116L279 107L283 105L282 102L272 99L271 96Z',
  sudurpashchim:
    'M6 127L14 133L17 133L18 136L22 138L26 143L32 143L37 148L36 140L43 138L45 142L49 142L52 147L56 148L58 151L63 153L67 153L67 155L75 157L78 160L97 141L92 127L90 128L87 128L85 125L81 126L73 118L79 117L90 122L99 121L102 123L108 122L116 134L119 132L108 117L107 113L117 105L112 101L112 92L114 90L122 86L126 90L132 89L135 84L137 78L134 75L136 68L130 66L129 62L132 53L135 52L136 45L127 41L115 43L111 45L111 39L107 36L95 34L92 37L84 35L76 19L68 20L65 23L65 27L56 34L55 36L49 40L43 40L38 51L30 53L26 57L30 64L29 68L24 72L22 77L19 77L20 80L16 80L21 89L20 99L16 98L18 104L16 105L11 105L7 109L8 113L2 121L3 127L6 127Z',
}

interface NepalProvinceMapProps {
  activeProvince: NepalProvinceKey | 'all'
  accent?: string
  className?: string
}

/**
 * Compact Nepal map highlighting either a single province or all 7 provinces in color.
 */
export default function NepalProvinceMap({
  activeProvince,
  accent = '#3B82F6',
  className = 'h-10 w-20',
}: NepalProvinceMapProps) {
  if (activeProvince === 'all') {
    return (
      <svg viewBox="0 0 640 324" fill="none" className={className} aria-hidden="true">
        {NEPAL_PROVINCES_META.map((prov) => (
          <path
            key={prov.key}
            d={PROVINCE_PATHS[prov.key]}
            fill={prov.accent}
            fillOpacity={0.88}
            stroke="var(--surface-primary)"
            strokeWidth={3}
            strokeLinejoin="round"
          />
        ))}
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 640 324" fill="none" className={className} aria-hidden="true">
      {NEPAL_PROVINCES_META.filter((p) => p.key !== activeProvince).map((prov) => (
        <path
          key={prov.key}
          d={PROVINCE_PATHS[prov.key]}
          fill="currentColor"
          fillOpacity={0.14}
          stroke="currentColor"
          strokeOpacity={0.32}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
      <path
        d={PROVINCE_PATHS[activeProvince]}
        fill={accent}
        fillOpacity={0.92}
        stroke={accent}
        strokeWidth={4}
        strokeLinejoin="round"
      />
    </svg>
  )
}

interface NepalFullMapWithLabelsProps {
  language: 'en' | 'ne'
  selectedProvince: NepalProvinceKey | null
  onSelectProvince: (key: NepalProvinceKey) => void
  className?: string
}

/**
 * Full interactive Nepal 7-province map with every province colored, labeled, and clickable.
 */
export function NepalFullMapWithLabels({
  language,
  selectedProvince,
  onSelectProvince,
  className = 'w-full h-auto',
}: NepalFullMapWithLabelsProps) {
  const isNe = language === 'ne'

  return (
    <svg
      viewBox="0 0 640 324"
      fill="none"
      className={className}
      role="img"
      aria-label={isNe ? 'नेपालका ७ प्रदेशहरूको नक्सा' : 'Map of Nepal with all 7 provinces marked'}
    >
      {NEPAL_PROVINCES_META.map((prov) => {
        const isSelected = selectedProvince === prov.key
        const isDimmed = selectedProvince !== null && !isSelected

        return (
          <g
            key={prov.key}
            onClick={() => onSelectProvince(prov.key)}
            className="cursor-pointer group focus:outline-none"
            role="button"
            tabIndex={0}
            aria-label={isNe ? `${prov.labelNe} (P${prov.id})` : `${prov.labelEn} (P${prov.id})`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelectProvince(prov.key)
              }
            }}
          >
            <path
              d={PROVINCE_PATHS[prov.key]}
              fill={prov.accent}
              fillOpacity={isSelected ? 0.96 : isDimmed ? 0.45 : 0.78}
              stroke="var(--surface-primary)"
              strokeWidth={isSelected ? 3.5 : 2.2}
              strokeLinejoin="round"
              style={{
                transformBox: 'fill-box',
                transformOrigin: 'center',
                transform: isSelected ? 'scale(1.015)' : 'scale(1)',
                transition: 'fill-opacity 240ms ease, stroke-width 240ms ease, transform 240ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="group-hover:[fill-opacity:1]"
            />
          </g>
        )
      })}

      {/* Province Markers & Labels rendered above polygons so no border clips text */}
      {NEPAL_PROVINCES_META.map((prov) => {
        const isSelected = selectedProvince === prov.key
        const label = isNe ? `P${prov.id} ${prov.labelNe}` : `P${prov.id} ${prov.labelEn}`
        const pillWidth = isNe ? (prov.key === 'sudurpashchim' ? 84 : 68) : prov.key === 'sudurpashchim' ? 104 : 74

        return (
          <g
            key={`label-${prov.key}`}
            onClick={() => onSelectProvince(prov.key)}
            className="cursor-pointer"
            style={{ pointerEvents: 'none' }}
          >
            <circle
              cx={prov.cx}
              cy={prov.cy - 10}
              r={isSelected ? 5 : 3.8}
              fill="#ffffff"
              stroke={prov.accent}
              strokeWidth={2.2}
              className="transition-all duration-200"
            />
            <rect
              x={prov.cx - pillWidth / 2}
              y={prov.cy - 2}
              width={pillWidth}
              height={18}
              rx={9}
              fill={isSelected ? '#0f172a' : 'rgba(15, 23, 42, 0.78)'}
              stroke={isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.35)'}
              strokeWidth={isSelected ? 1.5 : 0.9}
              className="transition-all duration-200"
            />
            <text
              x={prov.cx}
              y={prov.cy + 10.5}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="10"
              fontWeight="700"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
