import type { AnatomyPartId, WauModule } from '../lib/wauLogic';

export interface AnatomyPart {
  id: AnatomyPartId;
  name: string;
  malayTerm: string;
  material: string;
  functionText: string;
  promptQuestion: string;
}

export interface WauComparisonItem {
  name: string;
  region: string;
  signatureFeature: string;
  culturalMeaning: string;
}

export const ANATOMY_PARTS: AnatomyPart[] = [
  {
    id: 'kepala',
    name: 'Eagle Head',
    malayTerm: 'Kepala Helang',
    material: 'Shaped bamboo frame with cream and gold kite paper',
    functionText:
      'Forms the proud forward silhouette of the eagle, guiding airflow cleanly onto the upper wing span.',
    promptQuestion: 'What is the role and symbolism of the eagle head on a Wau Helang?',
  },
  {
    id: 'tulang',
    name: 'Central Spine',
    malayTerm: 'Tulang Belakang',
    material: 'Seasoned buluh duri (cured spiny bamboo)',
    functionText:
      'Backbone running from beak to tail that resists bending under strong gusts while anchoring the cross-spars.',
    promptQuestion: 'Why is seasoned bamboo used for the spine and frame of a Wau Helang?',
  },
  {
    id: 'sayap',
    name: 'Crimson Batik Wings',
    malayTerm: 'Sayap & Kulit Sobek',
    material: 'Lightweight kertas wau (tissue paper) with hand-carved gold dots',
    functionText:
      'Symmetrical cambered wings catch upward lift while intricate sobek layering balances visual heritage with featherlight weight.',
    promptQuestion: 'How are the red wings and gold batik patterns crafted on a Wau Helang?',
  },
  {
    id: 'busur',
    name: 'Humming Bow',
    malayTerm: 'Busur / Dengung',
    material: 'Curved bamboo strip tensioned with dried pandan or palm leaf ribbon',
    functionText:
      'Vibrates in steady winds between eight and twenty-five kilometres per hour to produce the iconic resonant hum across the fields.',
    promptQuestion: 'How does the humming bow or busur work on a traditional wau?',
  },
  {
    id: 'teraju',
    name: 'Three-Point Bridle',
    malayTerm: 'Teraju',
    material: 'Braided cotton or nylon cord tied at spine and wing spar intersections',
    functionText:
      'Controls the angle of attack. Tying slightly higher pitches the nose down in brisk wind; slightly lower aids lift in light breezes.',
    promptQuestion: 'How do I adjust the teraju bridle if my wau keeps diving or failing to lift?',
  },
  {
    id: 'ekor',
    name: 'Golden Tail',
    malayTerm: 'Ekor Helang',
    material: 'Carved bamboo fan frame with flowing golden paper streamers',
    functionText:
      'Provides balanced aerodynamic drag behind the centre of pressure so the kite flies steadily without spinning.',
    promptQuestion: 'How does the golden tail keep a Wau Helang stable in flight?',
  },
];

export const WAU_COMPARISONS: WauComparisonItem[] = [
  {
    name: 'Wau Helang',
    region: 'Kelantan, Terengganu, Perlis & Kedah',
    signatureFeature: 'Outstretched eagle wings, cream eagle head with gold beak, golden tail',
    culturalMeaning: 'Courage, sharp vision, and guardian spirit above harvest fields',
  },
  {
    name: 'Wau Bulan',
    region: 'Kelantan (National Icon)',
    signatureFeature: 'Broad crescent-moon lower tail shaped like a half moon',
    culturalMeaning: 'Harmony, prosperity, and Malaysian royal heritage',
  },
  {
    name: 'Wau Kucing',
    region: 'Kelantan & Terengganu',
    signatureFeature: 'Sitting cat silhouette with pointed ears and curved back',
    culturalMeaning: 'Playful village folklore and rhythmic humming flight',
  },
  {
    name: 'Wau Merak',
    region: 'Johor & East Coast',
    signatureFeature: 'Fanned peacock plume tail rich with floral sobek cut-outs',
    culturalMeaning: 'Grace, beauty, and ceremonial artistry',
  },
  {
    name: 'Wau Jalur Gemilang',
    region: 'Nationwide Malaysia',
    signatureFeature: 'Fourteen alternating stripes and crescent-star national motif',
    culturalMeaning: 'National unity flown at Merdeka and international festivals',
  },
];

export const MODULE_METADATA: Array<{ id: Exclude<WauModule, 'identity' | 'off_topic'>; label: string; shortTitle: string }> = [
  { id: 'anatomy', label: 'Anatomy', shortTitle: 'Design & Parts' },
  { id: 'heritage', label: 'Heritage', shortTitle: 'Origin & Culture' },
  { id: 'making', label: 'Making', shortTitle: 'Craft Guide' },
  { id: 'flying', label: 'Flying', shortTitle: 'Flight Clinic' },
  { id: 'recommendation', label: 'Choose', shortTitle: 'Kite Matcher' },
];

export const STARTER_PROMPTS: string[] = [
  'Tell me about Wau Helang heritage',
  'My kite keeps spinning in the wind',
  'Help me build a beginner wau',
  'Who are you and what do you look like?',
];
