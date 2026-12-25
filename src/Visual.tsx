import { Charges, Induction } from "./Physics";
import { useState } from "react";
import { BookOpen, Network, Lightbulb, ArrowRight } from "lucide-react";
import { figureFor, values, fmt } from "./figures";
import type { Session, Translate } from "./study";

function Motion({
  a,
  seconds,
  t,
  interactive,
}: {
  a: number;
  seconds: number;
  t: Translate;
  interactive: boolean;
}) {
  const [progress, set] = useState(100);
  const time = (seconds * progress) / 100;
  const { velocity, distance } = values(a, time);
  const x = 52 + progress * 2.68,
    y = 166 - progress * 1.27;
  return (
    <figure className="diagram">
      <figcaption>
        {t("वेग और समय", "Velocity and time")} <span>a = {a} m/s²</span>
      </figcaption>
      <svg
        viewBox="0 0 370 206"
        role="img"
        aria-label={t(
          "वेग बढ़ता है। रेखा के नीचे का क्षेत्रफल विस्थापन है।",
          "Velocity rises. Area under the line gives displacement.",
        )}
      >
        <g stroke="#bfd7cf" strokeDasharray="4 4">
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={
                "M52 " +
                (39 + i * 31.75) +
                " H320 M" +
                (52 + i * 67) +
                " 39V166"
              }
            />
          ))}
        </g>
        <path
          d={"M52 166 L" + x + " " + y + " V166Z"}
          fill="#92dcc4"
          opacity=".65"
        />
        <g stroke="#234849" strokeWidth="1.8" fill="none">
          <path d="M52 26V166H342M47 32l5-6 5 6M336 161l6 5-6 5" />
        </g>
        <path d="M52 166L320 39" stroke="#17786d" strokeWidth="3.5" />
        <path
          d={"M52 " + y + "H" + x + "V166"}
          fill="none"
          stroke="#cd681d"
          strokeDasharray="4 3"
        />
        <circle
          cx={x}
          cy={y}
          r="5.5"
          fill="#ed7d36"
          stroke="white"
          strokeWidth="2"
        />
        <g fontSize="13" fill="#173e3f" fontWeight="750">
          <text x="12" y="16">
            v (m/s)
          </text>
          <text x="326" y="190">
            t (s)
          </text>
          <text x="35" y="181">
            0
          </text>
          <text x="46" y="43" textAnchor="end">
            {fmt(a * seconds)}
          </text>
          <text x="312" y="185" textAnchor="end">
            {seconds}
          </text>
          {progress >= 75 && (
            <text x="243" y="146" textAnchor="middle">
              ½ × t × v
            </text>
          )}
        </g>
      </svg>
      {interactive && (
        <label>
          {t("समय बदलो", "Change time")} · {fmt(time)} s
          <input
            aria-label="Time"
            type="range"
            min="0"
            max="100"
            value={progress}
            step="1"
            onChange={(e) => set(+e.target.value)}
          />
        </label>
      )}
      <div className="formulaLine">
        v = u + at = 0 + {a} × {fmt(time)} = <b>{velocity} m/s</b>
      </div>
      <div className="formulaLine">
        s = ½at² = ½ × {a} × {fmt(time)}² = <b>{distance} m</b>
      </div>
      <p>
        {t(
          "रेखा की ढलान त्वरण है। यहाँ दिशा नहीं बदली, इसलिए त्रिभुज का क्षेत्रफल तय दूरी भी देता है।",
          "Slope gives acceleration. With no change of direction, the triangular area also gives distance.",
        )}
      </p>
    </figure>
  );
}

function Circuit({ t, interactive }: { t: Translate; interactive: boolean }) {
  const [lit, set] = useState(false);
  return (
    <figure className="diagram">
      <figcaption>
        {t("दो अलग रास्ते", "Two independent paths")} <span>V₁ = V₂</span>
      </figcaption>
      <svg
        viewBox="0 0 370 172"
        role="img"
        aria-label={t(
          "पंखा और बल्ब अलग समानांतर शाखाओं में हैं।",
          "A fan and lamp on independent parallel branches.",
        )}
      >
        <g fill="none" strokeLinecap="round" strokeWidth="3.2">
          <path stroke="#167767" d="M47 74V35H303V135H47V91" />
          <path
            stroke={lit ? "#167767" : "#8b9e9c"}
            d="M104 35V64M104 96V135"
          />
          <path stroke="#1d4447" d="M30 74h34M39 91h16" />
          <path stroke="#e88d34" d={lit ? "M104 64V96" : "M104 96L83 65"} />
          <circle cx="104" cy="64" r="3" fill="white" stroke="#d1762f" />
          <circle cx="104" cy="96" r="3" fill="white" stroke="#d1762f" />
          <circle cx="303" cy="84" r="25" stroke="#167767" fill="#d2efe5" />
          <circle
            cx="104"
            cy="117"
            r="14"
            stroke="#24494b"
            fill={lit ? "#ffca45" : "white"}
          />
          <path
            stroke="#24494b"
            strokeWidth="2"
            d="M95 108l18 18m-18 0l18-18"
          />
        </g>
        <g fill="#147466">
          {[0, 120, 240].map((n) => (
            <path
              key={n}
              transform={"rotate(" + n + " 303 84)"}
              d="M303 84C275 76 298 53 303 84"
            />
          ))}
          <circle cx="303" cy="84" r="4" />
          <path d="M224 29l10 6-10 6zm10 100l-10 6 10 6z" />
        </g>
        <g fill="#183e40" fontSize="13" fontWeight="800">
          <text x="25" y="59">
            +
          </text>
          <text x="25" y="108">
            −
          </text>
          <text x="12" y="87">
            V
          </text>
          <text x="119" y="82">
            {lit ? "ON" : "OFF"}
          </text>
          <text x="104" y="158" textAnchor="middle">
            Lamp
          </text>
          <text x="303" y="158" textAnchor="middle">
            Fan · ON
          </text>
          <text x="209" y="20" textAnchor="middle">
            I = I₁ + I₂
          </text>
        </g>
      </svg>
      {interactive && (
        <button className="quiet" aria-pressed={lit} onClick={() => set(!lit)}>
          {lit
            ? t("बल्ब बंद करो", "Turn lamp off")
            : t("बल्ब जलाओ", "Turn lamp on")}
        </button>
      )}
      <p>
        {lit
          ? t(
              "दोनों शाखाओं में धारा बह रही है। दोनों धाराएँ बराबर होना ज़रूरी नहीं।",
              "Both paths carry current. The currents can differ.",
            )
          : t(
              "स्विच खुला है, इसलिए बल्ब की धारा शून्य है। पंखे का रास्ता अभी भी पूरा है।",
              "The open switch stops lamp current. The fan still has a complete path.",
            )}
      </p>
      <p>
        {t(
          "दोनों शाखाओं के सिरों के बीच समान वोल्टेज है। कुल धारा शाखाओं की धाराओं का योग है।",
          "Each branch spans the same voltage. The supply current is the sum of branch currents.",
        )}
      </p>
    </figure>
  );
}

export function Visual({
  s,
  t,
  interactive = false,
}: {
  s: Session;
  t: Translate;
  interactive?: boolean;
}) {
  const fig = figureFor(s.part.source, s.pack, s.picture);
  if (fig.kind === "charges")
    return <Charges t={t} interactive={interactive} />;
  if (fig.kind === "induction")
    return <Induction t={t} interactive={interactive} />;
  if (fig.kind === "motion")
    return <Motion {...fig} t={t} interactive={interactive} />;
  if (fig.kind === "parallel")
    return <Circuit t={t} interactive={interactive} />;
  if (fig.kind === "art")
    return (
      <figure className="diagram art">
        <img src={"/" + fig.picture + ".svg"} alt={s.pack.title} />
        <figcaption>{s.pack.simpleEnglish}</figcaption>
      </figure>
    );
  return (
    <figure className="diagram map">
      <figcaption>
        <Network />
        {s.pack.title}
      </figcaption>
      <div className="mapNodes">
        {s.pack.words.map((w, i) => (
          <span key={i}>{w.english}</span>
        ))}
      </div>
    </figure>
  );
}
export function FlowIcon({ index }: { index: number }) {
  const Icon = [BookOpen, Lightbulb, ArrowRight][index];
  return <Icon />;
}
