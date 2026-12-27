export type VariantCohort = 'helium-pure' | 'helium-impeccable' | 'deepseek-impeccable';

export interface VariantMeta {
  id: string;
  num: string;
  title: string;
  cohort: VariantCohort;
  model: string;
  impeccable: boolean;
  polarity: 'light' | 'dark' | 'saturated';
  tagline: string;
  thoughtProcess: string;
  palette: [string, string, string, string];
}

export const VARIANTS: readonly VariantMeta[] = [
  {
    id: '01-dhaka-parlor',
    num: '01',
    title: 'Dhaka Afternoon Parlor',
    cohort: 'helium-pure',
    model: 'Gemini Helium',
    impeccable: false,
    polarity: 'light',
    tagline: 'Sunlit verandah linen, brass tea-tray accents, and classic ivory playing cards.',
    thoughtProcess: 'Treats 29 as a warm Sunday afternoon game among family on a shaded Dhaka verandah rather than a dark gambling app. High-contrast forest & crimson pips on cream cardstock.',
    palette: ['#F5EFE2', '#1D4636', '#B84A39', '#C89B3C']
  },
  {
    id: '02-midnight-casino',
    num: '02',
    title: 'Velvet Salon',
    cohort: 'helium-pure',
    model: 'Gemini Helium',
    impeccable: false,
    polarity: 'dark',
    tagline: 'Deep emerald baize oval, champagne rails, and theatrical overhead table lighting.',
    thoughtProcess: 'Leans into high-stakes tactile cardroom drama with a curved felt oval, spotlight falloff, smoked glass auction console, and weighted brass trim.',
    palette: ['#0B3429', '#165C47', '#E3C06E', '#F8F3E6']
  },
  {
    id: '03-kinetic-arcade',
    num: '03',
    title: 'Arcade Pop 29',
    cohort: 'helium-pure',
    model: 'Gemini Helium',
    impeccable: false,
    polarity: 'saturated',
    tagline: 'Joyful daylight cobalt & tangerine with chunky tactile buttons and bouncy throws.',
    thoughtProcess: 'Breaks away from solemn cardroom tropes into an energetic party-game spirit with sticker badges, buoyant card arcs, crisp white cards, and instant celebratory feedback.',
    palette: ['#1E5EFF', '#FF6B2C', '#FFF7E8', '#15192B']
  },
  {
    id: '04-scandi-minimal',
    num: '04',
    title: 'Nordic Paper & Ink',
    cohort: 'helium-pure',
    model: 'Gemini Helium',
    impeccable: false,
    polarity: 'light',
    tagline: 'Calm Swiss-Nordic gallery grid, whisper hairlines, and razor-sharp vermilion focus.',
    thoughtProcess: 'Eliminates ornament completely so card ranks, trump state, and turn order read in under a second at any distance. Asymmetric editorial proportions and effortless clarity.',
    palette: ['#F3F2EE', '#181A1F', '#D93B2B', '#E5E2D9']
  },
  {
    id: '05-midnight-neon',
    num: '05',
    title: 'Synthwave Card Club',
    cohort: 'helium-pure',
    model: 'Gemini Helium',
    impeccable: false,
    polarity: 'dark',
    tagline: 'Late-night plum-indigo lounge with holographic cyan & magenta foil edges.',
    thoughtProcess: 'Reimagines 29 as an after-hours futuristic esports tabletop with crisp vector geometry, subtle perspective tilt, glowing active-turn rings, and jewel-toned card suits.',
    palette: ['#0E0B1F', '#1CE8F5', '#FF3CAC', '#F4F1FF']
  },
  {
    id: '06-kantha-atelier',
    num: '06',
    title: 'Kantha Loom & Indigo',
    cohort: 'helium-impeccable',
    model: 'Gemini Helium',
    impeccable: true,
    polarity: 'saturated',
    tagline: 'Drenched Bengal indigo cloth, raw khadi panels, turmeric gold & madder thread.',
    thoughtProcess: 'Rooted authentically in Bengali textile craft (Nakshi Kantha). Uses indigo as a true drenched field with running-stitch geometry, woodblock-inspired court cards, and zero dark-casino clichés.',
    palette: ['#16233E', '#F4EDE0', '#DF9D1F', '#C13D2F']
  },
  {
    id: '07-bazaar-poster',
    num: '07',
    title: 'Calcutta Letterpress',
    cohort: 'helium-impeccable',
    model: 'Gemini Helium',
    impeccable: true,
    polarity: 'light',
    tagline: 'Mid-century lithograph matchbox poster with saffron parchment and Prussian ink.',
    thoughtProcess: 'Borrows the bold fearless color blocking and double-ruled typography of vintage South Asian playing-card boxes and cinema posters—every button feels inked on heavy board.',
    palette: ['#F2E4C6', '#C83222', '#173A63', '#155B40']
  },
  {
    id: '08-obsidian-vault',
    num: '08',
    title: 'Horology Brass Salon',
    cohort: 'helium-impeccable',
    model: 'Gemini Helium',
    impeccable: true,
    polarity: 'dark',
    tagline: 'Swiss watchmaker slate, brushed aged brass bezel, and precision dial bidding.',
    thoughtProcess: 'Frames the trick arena like a mechanical chronograph dial where turn countdown sweeps the bezel ring and tabular numbers anchor every score and contract calculation.',
    palette: ['#141618', '#D4A853', '#EFE9DA', '#252930']
  },
  {
    id: '09-botanical-garden',
    num: '09',
    title: 'Monsoon Courtyard',
    cohort: 'helium-impeccable',
    model: 'Gemini Helium',
    impeccable: true,
    polarity: 'light',
    tagline: 'Sun-washed celadon limestone, botanical pine, lotus rose, and calm water ripples.',
    thoughtProcess: 'Designed for relaxed eye-comfort during long sessions under natural daylight. Replaces harsh borders with layered limestone tints, pressed-leaf suit marks, and fluid ripple wins.',
    palette: ['#EDF0E6', '#1F4237', '#C8525E', '#B58221']
  },
  {
    id: '10-crimson-theater',
    num: '10',
    title: 'Mahogany Velvet Opera',
    cohort: 'helium-impeccable',
    model: 'Gemini Helium',
    impeccable: true,
    polarity: 'saturated',
    tagline: 'Drenched oxblood velvet, antique gilt proscenium, and candlelit ivory cards.',
    thoughtProcess: 'Turns each hand into a three-act parlor performance: auction as overture, trump reveal as the curtain rise, and final trick scoring under a warm gilt spotlight.',
    palette: ['#2D0E16', '#E8C170', '#FAF3E6', '#561A29']
  },
  {
    id: '11-ds-brutalist-zine',
    num: '11',
    title: 'Risograph Zine 29',
    cohort: 'deepseek-impeccable',
    model: 'DeepSeek V4.1 Flash',
    impeccable: true,
    polarity: 'light',
    tagline: 'Newsprint zine energy with fluorescent coral & cobalt risograph overprint.',
    thoughtProcess: 'Explores fearless print-zine asymmetry, stamped score badges, stark editorial typography, and tactile card edges straight out of an independent art fair.',
    palette: ['#F4F0E8', '#FF4D4D', '#1B4DFF', '#141414']
  },
  {
    id: '12-ds-maritime-chart',
    num: '12',
    title: 'Hooghly Chartroom',
    cohort: 'deepseek-impeccable',
    model: 'DeepSeek V4.1 Flash',
    impeccable: true,
    polarity: 'light',
    tagline: 'Antique river cartography, Admiralty navy ink, and compass-rose trick arena.',
    thoughtProcess: 'Charts each trick like a plotting table with crisp compass vectors, latitude-ruled score ledger, signal-brass indicators, and finely etched monochrome card geometry.',
    palette: ['#EDE8D8', '#122B40', '#B87A2B', '#A83832']
  },
  {
    id: '13-ds-terracotta-modern',
    num: '13',
    title: 'Bauhaus Clay',
    cohort: 'deepseek-impeccable',
    model: 'DeepSeek V4.1 Flash',
    impeccable: true,
    polarity: 'light',
    tagline: 'Geometric modernism with warm clay, cobalt, ochre, and architectural seat blocks.',
    thoughtProcess: 'Applies strict primary shapes and modular grid discipline to a trick-taking game so every rank, suit, and contract reads as pure geometric clarity.',
    palette: ['#F7F3EC', '#C8553D', '#264E86', '#E0A42F']
  },
  {
    id: '14-ds-moonlit-tea',
    num: '14',
    title: 'Midnight Chai Tapri',
    cohort: 'deepseek-impeccable',
    model: 'DeepSeek V4.1 Flash',
    impeccable: true,
    polarity: 'dark',
    tagline: 'Roasted-tea espresso, glowing amber lantern light, and mint ceramic coasters.',
    thoughtProcess: 'Channels the warmth of a late-night roadside chai stall where friends deal rounds under a hanging amber bulb—cozy, social, and deeply grounded.',
    palette: ['#1C1511', '#F4A93B', '#5CC0A5', '#F7ECDB']
  },
  {
    id: '15-ds-tokyo-kissaten',
    num: '15',
    title: 'Showa Kissaten Salon',
    cohort: 'deepseek-impeccable',
    model: 'DeepSeek V4.1 Flash',
    impeccable: true,
    polarity: 'saturated',
    tagline: '1970s walnut jazz-coffee house, cream vinyl sleeves, and emerald felt.',
    thoughtProcess: 'Blends warm walnut wood tones, analog VU-meter turn timing, emerald café table felt, and restrained Japanese-modernist typography into a timeless card sanctuary.',
    palette: ['#2B1E18', '#EFE5D3', '#1A5E4B', '#D6453A']
  }
];
