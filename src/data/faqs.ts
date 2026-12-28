export interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

export const FAQS: FAQItem[] = [
  {
    category: 'Corporate Overview',
    question: "What is Njure Group and how do its five operating divisions collaborate?",
    answer:
      "Njure Group is a diversified enterprise ecosystem headquartered in Vattoli Bazar, Balussery, Kozhikode, Kerala. We operate across five divisions: enterprise technology (Njure Tech), handloom heritage apparel (Vastrathalam), rentals and local helpers (Dozo), sustainable mobility engineering (B+ Energies), and games and entertainment (Njure Entertainments). Each venture functions with operational independence while sharing core technological infrastructure, strategic capital, and our guiding ethos of human dignity."
  },
  {
    category: 'Enterprise Technology',
    question: "How can businesses collaborate with Njure Tech for ITSM automation and Voice AI?",
    answer:
      "Njure Tech builds SCRIBBLE-IT, an open-source IT Service Management platform, alongside conversational voice AI and remote customer support and back-office operations. Try SCRIBBLE-IT at scribbleit.njuregroup.in, request an operations proposal at tech.njuregroup.in, or write to our corporate desk."
  },
  {
    category: 'Handloom Heritage',
    question: "How does Vastrathalam ensure 100% fair trade and authenticity for Kerala weavers?",
    answer:
      "We bypass exploitative middlemen by partnering directly with master weaver cooperatives in Balaramapuram, Chendamangalam, and Kuthampully. Every Kasavu saree and ethnic drape is certified for authenticity, and sales margins flow directly into artisan household bank accounts. Discover the collections at vastrathalam.njuregroup.in."
  },
  {
    category: 'Everyday Tools',
    question: "What is Kadalas, and are my files safe with it?",
    answer:
      "Kadalas is a set of 31 free PDF and photo tools by Njure Tech, for jobs such as merging, compressing and signing PDFs or preparing form photos. The tools work inside your browser, so your files stay on your device and are never uploaded. The site is free with ads. Open it at kadalas.njuregroup.in."
  },
  {
    category: 'Rentals & Local Helpers',
    question: "What is Dozo, and can I use it now?",
    answer:
      "Dozo rents out furniture, appliances, electronics, tools and event gear in Kerala by the hour, day or month, and connects households with local helpers for delivery, loading and repairs. Stock and timing are confirmed on WhatsApp before you pay, and helpers keep over 92% of what they earn. It is open now as a trial at dozo.njuregroup.in."
  },
  {
    category: 'Clean Mobility',
    question: "What is the engineering focus of B+ Energies' hybrid motorcycle initiative?",
    answer:
      "B+ Energies is developing an indigenous parallel hybrid powertrain for two-wheelers. By utilizing intelligent electric torque in stop-and-go urban traffic and high-efficiency combustion for highway cruising, our prototypes target a 45–60% reduction in daily commuting fuel expenses for middle-class families without range anxiety."
  },
  {
    category: 'Games & Entertainment',
    question: "What does Njure Entertainments make?",
    answer:
      "Njure Entertainments is the home of every game and entertainment project in the group. It makes True City: The Mirror World, a 3D Kerala to walk and drive through (18+, at play.njuregroup.in), Funzone, with 45 quick games (funzone.njuregroup.in), and Ludo with friends (ludo.njuregroup.in). All three are free and run in the browser."
  },
  {
    category: 'Headquarters & Partnerships',
    question: "Where is the corporate headquarters located, and can we schedule an executive meeting?",
    answer:
      "Our registered corporate headquarters is located at Vattoli Bazar, Balussery, Kozhikode, Kerala — PIN 673612. We welcome strategic dialogues with prospective technology partners, institutional investors, and community organizations. Meetings can be scheduled through our corporate inquiries page."
  }
];
