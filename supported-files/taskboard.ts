// TypeScript demo for Folder Lens' JavaScript-style call graph.
// It mixes interfaces, generics, classes, async functions and arrow callbacks.

export type TaskId = string;
export type Priority = 'low' | 'normal' | 'high';

export interface Task {
  id: TaskId;
  title: string;
  priority: Priority;
  done: boolean;
  tags: string[];
  createdAt: number;
  dueAt?: number;
}

export interface TaskFilter {
  query?: string;
  priority?: Priority;
  includeDone?: boolean;
}

export interface TaskStats {
  total: number;
  open: number;
  done: number;
  byPriority: Record<Priority, number>;
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  low: 1,
  normal: 2,
  high: 3,
};

export function createTask(title: string, priority: Priority = 'normal'): Task {
  const id = `task-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const tags = extractTags(title);
  return {
    id,
    title: title.trim(),
    priority,
    done: false,
    tags,
    createdAt: Date.now(),
  };
}

export function extractTags(title: string): string[] {
  const matches = title.match(/#[a-z0-9_-]+/gi) || [];
  return matches.map((tag) => tag.slice(1).toLowerCase());
}

export function formatTask(task: Task): string {
  const status = task.done ? 'done' : 'open';
  const due = task.dueAt ? ` due ${formatDate(task.dueAt)}` : '';
  return `[${task.priority}] ${task.title} (${status})${due}`;
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function matchesFilter(task: Task, filter: TaskFilter): boolean {
  if (!filter.includeDone && task.done) {
    return false;
  }
  if (filter.priority && task.priority !== filter.priority) {
    return false;
  }
  if (filter.query) {
    const needle = filter.query.toLowerCase();
    if (!task.title.toLowerCase().includes(needle) && !task.tags.includes(needle)) {
      return false;
    }
  }
  return true;
}

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const weight = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    if (weight !== 0) {
      return weight;
    }
    return a.createdAt - b.createdAt;
  });
}

export class TaskBoard {
  private tasks: Task[] = [];
  private listeners: Array<(tasks: Task[]) => void> = [];

  constructor(seed: Task[] = []) {
    this.tasks = seed;
  }

  add(title: string, priority: Priority = 'normal'): Task {
    const task = createTask(title, priority);
    this.tasks.push(task);
    this.emit();
    return task;
  }

  remove(id: TaskId): boolean {
    const before = this.tasks.length;
    this.tasks = this.tasks.filter((task) => task.id !== id);
    if (this.tasks.length !== before) {
      this.emit();
      return true;
    }
    return false;
  }

  toggle(id: TaskId): boolean {
    const task = this.find(id);
    if (!task) {
      return false;
    }
    task.done = !task.done;
    this.emit();
    return task.done;
  }

  find(id: TaskId): Task | undefined {
    return this.tasks.find((task) => task.id === id);
  }

  filter(filter: TaskFilter): Task[] {
    const result = this.tasks.filter((task) => matchesFilter(task, filter));
    return sortTasks(result);
  }

  stats(): TaskStats {
    const byPriority: Record<Priority, number> = { low: 0, normal: 0, high: 0 };
    let done = 0;
    this.tasks.forEach((task) => {
      byPriority[task.priority] += 1;
      if (task.done) {
        done += 1;
      }
    });
    return {
      total: this.tasks.length,
      open: this.tasks.length - done,
      done,
      byPriority,
    };
  }

  subscribe(listener: (tasks: Task[]) => void): () => void {
    this.listeners.push(listener);
    listener(this.tasks);
    return () => {
      this.listeners = this.listeners.filter((entry) => entry !== listener);
    };
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener(this.tasks));
  }
}

export const previewBoard = (): TaskBoard => {
  const board = new TaskBoard();
  board.add('Write release notes #docs', 'high');
  board.add('Fix login timeout #bug', 'high');
  board.add('Refactor billing module #cleanup', 'normal');
  board.add('Review dashboard layout #design', 'low');
  board.add('Archive old tickets #cleanup', 'low');
  return board;
};

export async function loadRemoteTasks(url: string): Promise<Task[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`request failed: ${response.status}`);
  }
  const payload = await response.json();
  return normalizeTasks(payload);
}

export function normalizeTasks(payload: unknown): Task[] {
  if (!Array.isArray(payload)) {
    return [];
  }
  return payload.map((entry) => {
    const item = entry as Partial<Task>;
    return {
      id: String(item.id || Math.random()),
      title: String(item.title || 'untitled'),
      priority: item.priority || 'normal',
      done: Boolean(item.done),
      tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
      createdAt: Number(item.createdAt) || Date.now(),
      dueAt: item.dueAt ? Number(item.dueAt) : undefined,
    };
  });
}

export function renderStats(stats: TaskStats): string {
  const priority = (['high', 'normal', 'low'] as Priority[])
    .map((level) => `${level}:${stats.byPriority[level]}`)
    .join(' ');
  return `${stats.total} total | ${stats.open} open | ${stats.done} done | ${priority}`;
}

async function main(): Promise<void> {
  const board = previewBoard();
  board.add('Ship TypeScript preview #release', 'high');
  board.toggle(board.filter({ query: 'release' })[0]?.id || 'missing');
  console.log(renderStats(board.stats()));
  board.filter({ query: 'cleanup' }).forEach((task) => console.log(formatTask(task)));
  try {
    const remote = await loadRemoteTasks('/api/tasks');
    remote.forEach((task) => console.log(formatTask(task)));
  } catch (error) {
    console.info('remote tasks unavailable:', error);
  }
}

main();
