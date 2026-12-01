import { useEffect } from "react";
import { AcronymTooltip } from "@/components/AcronymTooltip";
import { Link, useLocation } from "react-router";
import { ScenarioExplainer, type ScenarioData } from "@/components/ScenarioExplainer";
import { STEP_VISUALS } from "@/components/AlgorithmSteps";
import { DataChecklist } from "@/components/DataChecklist";
import {
  IconContribution,
  IconFeatures,
  IconFlags,
  IconMnn,
  IconNndr,
  IconSmd,
  IconTier,
  IconTies,
} from "@/components/SignalIcons";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";
import { MATCHER_VERSION, REPO_URL, SITE_URL } from "@/lib/about";
import { isDesktopApp } from "@/lib/platform";
import { useTheme } from "@/lib/use-theme";
import scenariosJson from "@/data/scenarios.json";

const SCENARIOS = scenariosJson as unknown as ScenarioData[];

const ALGORITHM_STEPS: Array<{ title: string; body: React.ReactNode }> = [
  {
    title: "Match columns.",
    body: (
      <>
        Columns with the same name link automatically, and you can pair others manually. You can exclude columns from matching while keeping them in the output.
      </>
    ),
  },
  {
    title: "Standardize scales.",
    body: (
      <>
        Each linked variable is converted to z-scores across both files combined so large-scale values (like income) don&apos;t dominate smaller ones (like percentages).
      </>
    ),
  },
  {
    title: "Compute distances.",
    body: (
      <>
        TETHER computes the Euclidean distance from each target row to every supplemental row across your linked variables. Smaller distance means a closer match.
      </>
    ),
  },
  {
    title: "Pick the nearest row.",
    body: (
      <>
        The closest supplemental row is selected. If multiple rows tie at the exact same distance, the first one in file order is chosen and flagged so results are reproducible.
      </>
    ),
  },
  {
    title: "Output diagnostics.",
    body: (
      <>
        Each row includes a confidence tier,{" "}
        <AcronymTooltip label="NNDR" explanation="Nearest Neighbor Distance Ratio: closest distance divided by second-closest. Lower values mean a clearer winner." />
        ,{" "}
        <AcronymTooltip label="MNN" explanation="Mutual Nearest Neighbor: whether the two rows are each other's closest match." />
        , near-miss count, ties, per-feature contributions, and dataset-level{" "}
        <AcronymTooltip label="SMD" explanation="Standardized Mean Difference: difference in means divided by spread. Values near 0 mean better balance." />
        .
      </>
    ),
  },
];

const LINK = "text-blue-600 dark:text-blue-400 underline hover:text-blue-800";

const SIGNALS: Array<{
  name: React.ReactNode;
  question: string;
  body: React.ReactNode;
  Icon: () => React.JSX.Element;
}> = [
  {
    name: "Confidence tier",
    question: "How reliable is this match?",
    Icon: IconTier,
    body: (
      <>
        <strong>Exact</strong> means a unique zero-distance match on all variables. <strong>High</strong> means a clear, mutual match with complete data. <strong>Medium</strong> and <strong>Low</strong> flag missing variables, near misses, ties, or one-sided pairings. <strong>No match</strong> means no row was assigned.
      </>
    ),
  },
  {
    name: "NNDR and near-miss count",
    question: "How clearly did the winner stand out?",
    Icon: IconNndr,
    body: (
      <>
        NNDR is the closest distance divided by the second-closest (near 0 = clear winner, near 1 = ambiguous). Near misses count how many other rows fell within the distance-ratio threshold (<a href="https://doi.org/10.1023/B:VISI.0000029664.99615.94" target="_blank" rel="noreferrer" className={LINK}>Lowe 2004</a>).
      </>
    ),
  },
  {
    name: "Mutual Nearest Neighbor (MNN)",
    question: "Does the match go both ways?",
    Icon: IconMnn,
    body: (
      <>
        Confirmed if both rows are each other&apos;s nearest neighbor. If not, the supplemental row is closer to a different target row, so check the pairing before using it (<a href="https://doi.org/10.5220/0001787803310340" target="_blank" rel="noreferrer" className={LINK}>Muja &amp; Lowe 2009</a>).
      </>
    ),
  },
  {
    name: "Variables used",
    question: "How many variables were compared?",
    Icon: IconFeatures,
    body: (
      <>
        Only values present in both rows are compared; missing values add a fixed penalty rather than being imputed.
      </>
    ),
  },
  {
    name: (
      <>
        Ties (<code>repeats</code>)
      </>
    ),
    question: "Were multiple rows equally close?",
    Icon: IconTies,
    body: (
      <>
        Number of supplemental rows at the minimum distance (1 = no tie). When tied, the first row in file order is selected and flagged.
      </>
    ),
  },
  {
    name: "Per-feature contribution",
    question: "Which variables drove the distance?",
    Icon: IconContribution,
    body: (
      <>
        Each variable&apos;s share of the total squared distance. If one variable accounts for most of a large distance, check its units or coding.
      </>
    ),
  },
  {
    name: "Standardized Mean Difference (SMD)",
    question: "Are the matched datasets balanced?",
    Icon: IconSmd,
    body: (
      <>
        Dataset-level balance per variable (not per row). |SMD| &lt; 0.10 is generally well balanced; &ge; 0.25 indicates poor balance (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3472075/" target="_blank" rel="noreferrer" className={LINK}>Austin</a>).
      </>
    ),
  },
  {
    name: "Flags",
    question: "Why was this row flagged?",
    Icon: IconFlags,
    body: (
      <>
        Short notes listing specific issues on a row (ties, missing values, high NNDR, or unconfirmed MNN).
      </>
    ),
  },
];

export default function About() {
  const theme = useTheme();
  // Client-side navigation does not scroll to a #fragment (the home page
  // links to #offline): do it once the section has rendered.
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash]);
  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-4xl p-4">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">How it works</h1>
          <div className="flex items-center gap-3">
            <ThemeToggle theme={theme} />
            <Link to="/" className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800">
              ← Home
            </Link>
          </div>
        </div>

        <p className="mb-6 text-sm text-gray-600">
          <strong>TETHER:</strong> Tying Environmental context To Human records, Ensuring Residential privacy
        </p>

        <section className="mb-6 rounded-lg border border-gray-200 bg-surface p-5">
          <h2 className="mb-1 text-lg font-semibold text-gray-900">
            The matching algorithm
          </h2>
          <p className="mb-3 text-sm text-gray-500">
            For each row in your target file, TETHER finds the closest row in the
            supplemental file using your selected variables. Geographic
            identifiers (ZIP codes, census tract IDs, GEOIDs, coordinates, and
            addresses) are blocked from matching and stripped from the output.
          </p>
          <ol className="space-y-2">
            {ALGORITHM_STEPS.map((step, i) => {
              const Visual = STEP_VISUALS[i]!;
              return (
                <li key={step.title} className="flex items-center gap-4">
                  <div className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                    {i + 1}
                  </div>
                  <div className="h-16 w-24 flex-none rounded border border-gray-100 bg-gray-50/60 p-1">
                    <Visual />
                  </div>
                  <p className="text-sm text-gray-700">
                    <strong>{step.title}</strong> {step.body}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="mb-6 rounded-lg border border-gray-200 bg-surface p-5">
          <h2 className="mb-1 text-lg font-semibold text-gray-900">
            Preparing your data
          </h2>
          <p className="mb-3 text-sm text-gray-500">
            Standardization handles differences in scale, but make sure paired
            columns use the same definitions and units.
          </p>
          <DataChecklist />
        </section>

        <section
          id="offline"
          className="mb-6 scroll-mt-4 rounded-lg border border-gray-200 bg-surface p-5"
        >
          <h2 className="mb-1 text-lg font-semibold text-gray-900">
            Offline options
          </h2>
          <p className="mb-3 text-sm text-gray-500">
            After the first page load, the Python runtime and matching engine are
            cached locally in your browser. If you work in an offline or
            air-gapped environment, you have three options:
          </p>
          <div className="grid gap-3 text-sm text-gray-700 sm:grid-cols-3">
            <div className="rounded-lg border border-gray-200 p-3">
              <h3 className="font-semibold text-gray-900">Keep this site offline</h3>
              <p className="mt-1 text-xs leading-relaxed text-gray-600">
                Wait for <em>Available offline on this device</em> in the footer. You can then use TETHER without a connection or install it from your browser menu.
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <h3 className="font-semibold text-gray-900">Desktop app</h3>
              <p className="mt-1 text-xs leading-relaxed text-gray-600">
                Install TETHER on a computer with no Internet access, including secure environments. The matching engine and runtime are bundled, so no additional downloads are needed.
              </p>
              <ul className="mt-2 space-y-1 text-xs">
                <li>
                  <a href={`${REPO_URL}/releases/latest/download/NeighborhoodMatcher-darwin-aarch64.dmg`} className={`${LINK} inline-flex items-center gap-2`}>
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <rect x="3" y="3" width="18" height="13" rx="2" /><path d="M12 16v5m-4 0h8" />
                    </svg>
                    macOS (Apple Silicon) .dmg
                  </a>
                </li>
                <li>
                  <a href={`${REPO_URL}/releases/latest/download/NeighborhoodMatcher-windows-x64-setup.exe`} className={`${LINK} inline-flex items-center gap-2`}>
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <path d="M3 5.5 11 4.4v7H3zm9-1.2L22 3v8.4H12zM3 12.5h8v7L3 18.4zm9 0h10V21l-10-1.4z" fill="currentColor" stroke="none" />
                    </svg>
                    Windows (x64) installer
                  </a>
                  <span className="text-gray-500"> — WebView2 runtime included (~220 MB)</span>
                </li>
                <li>
                  <a href={`${REPO_URL}/releases/latest`} target="_blank" rel="noreferrer" className={`${LINK} inline-flex items-center gap-2`}>
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" />
                    </svg>
                    All releases
                  </a>
                </li>
              </ul>
              <details className="mt-3 text-xs text-gray-600">
                <summary className="cursor-pointer font-medium text-gray-800">
                  Installation help
                </summary>
                <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
                  These builds are not yet code-signed. On macOS, if the first
                  launch is blocked, click <em>Done</em>, go to <em>System
                  Settings</em> → <em>Privacy &amp; Security</em>, and click{" "}
                  <em>Open Anyway</em>. You can also install via Terminal:
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-gray-700">
                  <code className="break-all">curl -fsSL {REPO_URL}/releases/latest/download/install-macos.sh | sh</code>
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-gray-500">
                  Windows SmartScreen: <em>More info</em>, then <em>Run
                  anyway</em>. Your IT department may need to approve the
                  installer first.
                </p>
              </details>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <h3 className="font-semibold text-gray-900">Host it yourself</h3>
              <p className="mt-1 text-xs leading-relaxed text-gray-600">
                Download this build for your institution’s server or intranet. It includes all dependencies and a HOSTING.txt file with setup instructions for your server administrator.
              </p>
              <p className="mt-2 text-xs">
                {/* The desktop app does not embed the zip: link the website's copy. */}
                <a
                  href={`${isDesktopApp() ? SITE_URL : "/"}offline/nbhdmatch-site-v${MATCHER_VERSION}.zip`}
                  className={LINK}
                >
                  Download the site (v{MATCHER_VERSION}, ~12 MB)
                </a>
              </p>
            </div>
          </div>
        </section>

        <details className="group mb-6 rounded-lg border border-gray-200 bg-surface">
          <summary className="flex cursor-pointer items-center gap-3 p-5 [&::-webkit-details-marker]:hidden">
            <span className="text-gray-400 transition-transform group-open:rotate-90">
              ▸
            </span>
            <span>
              <span className="block text-lg font-semibold text-gray-900">
                Quality signals
              </span>
              <span className="block text-xs text-gray-500">
                Check the confidence tier and flags first, then NNDR, MNN, and
                near misses. Per-feature contribution breaks down row distance;
                SMD summarizes balance across the full dataset.
              </span>
            </span>
          </summary>
          <dl className="grid gap-x-6 gap-y-3 px-5 pb-5 text-sm text-gray-700 sm:grid-cols-2">
            {SIGNALS.map((s, i) => (
              <div key={i} className="flex gap-3">
                <div className="h-12 w-12 flex-none rounded border border-gray-100 bg-gray-50/60 p-1">
                  <s.Icon />
                </div>
                <div>
                  <dt className="font-semibold text-gray-900">{s.name}</dt>
                  <dd className="mt-0.5">
                    <span className="text-gray-500">{s.question}</span> {s.body}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </details>

        <details className="group mb-4 rounded-lg border border-gray-200 bg-surface">
          <summary className="flex cursor-pointer items-center gap-3 p-5 [&::-webkit-details-marker]:hidden">
            <span className="text-gray-400 transition-transform group-open:rotate-90">
              ▸
            </span>
            <span>
              <span className="block text-lg font-semibold text-gray-900">
                Scenarios
              </span>
              <span className="block text-xs text-gray-500">
                Five worked examples (exact match, rounding, scale mismatch,
                ambiguous match, and unconfirmed MNN) showing the actual matcher
                output and step-by-step math.
              </span>
            </span>
          </summary>
          <div className="space-y-4 px-5 pb-5">
            {SCENARIOS.map((s, i) => (
              <ScenarioExplainer key={s.scenario_label} scenario={s} index={i} />
            ))}
          </div>
        </details>

        <SiteFooter />
      </div>
    </div>
  );
}
