import { useState } from "react";
import type { Translate } from "./study";

export function Charges({
  t,
  interactive,
}: {
  t: Translate;
  interactive: boolean;
}) {
  const [positive, set] = useState(true);
  return (
    <figure className="diagram">
      <figcaption>
        {t("आवेश और विद्युत क्षेत्र", "Charge and electric field")}
        <span>E = F / q₀</span>
      </figcaption>
      <svg
        viewBox="0 0 364 191"
        role="img"
        aria-label={t(
          "धन आवेश का क्षेत्र बाहर की ओर है।",
          "Field of a positive source points outwards.",
        )}
      >
        <g transform="translate(101 94)">
          <circle
            r="60"
            stroke="#699e91"
            strokeWidth="1.6"
            strokeDasharray="4 4"
            fill="#e1f3eb"
          />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={"rotate(" + 45 * i + ")"}>
              <path d="M19 0H84" stroke="#177060" strokeWidth="2" />
              <path d="M84 0L74 -5V5Z" fill="#177060" />
            </g>
          ))}
          <circle r="20" fill="#db6741" />
          <text
            textAnchor="middle"
            y="8"
            fontWeight="800"
            fontSize="25"
            fill="white"
          >
            +
          </text>
        </g>
        <g fill="#174647" fontSize="13" fontWeight="800" textAnchor="middle">
          <text x="269" y="39">
            Test charge
          </text>
          <circle
            cx="268"
            cy="94"
            r="16"
            fill={positive ? "#db6741" : "#3475ab"}
          />
          <text x="268" y="101" fontSize="23" fill="white">
            {positive ? "+" : "−"}
          </text>
          <path
            d={
              positive
                ? "M287 94H348M339 88L348 94L339 100"
                : "M249 94H198M207 88L198 94L207 100"
            }
            stroke="#9c4225"
            strokeWidth="3"
            fill="none"
          />
          <text x={positive ? 320 : 220} y="80">
            F
          </text>
          <text x="268" y="141">
            {positive ? "Repulsion" : "Attraction"}
          </text>
          <text x="268" y="166" fill="#177060">
            F = qE
          </text>
        </g>
      </svg>
      {interactive && (
        <div className="tabs">
          {[true, false].map((x) => (
            <button
              key={String(x)}
              aria-pressed={x === positive}
              onClick={() => set(x)}
            >
              {x ? "+ Positive" : "− Negative"}
            </button>
          ))}
        </div>
      )}
      <p>
        {positive
          ? t(
              "दोनों धन आवेश हैं। दाएँ वाले को दूर की ओर धक्का मिलता है।",
              "Both charges are positive, so the test charge is pushed away.",
            )
          : t(
              "ऋण आवेश पर बल क्षेत्र की उलटी दिशा में है। वह धन आवेश की ओर खिंचता है।",
              "The negative test charge feels a force opposite to the field, towards the positive charge.",
            )}
      </p>
      <p>
        {t(
          "हरे तीर केवल बीच के धन आवेश का क्षेत्र दिखाते हैं। बिंदीदार घेरा एक काल्पनिक बंद गोले का कटाव है।",
          "Green arrows show the field from the source alone. The dashed circle is a slice of an imaginary closed sphere.",
        )}
      </p>
      <p>
        <b>Φ = Qᵢₙ / ε₀</b> ·{" "}
        {t(
          "गाउस के नियम में कुल बाहरी फ्लक्स अंदर के आवेश से तय होता है। अकेले बिंदु आवेश के चारों ओर इस गोले पर क्षेत्र का परिमाण हर जगह एक जैसा है।",
          "Gauss’s law relates net outward flux to enclosed charge. For the source alone, symmetry makes the field strength equal everywhere on this centred sphere.",
        )}
      </p>
    </figure>
  );
}
export function Induction({
  t,
  interactive,
}: {
  t: Translate;
  interactive: boolean;
}) {
  const [direction, set] = useState(1);
  const offset = direction * 21;
  return (
    <figure className="diagram">
      <figcaption>
        {t("चुंबक और कुंडली", "Magnet and coil")}
        <span>EMF = −N ΔΦ / Δt</span>
      </figcaption>
      <svg
        viewBox="0 0 366 197"
        role="img"
        aria-label={t(
          "चुंबक की चाल के साथ मीटर का संकेत बदलता है।",
          "Moving a magnet changes the meter reading.",
        )}
      >
        <g
          transform={"translate(" + offset + " 0)"}
          fontWeight="800"
          textAnchor="middle"
        >
          <path d="M28 71H83V113H28Z" fill="#386fa7" />
          <path d="M83 71H138V113H83Z" fill="#d9573b" />
          <g fill="white" fontSize="19">
            <text x="55" y="99">
              S
            </text>
            <text x="110" y="99">
              N
            </text>
          </g>
          {direction !== 0 && (
            <path
              stroke="#226654"
              strokeWidth="3.2"
              fill="none"
              d={
                direction > 0
                  ? "M49 50H118M108 43L118 50L108 57"
                  : "M118 50H49M59 43L49 50L59 57"
              }
            />
          )}
        </g>
        <g stroke="#3c9a81" strokeWidth="1.8" fill="none" strokeDasharray="5 3">
          {[-1, 0, 1].map((n) => (
            <path
              key={n}
              d={
                "M" +
                (138 + offset) +
                " " +
                (92 + n * 11) +
                " Q235 " +
                (92 + n * 35) +
                " 326 " +
                (92 + n * 12)
              }
            />
          ))}
        </g>
        <g stroke="#b2642b" strokeWidth="4.3" fill="none">
          <path d="M185 126V168H220M313 126V168H278" />
          {Array.from({ length: 9 }, (_, i) => (
            <ellipse key={i} cx={185 + 16 * i} cy="92" rx="10.5" ry="36" />
          ))}
        </g>
        <g textAnchor="middle" fill="#143f40" fontSize="13" fontWeight="800">
          <text x="249" y="35">
            Coil
          </text>
          <text x="81" y="143">
            Magnet
          </text>
          <circle
            cx="249"
            cy="163"
            r="30"
            fill="white"
            stroke="#305b59"
            strokeWidth="2.5"
          />
          <text x="249" y="148" fontSize="10">
            0
          </text>
          <path
            d="M229 157Q249 141 269 157"
            fill="none"
            stroke="#79a8a1"
            strokeWidth="2"
          />
          <path
            d={
              "M249 176L" +
              (249 + direction * 17) +
              " " +
              (direction === 0 ? 150 : 158)
            }
            stroke="#e16c37"
            strokeWidth="3.5"
          />
          <circle cx="249" cy="176" r="4" />
        </g>
      </svg>
      {interactive && (
        <div className="tabs">
          {[1, 0, -1].map((d) => (
            <button
              key={d}
              aria-pressed={direction === d}
              onClick={() => set(d)}
            >
              {d === 1
                ? t("पास लाओ", "Approach")
                : d === 0
                  ? t("रोको", "Stop")
                  : t("दूर ले जाओ", "Move away")}
            </button>
          ))}
        </div>
      )}
      <p>
        {direction === 0
          ? t(
              "चुंबक और कुंडली स्थिर हैं। फ्लक्स बदलना बंद हुआ तो मीटर शून्य पर आ गया।",
              "With magnet and coil held still, the flux stops changing. The meter returns to zero.",
            )
          : direction > 0
            ? t(
                "चुंबक पास आता है तो फ्लक्स बढ़ता है। बंद कुंडली में धारा का क्षेत्र इस बढ़ोतरी का विरोध करता है।",
                "Approach increases magnetic flux. Current in the closed coil creates a field that opposes this increase.",
              )
            : t(
                "दूर जाने पर फ्लक्स घटता है। धारा उलटती है ताकि उसका क्षेत्र इस कमी का विरोध करे।",
                "As the magnet recedes, flux falls. The current reverses to oppose that decrease.",
              )}
      </p>
      <p>
        {t(
          "लेंज़ का नियम फ्लक्स में बदलाव के विरोध को बताता है। स्थिर क्षेत्र में भी कुंडली घुमाने पर फ्लक्स बदल सकता है। खुली कुंडली में भी EMF हो सकती है, पर लगातार धारा के लिए पूरा रास्ता चाहिए।",
          "Lenz’s law concerns the change in flux. Rotating a coil can change flux even in a steady field. An open coil can have an emf, but sustained current needs a closed path.",
        )}
      </p>
    </figure>
  );
}
