import { party } from "./adventure";
export const fabrics = [
  "",
  "#244363",
  "#72452c",
  "#2b6249",
  "",
  "#831e32",
  "#b16c2f",
];
export const skins = [
  "",
  "#e5ae7b",
  "#8aa87b",
  "#e7bb8d",
  "",
  "#c74550",
  "#a96f49",
];
export function Regalia({ day, back }: { day: number; back?: boolean }) {
  const color = fabrics[day],
    skin = skins[day];
  return (
    <g stroke="#262128" strokeWidth="1.15" strokeLinejoin="round">
      <path fill={color} d="M-19 -9L19 -9L24 10L6 14L0 8L-6 14L-24 10Z" />
      <path
        fill="#412e28"
        stroke="#ce9d61"
        d="M-20 -9Q0 -5 20 -9L20 -3Q0 1 -20 -3Z"
      />
      <path fill="#dfa95d" d="M0 -11L6 -6L0 0L-6 -6Z" />
      <path
        d="M-20 -66Q0 -76 20 -66L14 -60Q0 -55 -14 -60Z"
        fill={color}
        stroke="#c49b5c"
      />
      <path d="M-12 -67L-8 -75H8L12 -67Q0 -60 -12 -67" fill={color} />
      <g transform="translate(0 -87)">
        <path
          d="M-11 -3Q-10 -17 0 -16Q12 -15 11 0L9 8L2 14H-3L-10 7Z"
          fill={back ? "#352620" : skin}
        />
        {day === 1 && (
          <>
            <path
              fill="#9a502b"
              d="M-13 0L-7 6L0 4L8 6L12 0L13 15L6 12L3 23L-5 18L-11 20Z"
            />
            <path d="M-6 8L-4 16M0 7V18M5 9L4 14" stroke="#d99955" />
            <path
              fill="#576878"
              d="M-14 -1Q-14 -19 0 -18Q15 -17 14 1L4 -3L0 3L-4 -3Z"
            />
            <path d="M-13 -5H13M0 -18V0" stroke="#dfb06e" strokeWidth="3" />
          </>
        )}
        {day === 2 && (
          <>
            <path
              d="M-13 -6L-16 -17L-7 -13L-4 -24L3 -18L10 -20L13 -6L3 -9L-4 -5Z"
              fill="#382c2b"
            />
            <path d="M-10 6L-8 -1L-5 9M10 6L8 -1L5 9" fill="#ffeece" />
            <path d="M-12 -5L-20 -9L-11 3M12 -5L20 -9L11 3" fill={skin} />
          </>
        )}
        {day === 3 && (
          <>
            <path
              d="M-12 11L-15 -7L-10 -16L0 -20L11 -17L18 -4L12 12L8 -4L-1 -9L-9 -2Z"
              fill={color}
              stroke="#d0b77c"
            />
            <path
              d="M-9 -3L-24 -10L-13 3L-9 4M9 -3L24 -10L13 3L9 4"
              fill={skin}
            />
            <path
              d="M-11 5Q-14 -9 -2 -10L-7 4L-10 14M10 5Q10 -8 2 -10L12 -9L13 14"
              fill="#ddb562"
            />
          </>
        )}
        {day === 5 && (
          <>
            <path
              d="M-12 7Q-17 -20 0 -17Q18 -18 13 12L9 1L0 -8L-10 0Z"
              fill="#342630"
            />
            {[-1, 1].map((n) => (
              <g key={n} transform={`scale(${n} 1)`}>
                <path
                  fill="#43333b"
                  stroke="#cc9150"
                  d="M7 -8Q21 -10 16 -25Q29 -6 12 -2Z"
                />
                <path d="M12 -5L9 -10M16 -7L14 -12" stroke="#cd9b64" />
              </g>
            ))}
          </>
        )}
        {day === 6 && (
          <>
            <circle cx="0" cy="-18" r="6" fill="#372826" />
            <path d="M-11 -4Q-10 -21 0 -16Q12 -15 11 -4L1 -8Z" fill="#372826" />
            <path d="M-12 -5H12" stroke="#edb566" strokeWidth="3" />
            <path
              d="M-11 -5L-19 8L-14 6L-15 15"
              stroke={color}
              fill="none"
              strokeWidth="3"
            />
          </>
        )}
        {!back && (
          <path
            d="M-8 -1L-3 0M3 0L8 -1M-3 7H3"
            stroke="#251e20"
            strokeWidth="1.7"
          />
        )}
      </g>
    </g>
  );
}
export function Frame({ day, uid }: { day: number; uid: string }) {
  return (
    <g aria-label={party[day]}>
      <defs>
        <pattern
          id={uid + "grain"}
          width="13"
          height="17"
          patternUnits="userSpaceOnUse"
        >
          <path d="M2 1h5M8 8h3M1 12h2" stroke="#edd3a0" opacity=".07" />
        </pattern>
      </defs>
      <rect
        x="-6"
        y="-10"
        width="252"
        height="240"
        rx="9"
        fill="#302a27"
        stroke="#ac834b"
        strokeWidth="2"
      />
      <rect
        x="-6"
        y="-10"
        width="252"
        height="240"
        rx="9"
        fill={"url(#" + uid + "grain)"}
      />
      {[0, 1].map((n) => (
        <path
          key={n}
          transform={"rotate(" + n * 180 + " 120 110)"}
          d="M0 23V-3H30M210 -3H240V23M0 15L17 -3M223 -3L240 15"
          stroke="#e4c483"
          fill="none"
        />
      ))}
    </g>
  );
}
