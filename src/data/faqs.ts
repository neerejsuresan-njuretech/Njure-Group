export interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

export const FAQS: FAQItem[] = [
  {
    category: 'Corporate Overview',
    question: "What is Njure Group and how do its four operating divisions collaborate?",
    answer:
      "Njure Group is a diversified enterprise ecosystem headquartered in Vattoli Bazar, Balussery, Kozhikode, Kerala. We operate across four high-impact divisions: enterprise technology (Njure Tech), handloom heritage apparel (Vastrathalam), hyperlocal community trade (Dozo), and sustainable mobility engineering (B+ Energies). Each venture functions with operational independence while sharing core technological infrastructure, strategic capital, and our guiding ethos of human dignity."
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
    category: 'Hyperlocal Commerce',
    question: "What makes the Dozo platform different from conventional gig economy apps?",
    answer:
      "Unlike platforms that penalize gig workers with opaque algorithmic scoring and steep 25–40% commissions, Dozo is being designed so that local electricians, plumbers, and neighborhood merchants keep over 92% of their service earnings, with digital escrow payments and matching within 5 kilometers. The platform is still in development and has not launched yet."
  },
  {
    category: 'Clean Mobility',
    question: "What is the engineering focus of B+ Energies' hybrid motorcycle initiative?",
    answer:
      "B+ Energies is developing an indigenous parallel hybrid powertrain for two-wheelers. By utilizing intelligent electric torque in stop-and-go urban traffic and high-efficiency combustion for highway cruising, our prototypes target a 45–60% reduction in daily commuting fuel expenses for middle-class families without range anxiety."
  },
  {
    category: 'Headquarters & Partnerships',
    question: "Where is the corporate headquarters located, and can we schedule an executive meeting?",
    answer:
      "Our registered corporate headquarters is located at Vattoli Bazar, Balussery, Kozhikode, Kerala — PIN 673612. We welcome strategic dialogues with prospective technology partners, institutional investors, and community organizations. Meetings can be scheduled through our corporate inquiries page."
  }
];
