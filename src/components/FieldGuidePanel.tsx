import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import heritageKiteImg from '../assets/images/wau_helang_heritage_1794763132654.jpg';
import { ANATOMY_PARTS, MODULE_METADATA, WAU_COMPARISONS } from '../data/wauGuideData';
import type { AnatomyPartId, WauModule } from '../lib/wauLogic';
import { WauAnatomyDiagram } from './WauAnatomyDiagram';

interface FieldGuidePanelProps {
  activeTab: Exclude<WauModule, 'identity' | 'off_topic'>;
  selectedPart: AnatomyPartId;
  onChangeTab: (tab: Exclude<WauModule, 'identity' | 'off_topic'>) => void;
  onSelectPart: (part: AnatomyPartId) => void;
  onAskWira: (question: string) => void;
}

export function FieldGuidePanel({
  activeTab,
  selectedPart,
  onChangeTab,
  onSelectPart,
  onAskWira,
}: FieldGuidePanelProps) {
  const [imgError, setImgError] = useState(false);

  const activePartData =
    ANATOMY_PARTS.find((p) => p.id === selectedPart) ?? ANATOMY_PARTS[0];

  return (
    <aside
      aria-label="Wau Helang Field Guide"
      className="flex flex-col rounded-3xl border-2 border-[#F59E0B]/55 bg-[#FFFDF5]/95 shadow-lg overflow-hidden backdrop-blur-sm"
    >
      <div className="bg-gradient-to-r from-[#E0F2FE] via-[#FFFDF5] to-[#FEF3C7] px-5 pt-4 pb-3.5">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#0F5E72]">
              Interactive Companion
            </p>
            <h2 className="font-serif text-xl font-bold text-[#0F5E72] mt-0.5">
              Wau Helang Field Guide
            </h2>
          </div>
          <span className="font-mono text-xs tabular-nums font-semibold text-[#92400E]">
            05 Modules
          </span>
        </div>
      </div>

      <div className="batik-divider border-y border-[#FDE68A]" aria-hidden="true" />

      <div className="p-4 sm:p-5">
        {/* Segmented module tabs */}
        <div
          role="tablist"
          aria-label="Field guide sections"
          className="flex items-center gap-1.5 overflow-x-auto rounded-full bg-[#E0F2FE] p-1.5"
        >
          {MODULE_METADATA.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onChangeTab(tab.id)}
                className={`min-h-[36px] flex-1 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#0F5E72] text-white shadow-xs'
                    : 'text-[#0F5E72] hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-3.5">
          {activeTab === 'anatomy' && (
            <>
              <WauAnatomyDiagram
                selectedPart={selectedPart}
                onSelectPart={onSelectPart}
              />

              <div className="rounded-2xl border-2 border-[#FDE68A] bg-white p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#92400E]">
                      <span>{activePartData.malayTerm}</span>
                      <span aria-hidden="true">·</span>
                      <span>Anatomy Detail</span>
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[#0F5E72] mt-0.5">
                      {activePartData.name}
                    </h3>
                  </div>
                </div>

                <dl className="divide-y divide-[#FEF3C7] text-sm">
                  <div className="py-1.5">
                    <dt className="text-xs font-semibold text-[#78716C]">
                      Traditional Material
                    </dt>
                    <dd className="text-[#1C1917] mt-0.5">
                      {activePartData.material}
                    </dd>
                  </div>
                  <div className="py-1.5">
                    <dt className="text-xs font-semibold text-[#78716C]">
                      Flight &amp; Cultural Function
                    </dt>
                    <dd className="text-[#44403C] mt-0.5 leading-relaxed">
                      {activePartData.functionText}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => onAskWira(activePartData.promptQuestion)}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0F5E72] to-[#0E7490] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
                >
                  <span>Ask Helmi about {activePartData.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {activeTab === 'heritage' && (
            <div className="space-y-4">
              <figure className="overflow-hidden rounded-2xl border-2 border-[#BAE6FD] bg-[#E0F2FE]">
                {!imgError ? (
                  <img
                    src={heritageKiteImg}
                    alt="Traditional crimson and gold Malaysian Wau Helang eagle kite soaring above green paddy fields in Kelantan"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div className="aspect-[4/3] flex flex-col items-center justify-center bg-[#E0F2FE] p-6 text-center">
                    <span className="font-serif text-lg text-[#0F5E72]">
                      Wau Helang over Kelantan
                    </span>
                    <span className="text-xs text-[#57534E] mt-1">
                      Traditional East Coast harvest flight
                    </span>
                  </div>
                )}
                <figcaption className="px-3.5 py-2 text-xs text-[#57534E] border-t border-[#BAE6FD] bg-white">
                  Fig. 1 — Post-harvest Wau Helang flight in coastal Malay breeze
                </figcaption>
              </figure>

              <div className="space-y-2">
                <h3 className="font-serif text-base font-bold text-[#0F5E72]">
                  Comparison Across Traditional Wau
                </h3>
                <div className="divide-y divide-[#E0F2FE] rounded-2xl border-2 border-[#BAE6FD] bg-white">
                  {WAU_COMPARISONS.map((wau) => (
                    <div key={wau.name} className="p-3 text-xs space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-bold text-[#0F5E72]">
                          {wau.name}
                        </span>
                        <span className="text-[#78716C]">{wau.region}</span>
                      </div>
                      <p className="text-[#44403C] leading-relaxed">
                        {wau.signatureFeature}. {wau.culturalMeaning}.
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskWira('How does Wau Helang differ from Wau Bulan in history and meaning?')
                }
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0F5E72] to-[#0E7490] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
              >
                <span>Compare with Helmi</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {activeTab === 'making' && (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-[#FDE68A] bg-white p-4 space-y-3">
                <h3 className="font-serif text-base font-bold text-[#0F5E72]">
                  Traditional Craft Specifications
                </h3>
                <dl className="divide-y divide-[#FEF3C7] text-xs">
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#78716C]">Beginner Wingspan</dt>
                    <dd className="font-mono tabular-nums font-medium text-[#1C1917]">
                      90 – 120 cm
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#78716C]">Festival Wingspan</dt>
                    <dd className="font-mono tabular-nums font-medium text-[#1C1917]">
                      180 – 250 cm
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#78716C]">Primary Frame</dt>
                    <dd className="font-medium text-[#1C1917]">
                      Cured buluh duri bamboo
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#78716C]">Carving &amp; Glue</dt>
                    <dd className="font-medium text-[#1C1917]">
                      Pisau raut knife · Starch paste
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border-2 border-[#BAE6FD] bg-[#F0F9FF] p-4 text-xs text-[#44403C] space-y-2 leading-relaxed">
                <p className="font-bold text-[#0F5E72]">
                  How Helmi consults on making a wau
                </p>
                <p>
                  Share your crafting skill level, budget, materials on hand, and
                  whether the kite is for flying or wall display. Helmi walks you
                  through sizing and steps one question at a time.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskWira('I want to make my own Wau Helang from scratch. Where should I start?')
                }
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0F5E72] to-[#0E7490] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
              >
                <span>Start Making Consultation</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {activeTab === 'flying' && (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-[#BAE6FD] bg-white p-4 space-y-3">
                <h3 className="font-serif text-base font-bold text-[#0F5E72]">
                  Flight Envelope &amp; Diagnostics
                </h3>
                <dl className="divide-y divide-[#E0F2FE] text-xs">
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#57534E]">Ideal Wind Speed</dt>
                    <dd className="font-mono tabular-nums font-bold text-[#0F5E72]">
                      8 – 25 km/h
                    </dd>
                  </div>
                  <div className="py-2 space-y-1">
                    <dt className="font-semibold text-[#1C1917]">Spins or Loops</dt>
                    <dd className="text-[#57534E]">
                      Check uneven wing stiffness, off-centre teraju bridle, or short tail.
                    </dd>
                  </div>
                  <div className="py-2 space-y-1">
                    <dt className="font-semibold text-[#1C1917]">Dives Nose-First</dt>
                    <dd className="text-[#57534E]">
                      Bridle tied too high on spine, or tail drag is too light for gusts.
                    </dd>
                  </div>
                  <div className="py-2 space-y-1">
                    <dt className="font-semibold text-[#1C1917]">Fails to Lift</dt>
                    <dd className="text-[#57534E]">
                      Breeze too gentle, bridle tied too low, or covering paper too heavy.
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B] space-y-1.5 leading-relaxed">
                <p className="font-bold">Mandatory Flying Safety</p>
                <p>
                  Fly only in wide open fields, harvested paddies, or coastal
                  beaches far from power lines, airports, busy roads, and storms.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskWira('My Wau Helang keeps spinning and diving when I launch it.')
                }
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0F5E72] to-[#0E7490] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
              >
                <span>Diagnose Flight Issue with Helmi</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {activeTab === 'recommendation' && (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-[#FDE68A] bg-white p-4 space-y-3">
                <h3 className="font-serif text-base font-bold text-[#0F5E72]">
                  Purpose Matching Matrix
                </h3>
                <div className="divide-y divide-[#FEF3C7] text-xs">
                  <div className="py-2.5 space-y-1">
                    <div className="font-bold text-[#0F5E72]">Learning to Fly</div>
                    <p className="text-[#57534E]">
                      90 to 120 centimetre wingspan, lightweight tissue covering, generous tail for forgiving balance.
                    </p>
                  </div>
                  <div className="py-2.5 space-y-1">
                    <div className="font-bold text-[#0F5E72]">Wall Display or Gift</div>
                    <p className="text-[#57534E]">
                      Compact handcrafted Wau Helang highlighting fine gold batik dots and layered sobek patterns.
                    </p>
                  </div>
                  <div className="py-2.5 space-y-1">
                    <div className="font-bold text-[#0F5E72]">Festival or Competition</div>
                    <p className="text-[#57534E]">
                      180 centimetre or wider cured bamboo frame fitted with a tuned busur humming bow.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskWira('Can you help me choose the best Wau Helang size and style for my needs?')
                }
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0F5E72] to-[#0E7490] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
              >
                <span>Get a Tailored Recommendation</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
