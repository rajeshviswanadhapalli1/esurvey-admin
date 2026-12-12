import type { Category, DirectoryUser, Poll, PollOption, Range, Settings } from "@/lib/types";
import { CATEGORIES } from "@/lib/types";

export const PLATFORM_USERS = 125_000;
export const PLATFORM_VOTES = 812_000;

export const DEFAULT_SETTINGS: Settings = {
  name: "Admin",
  email: "admin@esurvey.app",
  defaultDurationDays: 7,
  closingSoonAlerts: true,
};

export const TRENDS: Record<Range, { polls: number; users: number; votes: number; active: number }> = {
  "Last 7 days": { polls: 4, users: 6, votes: 9, active: 1 },
  "Last 30 days": { polls: 12, users: 18, votes: 20, active: 1 },
  "This year": { polls: 28, users: 42, votes: 64, active: 2 },
};

export const CATEGORY_STYLE: Record<
  Category,
  { from: string; to: string; chip: string }
> = {
  Politics: { from: "#3b82f6", to: "#1d4ed8", chip: "bg-blue-50 text-blue-700" },
  Entertainment: { from: "#8b5cf6", to: "#6d28d9", chip: "bg-violet-50 text-violet-700" },
  Community: { from: "#14b8a6", to: "#0f766e", chip: "bg-teal-50 text-teal-700" },
  General: { from: "#f59e0b", to: "#ea580c", chip: "bg-amber-50 text-amber-800" },
  Education: { from: "#6366f1", to: "#4338ca", chip: "bg-indigo-50 text-indigo-700" },
};

const CHOICES: Record<Category, [string, string, string]> = {
  Politics: ["Yes, proceed", "Not now", "Need a public hearing"],
  Entertainment: ["First pick", "Second pick", "Something else"],
  Community: ["Support", "Oppose", "Undecided"],
  General: ["Agree", "Disagree", "Not sure"],
  Education: ["Morning", "Afternoon", "Keep the current time"],
};

const HISTORY_TITLES = [
  "Should the city add a night metro?",
  "Best weekend destination this season?",
  "Keep the weekly farmers market?",
  "Four-day work week for civic staff?",
  "Start school an hour later?",
  "Which festival should the city sponsor?",
  "Expand the riverfront park?",
  "Preferred language for city notices?",
  "Ban single-use plastic at public events?",
  "Best time for public consultations?",
  "Fund more public libraries?",
  "Which sport deserves a new ground?",
  "Evening clinics in every ward?",
  "How should the budget surplus be used?",
  "Restore the old town cinema?",
  "Community kitchen on Sundays?",
  "Best month for the book fair?",
  "Add cycling lanes on main roads?",
  "Which local dish represents the city?",
  "Longer hours for the public pool?",
  "New bus route through the suburbs?",
  "Outdoor cinema: which film first?",
  "Plant a tree for every new voter?",
  "Preferred channel for voting reminders?",
  "Rename the central library?",
  "Which heritage site needs repairs first?",
  "Free wifi in public parks?",
  "Best host for the youth festival?",
  "Should street vendors get fixed stalls?",
  "Morning or evening waste pickup?",
  "Which park should get a play area?",
  "Support a city film festival?",
  "More street lights on the highway?",
  "Choose the new school uniform color?",
  "Weekend classes for competitive exams?",
  "Which lake should be cleaned first?",
  "Add women-only metro coaches at night?",
  "Best slogan for the voter drive?",
  "Should new housing include a clinic?",
  "Which talent show should air next?",
];

type Showcase = {
  id: string;
  title: string;
  description: string;
  category: Category;
  options: { label: string; votes: number }[];
  start: number;
  end: number;
  created: number;
  startHour?: number;
  endHour?: number;
};

const SHOWCASE: Showcase[] = [
  {
    id: "p-gov",
    title: "Which party will form the next government?",
    description: "National mood check. Voters can respond only while this poll is active.",
    category: "Politics",
    options: [
      { label: "Alliance A", votes: 33120 },
      { label: "Alliance B", votes: 23760 },
      { label: "Others", votes: 15120 },
    ],
    start: -11,
    end: 16,
    created: -1,
    endHour: 21,
  },
  {
    id: "p-movie",
    title: "Which is the best movie this year?",
    description: "Entertainment poll with a short active window.",
    category: "Entertainment",
    options: [
      { label: "Dune: Part Two", votes: 25920 },
      { label: "Oppenheimer", votes: 17280 },
      { label: "Barbie", votes: 10800 },
    ],
    start: -10,
    end: 3,
    created: -2,
    endHour: 18,
  },
  {
    id: "p-hero",
    title: "Best Hero in Indian Cinema?",
    description: "This poll has already closed.",
    category: "Entertainment",
    options: [
      { label: "Arjun Rao", votes: 19680 },
      { label: "Kabir Mehta", votes: 13120 },
      { label: "Vihaan Shah", votes: 8200 },
    ],
    start: -40,
    end: -7,
    created: -3,
  },
  {
    id: "p-metro",
    title: "Should the city add more metro lines?",
    description: "Civic priority poll for the transport budget.",
    category: "Politics",
    options: [
      { label: "Yes, add two lines", votes: 14880 },
      { label: "Upgrade current lines", votes: 9920 },
      { label: "Not this year", votes: 6200 },
    ],
    start: -6,
    end: 10,
    created: -12,
  },
  {
    id: "p-food",
    title: "Best street food in your city?",
    description: "Community favourite, open through the weekend window.",
    category: "Community",
    options: [
      { label: "Chaat stalls", votes: 9120 },
      { label: "Night biryani", votes: 6080 },
      { label: "Filter coffee bars", votes: 3800 },
    ],
    start: -4,
    end: 4,
    created: -14,
  },
  {
    id: "p-remote",
    title: "Is remote work better than the office?",
    description: "Workplace survey for registered members.",
    category: "General",
    options: [
      { label: "Remote", votes: 7680 },
      { label: "Office", votes: 5120 },
      { label: "A mix of both", votes: 3200 },
    ],
    start: -9,
    end: 6,
    created: -15,
  },
  {
    id: "p-library",
    title: "Should public libraries stay open later?",
    description: "Education hours poll for students and families.",
    category: "Education",
    options: [
      { label: "Until 9 PM", votes: 5760 },
      { label: "Until 8 PM", votes: 3840 },
      { label: "Keep 6 PM", votes: 2400 },
    ],
    start: -2,
    end: 12,
    created: -16,
  },
  {
    id: "p-school",
    title: "New school timing: 8 AM or 9 AM?",
    description: "Scheduled to open next week. No votes until it goes live.",
    category: "Education",
    options: [
      { label: "8:00 AM", votes: 0 },
      { label: "9:00 AM", votes: 0 },
      { label: "Keep the current time", votes: 0 },
    ],
    start: 6,
    end: 14,
    created: -4,
    startHour: 8,
    endHour: 18,
  },
];

function stamp(todayStartMs: number, dayOffset: number, hours: number, minutes = 0) {
  return new Date(todayStartMs + dayOffset * 86_400_000 + hours * 3_600_000 + minutes * 60_000).toISOString();
}

function optionsFor(id: string, rows: { label: string; votes: number }[]): PollOption[] {
  return rows.map((row, index) => ({
    id: `${id}-${index}`,
    label: row.label,
    votes: row.votes,
    percentage: 0,
  }));
}

function splitVotes(total: number) {
  if (total <= 0) return [0, 0, 0] as const;
  const first = Math.round(total * 0.48);
  let second = Math.round(total * 0.32);
  if (first + second > total) second = Math.max(0, total - first);
  return [first, second, total - first - second] as const;
}

function balance(polls: Poll[]) {
  const total = polls.reduce(
    (sum, poll) => sum + poll.options.reduce((optionSum, option) => optionSum + option.votes, 0),
    0,
  );
  const delta = PLATFORM_VOTES - total;
  if (delta === 0) return polls;
  return polls.map((poll) => {
    if (poll.id !== "p-h-01") return poll;
    return {
      ...poll,
      totalVotes: poll.totalVotes + delta,
      options: poll.options.map((option, index) =>
        index === 0 ? { ...option, votes: Math.max(0, option.votes + delta) } : option,
      ),
    };
  });
}

export function buildPolls(todayStartMs: number): Poll[] {
  const showcase: Poll[] = SHOWCASE.map((item) => ({
    id: item.id,
    title: item.title,
    description: item.description,
    language: "en",
    category: item.category,
    categoryId: "",
    options: optionsFor(item.id, item.options),
    phase: "ended",
    totalVotes: item.options.reduce((sum, option) => sum + option.votes, 0),
    published: true,
    startsAt: stamp(todayStartMs, item.start, item.startHour ?? 9),
    endsAt: stamp(todayStartMs, item.end, item.endHour ?? 18),
    createdAt: stamp(todayStartMs, item.created, 10),
  }));

  const history: Poll[] = HISTORY_TITLES.map((title, index) => {
    const category = CATEGORIES[index % CATEGORIES.length];
    const endOffset = -20 - index * 6;
    const startOffset = endOffset - (5 + (index % 8));
    const pattern = [8400, 12600, 9800, 15200, 6400, 22100, 11300, 18700, 7600, 13400];
    const votes = pattern[index % pattern.length] + (index % 5) * 800;
    const [first, second, third] = splitVotes(votes);
    const labels = CHOICES[category];
    const id = `p-h-${String(index + 1).padStart(2, "0")}`;
    return {
      id,
      title,
      description: "Closed survey kept for reports.",
      language: "en",
      category,
      categoryId: "",
      phase: "ended",
      totalVotes: votes,
      published: true,
      options: optionsFor(id, [
        { label: labels[0], votes: first },
        { label: labels[1], votes: second },
        { label: labels[2], votes: third },
      ]),
      startsAt: stamp(todayStartMs, startOffset, 9),
      endsAt: stamp(todayStartMs, endOffset, 18),
      createdAt: stamp(todayStartMs, startOffset - 1, 11),
    };
  });

  return balance([...showcase, ...history]);
}

export const SEED_POLLS = buildPolls(Date.UTC(2026, 11, 12));

export const USERS: DirectoryUser[] = [
  { id: "u1", name: "Ananya Reddy", email: "ananya.reddy@email.com", city: "Hyderabad", votesCast: 18, joined: "02 Dec 2026", status: "Active" },
  { id: "u2", name: "Rohan Mehta", email: "rohan.mehta@email.com", city: "Mumbai", votesCast: 11, joined: "28 Nov 2026", status: "Active" },
  { id: "u3", name: "Sara Iqbal", email: "sara.iqbal@email.com", city: "Delhi", votesCast: 7, joined: "19 Nov 2026", status: "Active" },
  { id: "u4", name: "Vikram Nair", email: "vikram.nair@email.com", city: "Kochi", votesCast: 4, joined: "11 Nov 2026", status: "Invited" },
  { id: "u5", name: "Meera Iyer", email: "meera.iyer@email.com", city: "Chennai", votesCast: 15, joined: "03 Nov 2026", status: "Active" },
  { id: "u6", name: "Kabir Shah", email: "kabir.shah@email.com", city: "Jaipur", votesCast: 2, joined: "22 Oct 2026", status: "Invited" },
  { id: "u7", name: "Leela Thomas", email: "leela.thomas@email.com", city: "Bengaluru", votesCast: 21, joined: "14 Oct 2026", status: "Active" },
  { id: "u8", name: "Arjun Das", email: "arjun.das@email.com", city: "Pune", votesCast: 9, joined: "30 Sep 2026", status: "Active" },
];
