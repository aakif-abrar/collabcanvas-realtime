export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER" | "GUEST";
export type CardPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  role?: WorkspaceRole;
}

export interface Member {
  id: string;
  userId: string;
  name: string;
  email: string;
  avatarColor: string;
  role: WorkspaceRole;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

export interface ChecklistItem {
  id: string;
  content: string;
  completed: boolean;
  position: number;
}

export interface Comment {
  id: string;
  cardId: string;
  content: string;
  createdAt: string;
  author?: User;
}

export interface Card {
  id: string;
  columnId: string;
  title: string;
  description: string | null;
  position: number;
  priority: CardPriority;
  dueDate: string | null;
  assignedToId: string | null;
  assignedTo?: User | null;
  version: number;
  labels?: { label: Label }[];
  checklistItems?: ChecklistItem[];
  comments?: Comment[];
}

export interface BoardColumn {
  id: string;
  boardId: string;
  title: string;
  position: number;
  color: string;
  cards: Card[];
}

export interface Board {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  columns: BoardColumn[];
}

export interface Activity {
  id: string;
  action: string;
  createdAt: string;
  actor: User;
}

export interface PresenceEntry {
  userId: string;
  name: string;
  avatarColor: string;
}
