/** Something a visitor can open and use today. */
export interface Product {
  name: string;
  /** Two or three words, for short lists */
  kind: string;
  summary: string;
  url: string;
  /** Shown beside the link, such as an age rating */
  note?: string;
}

export interface VerticalData {
  id: string;
  name: string;
  division: string;
  tagline: string;
  humanMission: string;
  summary: string;
  description: string;
  externalLink?: string;
  externalLinkLabel?: string;
  /** Two or three words, for short lists */
  kind: string;
  products?: Product[];
  status: 'Operational' | 'Open Trial' | 'In Development' | 'R&D Phase';
  accentColor: string;
  iconName: string;
  keyInitiatives: string[];
  metrics: { label: string; value: string }[];
  impactStories: { title: string; story: string }[];
  domainFeatures: { title: string; desc: string }[];
}

export const VERTICALS: VerticalData[] = [
  {
    id: 'njure-tech',
    name: 'Njure Tech',
    division: 'Enterprise Technology & BPO',
    tagline: 'Engineering with Purpose. Elevating Human Potential.',
    humanMission:
      'We believe world-class technology should enrich communities, creating high-value engineering careers right here in Kerala while building software that removes workplace burnout.',
    summary:
      'Open-source IT management with SCRIBBLE-IT, private PDF and photo tools with Kadalas, conversational voice AI, and remote customer support and back-office operations.',
    description:
      'Njure Tech is founded on the conviction that high-tier software engineering does not require migrating away from loved ones and hometowns. Operating from Kozhikode, our engineers build resilient enterprise architectures, modern IT service management workflows with SCRIBBLE-IT, and low-latency voice AI agents designed to handle repetitive customer friction so human teams can focus on empathy and meaningful problem solving.',
    externalLink: 'https://tech.njuregroup.in',
    externalLinkLabel: 'tech.njuregroup.in',
    kind: 'IT and operations',
    products: [
      {
        name: 'SCRIBBLE-IT',
        kind: 'IT management',
        summary: 'Free, open-source IT service management for the web, Windows, macOS and Linux.',
        url: 'https://scribbleit.njuregroup.in'
      },
      {
        name: 'Kadalas',
        kind: 'PDF and photo tools',
        summary: '31 free PDF and photo tools that work inside your browser, so your files are never uploaded.',
        url: 'https://kadalas.njuregroup.in'
      },
      {
        name: 'Kurukku',
        kind: 'Link shortener',
        summary: 'Free short links with your own name, a QR code and click counts.',
        url: 'https://kurukku.njuregroup.in'
      }
    ],
    status: 'Operational',
    accentColor: '#38bdf8',
    iconName: 'Server',
    keyInitiatives: [
      'SCRIBBLE-IT Open-Source IT Management',
      'Kadalas PDF and Photo Tools',
      'Kurukku Link Shortener',
      'Conversational Voice AI & Empathy-First Support',
      'Resilient Cloud Infrastructure & Data Sovereignty',
      'Remote Customer Support, Back-Office & E-Commerce Operations'
    ],
    metrics: [
      { label: 'Uptime Reliability', value: '99.98%' },
      { label: 'ITSM Engine', value: 'SCRIBBLE-IT' },
      { label: 'Voice AI Latency', value: '<450ms' }
    ],
    impactStories: [
      {
        title: 'Retaining Local Brainpower',
        story: 'Providing ambitious regional graduates in Malabar with global-tier software careers without forcing relocation to crowded metros.'
      },
      {
        title: 'Relieving IT Burnout',
        story: 'Automating routine service desk tickets so enterprise support specialists spend time on creative human collaboration.'
      }
    ],
    domainFeatures: [
      {
        title: 'SCRIBBLE-IT ITSM Workflows',
        desc: 'A free, open-source IT Service Management platform covering incidents, requests, changes, assets and access in one place.'
      },
      {
        title: 'Conversational Voice AI',
        desc: 'Natural, multilingual voice assistants that listen with context and solve customer requests promptly.'
      },
      {
        title: 'Enterprise Cloud Operations',
        desc: 'Hybrid infrastructure and continuous reliability monitoring engineered for growing businesses.'
      }
    ]
  },
  {
    id: 'vastrathalam',
    name: 'Vastrathalam',
    division: 'Apparel & Handloom Heritage',
    tagline: 'Honoring the Hands Behind Every Thread.',
    humanMission:
      'Every weave carries the soul of a weaver. We bridge Kerala’s master artisans directly with the world, ensuring fair livelihoods, cultural pride, and timeless grace.',
    summary:
      'Authentic Kerala handlooms, festive Kasavu sarees, and bespoke ethnic attire connecting traditional weavers with modern digital commerce.',
    description:
      'Vastrathalam was born out of profound love for Kerala’s living textile traditions. Handloom weaving is not merely fabric; it is generations of inherited artistry passed down through families in Balaramapuram, Chendamangalam, and Kuthampully. By eliminating exploitative middlemen and opening a direct global digital storefront, Vastrathalam guarantees fair-trade prosperity to master weavers while delivering pure, unadulterated cotton and zari drapes to homes worldwide.',
    externalLink: 'https://vastrathalam.njuregroup.in',
    externalLinkLabel: 'vastrathalam.njuregroup.in',
    kind: 'Kerala handlooms',
    status: 'Operational',
    accentColor: '#fbbf24',
    iconName: 'Sparkles',
    keyInitiatives: [
      'Direct-From-Weaver Ethical Compensation',
      'Authentic Balaramapuram & Kasavu Collections',
      'Custom Bridal Ensembles & Made-to-Measure Tailoring',
      'Global Diaspora Cultural Delivery'
    ],
    metrics: [
      { label: 'Fair-Trade Premium', value: '100% Direct' },
      { label: 'Weaver Cooperatives', value: '24+ Active' },
      { label: 'Heritage Weaves', value: '500+ Drapes' }
    ],
    impactStories: [
      {
        title: 'Dignity for Master Weavers',
        story: 'Ensuring senior craftsmen receive the financial security and societal respect their timeless generational skills deserve.'
      },
      {
        title: 'Connecting the Diaspora',
        story: 'Bringing the warm, nostalgic scent of authentic Kasavu festive attire to Malayalis celebrating Onam and weddings across the globe.'
      }
    ],
    domainFeatures: [
      {
        title: 'Authentic Kasavu Craft',
        desc: 'Pure cotton handwoven on traditional pit looms with meticulous gold and silver zari borders, certified for authenticity.'
      },
      {
        title: 'Made-to-Measure Tailoring',
        desc: 'Personalized styling and artisan tailoring that celebrates individual fit and cultural elegance.'
      },
      {
        title: 'Direct Weaver Partnerships',
        desc: 'Sustainable direct-to-consumer infrastructure that routes commercial margins directly back into handloom communities.'
      }
    ]
  },
  {
    id: 'dozo',
    name: 'Dozo',
    division: 'Rentals & Local Helpers',
    tagline: 'Do more with Dozo.',
    humanMission:
      'The heart of any town is its local workers and shops. Dozo lets families rent what they need instead of buying it, and gives neighborhood helpers, drivers and shop owners fair, respected work.',
    summary:
      'Rent furniture, appliances, tools and event gear in Kerala by the hour, day or month, and book local helpers for delivery, loading and repairs.',
    description:
      'A cot for a visiting parent, a fridge for a rented room, chairs for a function: many things are needed for a while, not forever. With Dozo you pick the item and the dates, and we confirm stock and timing with you on WhatsApp before you pay anything. Payment is by UPI, with any refundable deposit shown separately. Local drivers deliver and collect, taking condition photos both times. Shops and individuals can rent out what sits idle, and helpers keep over 92% of what they earn on each task. Dozo is open now as a trial, in English and Malayalam.',
    externalLink: 'https://dozo.njuregroup.in',
    externalLinkLabel: 'dozo.njuregroup.in',
    kind: 'Rentals and helpers',
    status: 'Open Trial',
    accentColor: '#34d399',
    iconName: 'MapPin',
    keyInitiatives: [
      'Hourly, Daily and Monthly Rentals',
      'Local Helpers for Delivery, Loading and Repairs',
      'Income for Shops and Individuals Who List Items',
      'Booking in English and Malayalam'
    ],
    metrics: [
      { label: 'Kept by Helpers', value: '92%+' },
      { label: 'Shortest Rental', value: '1 Hour' },
      { label: 'Longest Rental', value: '3 Years' }
    ],
    impactStories: [
      {
        title: 'Rent Instead of Buying',
        story: 'Students, new families and people hosting functions can use good furniture, appliances and tools without paying the full price for them.'
      },
      {
        title: 'Fair Pay for Local Trades',
        story: 'Helpers are paid for each task and keep over 92% of it, so the person doing the work takes home the earnings.'
      }
    ],
    domainFeatures: [
      {
        title: 'Rentals Without Lock-In',
        desc: 'Furniture, appliances, electronics, tools and event gear, from one hour to three years.'
      },
      {
        title: 'Confirmed Before You Pay',
        desc: 'Stock and timing are checked with you on WhatsApp first. Refundable deposits are shown separately.'
      },
      {
        title: 'Earn With Dozo',
        desc: 'Shops and individuals can list items they own, and helpers can take paid delivery, loading and repair tasks.'
      }
    ]
  },
  {
    id: 'b-plus-energies',
    name: 'B+ Energies',
    division: 'Clean Mobility & Automotive R&D',
    tagline: 'Cleaner Skies for Our Children. Accessible Commutes for Every Family.',
    humanMission:
      'Clean energy cannot be a luxury reserved for the affluent. We engineer practical hybrid powertrains that cut everyday fuel costs for working families while preserving our green landscapes.',
    summary:
      'An automotive engineering initiative researching hybrid two-wheelers and regenerative battery systems engineered for everyday Indian roads.',
    description:
      'For millions of hardworking individuals across South India, a two-wheeler is more than transportation—it is the lifeline to employment, education, and family well-being. With fluctuating fuel prices placing a heavy burden on household budgets, B+ Energies is researching parallel hybrid motorcycle powertrains. By pairing existing fuel reliability with intelligent electric torque for stop-and-go city traffic, we target cutting commuting costs by half without requiring costly charger installations.',
    kind: 'Hybrid two-wheelers',
    status: 'R&D Phase',
    accentColor: '#60a5fa',
    iconName: 'Zap',
    keyInitiatives: [
      'Accessible Parallel Hybrid Motorcycle Prototypes',
      'Affordable Fuel-Saving Retrofit Systems',
      'Modular Swappable Battery Safety for Tropical Climates',
      'Kinetic Regenerative Urban Commute Systems'
    ],
    metrics: [
      { label: 'Target Fuel Savings', value: '45–60%' },
      { label: 'Commute Cost Cut', value: 'Immediate' },
      { label: 'Engineering Goal', value: 'Zero Range Anxiety' }
    ],
    impactStories: [
      {
        title: 'Lightening Household Budgets',
        story: 'Designing technology that keeps more money in the pockets of working parents instead of paying for rising fuel bills.'
      },
      {
        title: 'Protecting Kerala’s Lush Landscapes',
        story: 'Preserving the pristine greenery and air quality of the Western Ghats and coastal communities through practical clean transit.'
      }
    ],
    domainFeatures: [
      {
        title: 'Parallel Hybrid System',
        desc: 'An intelligent mechanical architecture where electric torque effortlessly carries stop-and-go traffic while combustion handles open highways.'
      },
      {
        title: 'Tropical-Tested Battery Engineering',
        desc: 'Thermal-safe battery modules built to withstand humid South Indian monsoon conditions and summer temperatures safely.'
      },
      {
        title: 'Accessible Maintenance',
        desc: 'Designed so trusted neighborhood motorcycle mechanics can easily service components without needing proprietary tooling.'
      }
    ]
  },
  {
    id: 'njure-entertainments',
    name: 'Njure Entertainments',
    division: 'Games & Entertainment',
    tagline: 'Play that feels like home.',
    humanMission:
      'Kerala has always known how to play, from boat races to Pallanguzhi. We make games that carry those places and pastimes, and that friends can share without buying or installing anything.',
    summary:
      'The home of every game and entertainment project in the group: True City, Funzone and Ludo with friends. All of them are free and open in your browser.',
    description:
      'Njure Entertainments brings all gaming and entertainment work in Njure Group under one name. True City: The Mirror World is a living 3D Kerala to walk, drive and work in. Funzone is a shelf of quick games for a spare minute or a long evening. Ludo with friends brings the family board online. Each one runs in the browser on a phone, tablet or computer, and each one can be played together.',
    kind: 'Games',
    products: [
      {
        name: 'True City: The Mirror World',
        kind: 'Kerala in 3D, 18+',
        summary: 'A living Kerala in your browser. Walk and drive through 49 towns, talk to people in Malayalam, rent a home, open a shop and play with friends.',
        url: 'https://play.njuregroup.in',
        note: 'Early version. 18+ for violence, crime and strong language.'
      },
      {
        name: 'Funzone',
        kind: '45 free games',
        summary: '45 games and 2,230 levels, from Kalari Fight and Boat Race to Sudoku and Pallanguzhi. Play alone, share one phone or race friends online.',
        url: 'https://funzone.njuregroup.in'
      },
      {
        name: 'Ludo with friends',
        kind: 'Online board game',
        summary: 'Ludo for two to four players. Open a table, send the link and roll, or play against the computer.',
        url: 'https://ludo.njuregroup.in'
      }
    ],
    status: 'Operational',
    accentColor: '#f472b6',
    iconName: 'Gamepad2',
    keyInitiatives: [
      'Games Set in Kerala, With Malayalam Voices',
      'Online Play With Friends',
      'Made for Phone, Tablet and Computer',
      'Free, With Nothing to Download'
    ],
    metrics: [
      { label: 'Games to Play', value: '47' },
      { label: 'Funzone Levels', value: '2,230' },
      { label: 'Towns in True City', value: '49' }
    ],
    impactStories: [
      {
        title: 'Kerala on Screen',
        story: 'True City is set in towns from across the state, with townspeople who speak Malayalam and a sun that follows the real one.'
      },
      {
        title: 'Easy to Share',
        story: 'No downloads and nothing to buy. Funzone and Ludo can be shared on a single phone when friends or family are together.'
      }
    ],
    domainFeatures: [
      {
        title: 'Open-World Play',
        desc: 'A 3D Kerala with homes to rent, shops to open and streets to share with other players.'
      },
      {
        title: 'Quick Games',
        desc: 'Live action, puzzles, one-minute games and board games, each playable alone or online.'
      },
      {
        title: 'Family Favourites',
        desc: 'Ludo, Snakes and Ladders and Pallanguzhi, ready to play with people near or far.'
      }
    ]
  }
];
