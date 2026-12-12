export const CATEGORIES = [
  "Politics",
  "Entertainment",
  "Community",
  "General",
  "Education",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const RANGES = ["Last 7 days", "Last 30 days", "This year"] as const;

export type Range = (typeof RANGES)[number];

export type PollStatus = "active" | "scheduled" | "ended" | "draft";

export type StatusFilter = "all" | PollStatus;

export type PollOption = {
  id: string;
  label: string;
  votes: number;
  percentage: number;
};

export type Poll = {
  id: string;
  title: string;
  description: string;
  language: "en" | "hi" | "te";
  category: string;
  categoryId: string;
  options: PollOption[];
  startsAt: string;
  endsAt: string;
  createdAt: string;
  phase: PollStatus;
  totalVotes: number;
  published: boolean;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
};

export type PollCategory = {
  id: string;
  name: string;
  slug: string;
  color: string;
};

export type AppSettings = {
  appName: string;
  tagline: string;
  supportEmail: string;
  allowRegistration: boolean;
  maintenanceMode: boolean;
};

export type DashboardCard = {
  value: number;
  changePercent: number;
};

export type DashboardSnapshot = {
  periodDays: number;
  totalPolls: DashboardCard;
  totalUsers: DashboardCard;
  totalVotes: DashboardCard;
  activePolls: DashboardCard;
  recentPolls: {
    id: string;
    title: string;
    category: string | null;
    votes: number;
    phase: PollStatus;
    startsAt: string;
    endsAt: string;
  }[];
  unreadNotifications: number;
};

export type ActivitySeries = {
  labels: string[];
  politics: number[];
  movies: number[];
};

export type NoticeItem = {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
};

export type Settings = {
  name: string;
  email: string;
  defaultDurationDays: number;
  closingSoonAlerts: boolean;
};

export type DirectoryUser = {
  id: string;
  name: string;
  email: string;
  city: string;
  votesCast: number;
  joined: string;
  status: "Active" | "Invited";
};

export type PollDraft = {
  title: string;
  description: string;
  category: Category;
  options: string[];
  startsAt: string;
  endsAt: string;
};
