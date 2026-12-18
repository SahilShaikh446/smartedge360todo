import { google, sheets_v4 } from 'googleapis';
import { v4 as uuidv4 } from 'uuid';
import { Task } from '@/types/task360';
import { sanitizeSheetCell } from '@/lib/domain/task-rules';
import { SHEET_HEADERS, SHEET_TABS } from './schema';
import { DEMO_TASKS } from '@/lib/data/demo-data';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export class StaleUpdateError extends Error {
  constructor(taskId: string, expected: number, actual: number) {
    super(
      `Stale update detected for task ${taskId}: expected version ${expected}, found ${actual}`
    );
    this.name = 'StaleUpdateError';
  }
}

/**
 * Storage-agnostic repository interface so a conventional DB can be swapped in later.
 */
export interface ITaskRepository {
  listTasks(page?: number, pageSize?: number): Promise<PaginatedResult<Task>>;
  getTaskById(taskId: string): Promise<Task | null>;
  createTask(input: Omit<Task, 'taskId' | 'createdTimestamp' | 'updatedTimestamp' | 'recordVersion'>): Promise<Task>;
  updateTask(taskId: string, patch: Partial<Task>, expectedVersion: number): Promise<Task>;
  batchCreateTasks(inputs: Array<Omit<Task, 'taskId' | 'createdTimestamp' | 'updatedTimestamp' | 'recordVersion'>>): Promise<Task[]>;
}

/**
 * Reusable GoogleSheetsRepository with:
 * - Server-side TTL caching
 * - Exponential backoff for 429/5xx
 * - Serialized write queue (prevents race conditions)
 * - Optimistic concurrency (Record version)
 * - Formula injection sanitization
 */
export class GoogleSheetsRepository implements ITaskRepository {
  private sheets: sheets_v4.Sheets | null = null;
  private spreadsheetId: string | undefined;
  private cache = new Map<string, { data: Task[]; expiresAt: number }>();
  private writeQueue: Promise<unknown> = Promise.resolve();
  private readonly CACHE_TTL_MS = 15_000;

  // In-memory fallback for prototype mode when credentials are not yet configured
  private memoryTasks: Task[] = [...DEMO_TASKS];

  constructor() {
    this.spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
    const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, '\n');

    if (this.spreadsheetId && clientEmail && privateKey) {
      const auth = new google.auth.JWT({
        email: clientEmail,
        key: privateKey,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });
      this.sheets = google.sheets({ version: 'v4', auth });
    }
  }

  public isLiveGoogleSheets(): boolean {
    return Boolean(this.sheets && this.spreadsheetId);
  }

  private enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(fn, fn);
    this.writeQueue = next.catch(() => {});
    return next;
  }

  private async withBackoff<T>(fn: () => Promise<T>, retries = 4): Promise<T> {
    let delay = 400;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await fn();
      } catch (err: unknown) {
        const status = (err as { code?: number })?.code;
        if (attempt === retries || (status !== 429 && (status ?? 500) < 500)) {
          throw err;
        }
        await new Promise((res) => setTimeout(res, delay));
        delay *= 2;
      }
    }
    throw new Error('Exhausted retries');
  }

  private invalidateCache() {
    this.cache.clear();
  }

  private rowToTask(row: string[]): Task {
    return {
      taskId: row[0] ?? '',
      organizationId: row[1] ?? '',
      taskTitle: row[2] ?? '',
      taskDescription: row[3] ?? '',
      departmentId: row[4] ?? '',
      assignedEmployeeId: row[5] ?? '',
      assignedBy: row[6] ?? '',
      reportingManager: row[7] ?? '',
      priority: (row[8] as Task['priority']) || 'Medium',
      startDateTime: row[9] ?? '',
      plannedEndDate: row[10] ?? '',
      deadline: row[11] ?? '',
      actualStartTimestamp: row[12] || undefined,
      submissionTimestamp: row[13] || undefined,
      approvalTimestamp: row[14] || undefined,
      completionTimestamp: row[15] || undefined,
      status: (row[16] as Task['status']) || 'Assigned',
      progress: Number(row[17] ?? 0),
      recurrenceId: row[18] || undefined,
      evidenceReference: row[19] || undefined,
      delayReason: row[20] || undefined,
      extensionStatus: (row[21] as Task['extensionStatus']) || 'None',
      createdTimestamp: row[22] ?? '',
      updatedTimestamp: row[23] ?? '',
      recordVersion: Number(row[24] ?? 1),
      archivedStatus: row[25] === 'TRUE',
    };
  }

  private taskToRow(t: Task): (string | number | boolean)[] {
    return [
      t.taskId,
      sanitizeSheetCell(t.organizationId),
      sanitizeSheetCell(t.taskTitle),
      sanitizeSheetCell(t.taskDescription),
      sanitizeSheetCell(t.departmentId),
      sanitizeSheetCell(t.assignedEmployeeId),
      sanitizeSheetCell(t.assignedBy),
      sanitizeSheetCell(t.reportingManager),
      t.priority,
      t.startDateTime,
      t.plannedEndDate,
      t.deadline,
      t.actualStartTimestamp ?? '',
      t.submissionTimestamp ?? '',
      t.approvalTimestamp ?? '',
      t.completionTimestamp ?? '',
      t.status,
      t.progress,
      t.recurrenceId ?? '',
      sanitizeSheetCell(t.evidenceReference ?? ''),
      sanitizeSheetCell(t.delayReason ?? ''),
      t.extensionStatus,
      t.createdTimestamp,
      t.updatedTimestamp,
      t.recordVersion,
      t.archivedStatus ? 'TRUE' : 'FALSE',
    ];
  }

  private async fetchAllTasks(): Promise<Task[]> {
    const cached = this.cache.get('tasks');
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    if (!this.sheets || !this.spreadsheetId) {
      return this.memoryTasks;
    }

    const res = await this.withBackoff(() =>
      this.sheets!.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${SHEET_TABS.TASKS}!A2:Z`,
      })
    );
    const rows = (res.data.values ?? []) as string[][];
    const tasks = rows.filter((r) => r[0]).map((r) => this.rowToTask(r));
    this.cache.set('tasks', { data: tasks, expiresAt: Date.now() + this.CACHE_TTL_MS });
    return tasks;
  }

  async listTasks(page = 1, pageSize = 50): Promise<PaginatedResult<Task>> {
    const all = await this.fetchAllTasks();
    const active = all.filter((t) => !t.archivedStatus);
    const start = (page - 1) * pageSize;
    return {
      items: active.slice(start, start + pageSize),
      total: active.length,
      page,
      pageSize,
    };
  }

  async getTaskById(taskId: string): Promise<Task | null> {
    const all = await this.fetchAllTasks();
    return all.find((t) => t.taskId === taskId) ?? null;
  }

  async createTask(
    input: Omit<Task, 'taskId' | 'createdTimestamp' | 'updatedTimestamp' | 'recordVersion'>
  ): Promise<Task> {
    return this.enqueueWrite(async () => {
      const now = new Date().toISOString();
      const task: Task = {
        ...input,
        taskId: uuidv4(),
        createdTimestamp: now,
        updatedTimestamp: now,
        recordVersion: 1,
      };

      if (!this.sheets || !this.spreadsheetId) {
        this.memoryTasks.unshift(task);
        this.invalidateCache();
        return task;
      }

      await this.withBackoff(() =>
        this.sheets!.spreadsheets.values.append({
          spreadsheetId: this.spreadsheetId,
          range: `${SHEET_TABS.TASKS}!A:Z`,
          valueInputOption: 'USER_ENTERED',
          requestBody: { values: [this.taskToRow(task)] },
        })
      );
      this.invalidateCache();
      return task;
    });
  }

  async batchCreateTasks(
    inputs: Array<Omit<Task, 'taskId' | 'createdTimestamp' | 'updatedTimestamp' | 'recordVersion'>>
  ): Promise<Task[]> {
    return this.enqueueWrite(async () => {
      const now = new Date().toISOString();
      const created: Task[] = inputs.map((input) => ({
        ...input,
        taskId: uuidv4(),
        createdTimestamp: now,
        updatedTimestamp: now,
        recordVersion: 1,
      }));

      if (!this.sheets || !this.spreadsheetId) {
        this.memoryTasks.unshift(...created);
        this.invalidateCache();
        return created;
      }

      await this.withBackoff(() =>
        this.sheets!.spreadsheets.values.append({
          spreadsheetId: this.spreadsheetId,
          range: `${SHEET_TABS.TASKS}!A:Z`,
          valueInputOption: 'USER_ENTERED',
          requestBody: { values: created.map((t) => this.taskToRow(t)) },
        })
      );
      this.invalidateCache();
      return created;
    });
  }

  async updateTask(
    taskId: string,
    patch: Partial<Task>,
    expectedVersion: number
  ): Promise<Task> {
    return this.enqueueWrite(async () => {
      const all = await this.fetchAllTasks();
      const idx = all.findIndex((t) => t.taskId === taskId);
      if (idx === -1) throw new Error(`Task ${taskId} not found`);

      const current = all[idx];
      if (current.recordVersion !== expectedVersion) {
        throw new StaleUpdateError(taskId, expectedVersion, current.recordVersion);
      }

      const updated: Task = {
        ...current,
        ...patch,
        taskId: current.taskId,
        updatedTimestamp: new Date().toISOString(),
        recordVersion: current.recordVersion + 1,
      };

      if (!this.sheets || !this.spreadsheetId) {
        this.memoryTasks[idx] = updated;
        this.invalidateCache();
        return updated;
      }

      const rowNumber = idx + 2; // 1-indexed + header row
      await this.withBackoff(() =>
        this.sheets!.spreadsheets.values.update({
          spreadsheetId: this.spreadsheetId,
          range: `${SHEET_TABS.TASKS}!A${rowNumber}:Z${rowNumber}`,
          valueInputOption: 'USER_ENTERED',
          requestBody: { values: [this.taskToRow(updated)] },
        })
      );
      this.invalidateCache();
      return updated;
    });
  }

  /**
   * Initializes all 12 tabs and headers in the master Google Spreadsheet.
   */
  async initializeSpreadsheet(): Promise<{ initializedTabs: string[] }> {
    if (!this.sheets || !this.spreadsheetId) {
      return { initializedTabs: Object.values(SHEET_TABS) };
    }

    const meta = await this.withBackoff(() =>
      this.sheets!.spreadsheets.get({ spreadsheetId: this.spreadsheetId })
    );
    const existingTitles = new Set(
      (meta.data.sheets ?? []).map((s) => s.properties?.title).filter(Boolean)
    );

    const requests: sheets_v4.Schema$Request[] = [];
    for (const tab of Object.values(SHEET_TABS)) {
      if (!existingTitles.has(tab)) {
        requests.push({ addSheet: { properties: { title: tab } } });
      }
    }

    if (requests.length > 0) {
      await this.withBackoff(() =>
        this.sheets!.spreadsheets.batchUpdate({
          spreadsheetId: this.spreadsheetId,
          requestBody: { requests },
        })
      );
    }

    const data = Object.entries(SHEET_HEADERS).map(([tab, headers]) => ({
      range: `${tab}!A1`,
      values: [headers],
    }));

    await this.withBackoff(() =>
      this.sheets!.spreadsheets.values.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        requestBody: {
          valueInputOption: 'RAW',
          data,
        },
      })
    );

    return { initializedTabs: Object.values(SHEET_TABS) };
  }
}

export const taskRepository = new GoogleSheetsRepository();
