/**
 * Selected Work content — copy transcribed verbatim from the Figma file
 * (work-grid cards, node 1:104 / 1:147 / 1:123 / 1:395). Thumbnails are
 * placeholders (`image: null`) until real exported images are supplied —
 * the source cards are flattened screenshot mockups, not live UI, so there
 * is nothing faithful to extract yet.
 */

export interface Project {
  id: string;
  title: string;
  description: string;
  tags: string[];
  image: string;
  /** Case-study page. No URLs exist in the design or data yet — see the TODOs below. */
  href: string;
  /** When true the card shows a "Coming Soon" status and the link is suppressed. */
  comingSoon?: boolean;
}

export const projects: Project[] = [
  {
    id: "program-management",
    title: "Reviving a module only 4 of 30 customers used",
    description:
      "A six-week MVP for automotive suppliers: project setup that builds itself from the car maker’s framework, and a dashboard that shows what needs attention.",
    tags: ["Enterprise UX", "Program Management"],
    image: "/images/projects/program-management.png",
    href: "/work/ppm",
  },
  {
    id: "pharma-pricing",
    title: "48 inputs to 6: a calmer pricing grid that checks every price for you",
    description:
      "A pharma pricing grid redesigned so affiliates type only what the system can’t know and catch prices below the floor before review.",
    tags: ["Enterprise UX", "Pricing & Compliance"],
    image: "/images/projects/pharma-pricing.png",
    href: "/work/pricing-grid",
  },
  {
    id: "recruitment-ai",
    title: "What if your dashboard told you what to do first?",
    description:
      "Turning a recruitment dashboard from a wall of numbers into an AI assistant that flags what’s at risk, explains why, and drafts the next step.",
    tags: ["AI-Powered", "Recruitment"],
    image: "/images/projects/recruitment-ai.png",
    href: "/work/recruitment",
  },
  {
    id: "waste-collection",
    title: "From Paper Logs to a Smarter Waste Collection Workflow",
    description:
      "Designed a mobile app that replaced manual, offline waste records with a simpler way for garbage truck drivers to log collections and locate pickup facilities.",
    tags: ["Mobile", "Workflow Design"],
    image: "/images/projects/waste-collection.png",
    href: "https://medium.com/@athul.krishna/streamlining-waste-collection-a-mobile-app-for-garbage-truck-drivers-e0cb4da0013c",
  },
];
