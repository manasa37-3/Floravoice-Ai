import { BookmarkPlus, Check, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { GuidePlant, Language } from '../types';

interface PlantCareGuideViewProps {
  language: Language;
  onDataChanged: () => void;
}

const CATEGORIES = [
  'All',
  'Indoor',
  'Outdoor',
  'Flowering',
  'Medicinal',
  'Vegetable',
  'Fruit',
  'Agricultural Crop',
] as const;

export function PlantCareGuideView({ language, onDataChanged }: PlantCareGuideViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [plants, setPlants] = useState<GuidePlant[]>([]);
  const [selected, setSelected] = useState<GuidePlant | null>(null);
  const [loading, setLoading] = useState(true);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getGuide(query, category)
      .then((res) => {
        if (!active) return;
        setPlants(res.plants);
        if (res.plants.length > 0 && (!selected || !res.plants.some((p) => p.id === selected.id))) {
          setSelected(res.plants[0]);
        } else if (res.plants.length === 0) {
          setSelected(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, category]);

  async function handleAddToCollection(plant: GuidePlant) {
    const fd = new FormData();
    fd.append('name', plant.commonName);
    fd.append('scientific_name', plant.scientificName);
    fd.append('category', plant.category);
    fd.append('sunlight', plant.sunlight);
    fd.append('soil_type', plant.soilType);
    fd.append('watering_frequency_days', String(plant.wateringFrequencyDays));
    fd.append('notes', plant.description);
    await api.createPlant(fd);
    setAddedIds((prev) => ({ ...prev, [plant.id]: true }));
    onDataChanged();
  }

  return (
    <div className="space-y-6">
      {/* Search + Category Filter Bar */}
      <section className="bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">
              {language === 'te' ? 'మొక్కల సంరక్షణ గ్రంథాలయం' : 'Plant Care Guide Library'}
            </h1>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              {language === 'te'
                ? 'ఇండోర్, అవుట్‌డోర్, పువ్వులు, ఔషధ, కూరగాయలు, పండ్లు మరియు వ్యవసాయ పంటల పూర్తి సమాచారం.'
                : 'Verified horticultural reference covering indoor, outdoor, flowering, medicinal, vegetable, fruit, and agricultural crops.'}
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#6B7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                language === 'te'
                  ? 'మొక్క పేరు వెతకండి (ఉదా: తులసి, Tomato)...'
                  : 'Search by English, Telugu, or Latin name...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-[#155E3A] text-white'
                  : 'bg-[#F2F6F3] text-[#475E50] hover:bg-[#E4EFE7] hover:text-[#112619]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E8EFEA] flex items-center justify-between text-xs text-[#5A6E61]">
            <span>{plants.length} species matched</span>
            <span>Select to inspect profile</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[#5A6E61]">Loading guide...</div>
          ) : plants.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#5A6E61]">
              No matching plants found. Try clearing your search or selecting All categories.
            </div>
          ) : (
            <ul className="divide-y divide-[#EEF3EF] max-h-[620px] overflow-y-auto">
              {plants.map((plant) => {
                const isActive = selected?.id === plant.id;
                return (
                  <li key={plant.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(plant)}
                      className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                        isActive ? 'bg-[#EFF6F1]' : 'hover:bg-[#F8FBF9]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#112619]">{plant.commonName}</p>
                        <span className="text-[11px] font-mono-nums text-[#5A6E61] shrink-0">
                          Every {plant.wateringFrequencyDays}d
                        </span>
                      </div>
                      <p className="text-xs text-[#355A43] mt-0.5">{plant.teluguName}</p>
                      <p className="text-xs text-[#6B7F72] mt-1">
                        {plant.category} · <span className="italic">{plant.scientificName}</span>
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-2xl p-6 min-h-[540px]">
          {!selected ? (
            <div className="py-20 text-center text-sm text-[#5A6E61]">
              Select a plant from the directory to view complete care details.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E8EFEA]">
                <div>
                  <p className="text-xs text-[#5A6E61]">
                    {selected.category} · <span className="italic">{selected.scientificName}</span>
                  </p>
                  <h2 className="text-2xl font-semibold text-[#112619] mt-1">{selected.commonName}</h2>
                  <p className="text-sm text-[#355A43] mt-0.5">{selected.teluguName}</p>
                </div>

                <button
                  type="button"
                  disabled={addedIds[selected.id]}
                  onClick={() => handleAddToCollection(selected)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    addedIds[selected.id]
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-[#155E3A] text-white hover:bg-[#104A2D]'
                  }`}
                >
                  {addedIds[selected.id] ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Added to My Plants</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>{language === 'te' ? 'నా మొక్కలకు జోడించు' : 'Add to My Plants'}</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-sm text-[#243E2E] leading-relaxed">
                {language === 'te' ? selected.descriptionTe : selected.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="text-xs font-semibold text-[#155E3A]">Watering Requirements</p>
                  <p className="mt-1 text-xs text-[#2B4635] leading-relaxed">{selected.watering}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="text-xs font-semibold text-[#155E3A]">Sunlight Requirements</p>
                  <p className="mt-1 text-xs text-[#2B4635] leading-relaxed">{selected.sunlight}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="text-xs font-semibold text-[#155E3A]">Soil Type</p>
                  <p className="mt-1 text-xs text-[#2B4635] leading-relaxed">{selected.soilType}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="text-xs font-semibold text-[#155E3A]">Temperature Preferences</p>
                  <p className="mt-1 text-xs text-[#2B4635] leading-relaxed">{selected.temperature}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F6FAF7] border border-[#DCE8DF] space-y-2">
                <p className="text-xs font-semibold text-[#112619]">Fertilizer & Growth Stage Guidance</p>
                <p className="text-xs text-[#2B4635] leading-relaxed">{selected.fertilizer}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#155E3A]">Seedling</p>
                    <p className="text-[#455E4E] mt-0.5">{selected.fertilizerStages.seedling}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#155E3A]">Vegetative</p>
                    <p className="text-[#455E4E] mt-0.5">{selected.fertilizerStages.vegetative}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#155E3A]">Flowering / Fruiting</p>
                    <p className="text-[#455E4E] mt-0.5">{selected.fertilizerStages.floweringFruiting}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs font-semibold text-[#112619]">Common Diseases & Pests</h3>
                  <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-[#344E3D]">
                    {selected.commonDiseases.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#112619]">Maintenance Tips & Safe Remedies</h3>
                  <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-[#344E3D]">
                    {selected.maintenanceTips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                    {selected.organicRemedies.map((rem, i) => (
                      <li key={`r-${i}`}>{rem}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
