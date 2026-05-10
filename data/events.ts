export type CardItem = {
  kind: "card";
  id: string;
  title: string;
  subtitle: string;
  venue: string;
  date: string;
  badge: string;
  gradient: string;
  accent: string;
};

export type ListRow = {
  id: string;
  title: string;
  venue: string;
  date: string;
  accent: string;
  swatch: string;
};

export type ListItem = {
  kind: "list";
  id: string;
  heading: string;
  rows: ListRow[];
};

export type StackItem = CardItem | ListItem;

export const stackItems: StackItem[] = [
  {
    kind: "card",
    id: "coldplay",
    title: "Coldplay",
    subtitle: "Music of the Spheres",
    venue: "MetLife Stadium",
    date: "Sat, May 30 · 8:00 PM",
    badge: "Selling Fast",
    gradient: "from-indigo-500 via-purple-500 to-pink-500",
    accent: "🪐",
  },
  {
    kind: "card",
    id: "bad-bunny",
    title: "Bad Bunny",
    subtitle: "Most Wanted Tour",
    venue: "Madison Square Garden",
    date: "Wed, Jun 4 · 9:00 PM",
    badge: "Just Added",
    gradient: "from-rose-500 via-orange-400 to-amber-400",
    accent: "🌶️",
  },
  {
    kind: "card",
    id: "nba-finals",
    title: "NBA Finals · Game 1",
    subtitle: "Knicks vs Lakers",
    venue: "Madison Square Garden",
    date: "Thu, Jun 12 · 7:30 PM",
    badge: "Premium Seats",
    gradient: "from-emerald-500 via-teal-500 to-cyan-500",
    accent: "🏀",
  },
  {
    kind: "card",
    id: "phoebe",
    title: "Phoebe Bridgers",
    subtitle: "Reunion Tour",
    venue: "Brooklyn Steel",
    date: "Mon, Jun 16 · 8:00 PM",
    badge: "Last 100",
    gradient: "from-sky-500 via-blue-500 to-indigo-600",
    accent: "🎸",
  },
  {
    kind: "card",
    id: "hadestown",
    title: "Hadestown",
    subtitle: "Broadway",
    venue: "Walter Kerr Theatre",
    date: "Fri, Jun 20 · 7:00 PM",
    badge: "Tony Winner",
    gradient: "from-amber-500 via-orange-500 to-red-500",
    accent: "🎭",
  },
  {
    kind: "list",
    id: "more",
    heading: "More for you",
    rows: [
      { id: "bey",      title: "Beyoncé · Cowboy Carter",        venue: "Yankee Stadium",   date: "Jul 3",  accent: "🤠", swatch: "from-amber-400 to-orange-500" },
      { id: "swift",    title: "Taylor Swift · Eras Tour",       venue: "SoFi Stadium",     date: "Jul 12", accent: "✨", swatch: "from-violet-400 to-fuchsia-500" },
      { id: "dualipa",  title: "Dua Lipa · Radical Optimism",    venue: "Forest Hills",     date: "Jul 25", accent: "💿", swatch: "from-fuchsia-400 to-pink-500" },
      { id: "kendrick", title: "Kendrick Lamar · The Pop Out",   venue: "Barclays Center",  date: "Aug 2",  accent: "👑", swatch: "from-cyan-400 to-blue-500" },
    ],
  },
  {
    kind: "list",
    id: "weekend",
    heading: "This weekend",
    rows: [
      { id: "drake",   title: "Drake · It's All a Blur",      venue: "Barclays Center", date: "Aug 8",  accent: "🦉", swatch: "from-amber-300 to-yellow-500" },
      { id: "olivia",  title: "Olivia Rodrigo · GUTS Tour",   venue: "Madison Square Garden", date: "Aug 9",  accent: "💔", swatch: "from-rose-400 to-red-500" },
      { id: "charli",  title: "Charli XCX · Brat Tour",       venue: "Forest Hills Stadium",  date: "Aug 10", accent: "🍓", swatch: "from-lime-400 to-emerald-500" },
    ],
  },
];
