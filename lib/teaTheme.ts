const teaThemes = {
  matcha: {
    btn: "bg-green-200 text-green-800 hover:bg-green-300",
    border: "border-green-200",
    softBg: "bg-green-50",
    ring: "focus:ring-green-200",
    slider: "accent-green-500",
    scoreText: "text-green-700",
    badgeText: "text-green-600",
    divider: "divide-green-100",
    tableHead: "bg-green-100",
    rowHover: "hover:bg-green-50",
    headingText: "text-green-700",
    linkText: "text-green-600",
  },
  chai: {
    btn: "bg-orange-200 text-orange-900 hover:bg-orange-300",
    border: "border-orange-300",
    softBg: "bg-orange-50",
    ring: "focus:ring-orange-300",
    slider: "accent-orange-600",
    scoreText: "text-orange-700",
    badgeText: "text-orange-700",
    divider: "divide-orange-100",
    tableHead: "bg-orange-100",
    rowHover: "hover:bg-orange-50",
    headingText: "text-orange-800",
    linkText: "text-orange-700",
  },
  "bubble-tea": {
    btn: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200",
    border: "border-yellow-200",
    softBg: "bg-yellow-50",
    ring: "focus:ring-yellow-200",
    slider: "accent-yellow-400",
    scoreText: "text-yellow-600",
    badgeText: "text-yellow-600",
    divider: "divide-yellow-100",
    tableHead: "bg-yellow-100",
    rowHover: "hover:bg-yellow-50",
    headingText: "text-yellow-700",
    linkText: "text-yellow-600",
  },
  default: {
    btn: "bg-rose-200 text-rose-800 hover:bg-rose-300",
    border: "border-rose-200",
    softBg: "bg-rose-50",
    ring: "focus:ring-rose-200",
    slider: "accent-rose-400",
    scoreText: "text-rose-700",
    badgeText: "text-rose-500",
    divider: "divide-rose-100",
    tableHead: "bg-rose-100",
    rowHover: "hover:bg-rose-50",
    headingText: "text-rose-700",
    linkText: "text-rose-600",
  },
} as const;

type ThemeKey = keyof typeof teaThemes;

export function getTeaTheme(slug?: string | null) {
  const key = slug != null && slug in teaThemes ? (slug as ThemeKey) : "default";
  return teaThemes[key];
}

export function nameToSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export function teaIcon(slug?: string | null): string {
  if (slug === "bubble-tea") return "🧋";
  if (slug === "chai") return "☕";
  return "🍵";
}
