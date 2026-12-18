/**
 * SmartEdge Task360 — Google Apps Script Automation
 * Timezone: Asia/Kolkata
 *
 * IMPORTANT: All task mutations (such as recurring task generation) MUST call
 * the coordinated Next.js backend API rather than overwriting the Tasks sheet directly.
 */

const TIMEZONE = 'Asia/Kolkata';

function getConfig() {
  const props = PropertiesService.getScriptProperties();
  return {
    spreadsheetId: props.getProperty('SPREADSHEET_ID'),
    backupFolderId: props.getProperty('BACKUP_FOLDER_ID'),
    backendUrl: props.getProperty('BACKEND_URL'),
    apiSecret: props.getProperty('APPS_SCRIPT_SECRET'),
  };
}

/**
 * Daily 8:00 AM IST: Grouped morning task summary per employee.
 * Checks MailApp remaining daily quota and logs idempotency keys in Reminder_Logs.
 */
function sendDailyMorningSummaries() {
  const cfg = getConfig();
  const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
  const tasksSheet = ss.getSheetByName('Tasks');
  const empSheet = ss.getSheetByName('Employees');
  const logSheet = ss.getSheetByName('Reminder_Logs');

  const quota = MailApp.getRemainingDailyQuota();
  if (quota < 5) {
    Logger.log('Low MailApp quota: ' + quota);
    return;
  }

  const todayKey = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const existingLogs = new Set(
    logSheet.getDataRange().getValues().slice(1).map((r) => r[1])
  );

  const employees = empSheet.getDataRange().getValues().slice(1);
  const tasks = tasksSheet.getDataRange().getValues().slice(1);

  employees.forEach((emp) => {
    const [empId, , name, email, , , , , active] = emp;
    if (active !== 'TRUE' && active !== true) return;

    const idempotencyKey = `morning_${todayKey}_${empId}`;
    if (existingLogs.has(idempotencyKey)) return;

    const myTasks = tasks.filter(
      (t) => t[5] === empId && t[16] !== 'Completed' && t[16] !== 'Cancelled'
    );
    if (myTasks.length === 0) return;

    const lines = myTasks.map((t) => `• [${t[8]}] ${t[2]} (Due: ${t[11]})`).join('\n');
    MailApp.sendEmail({
      to: email,
      subject: `SmartEdge Task360: Your ${myTasks.length} Tasks for Today`,
      body: `Namaste ${name},\n\nHere are your active tasks:\n\n${lines}\n\nOpen SmartEdge Task360 to Start & Submit your work.`,
    });

    logSheet.appendRow([
      Utilities.getUuid(),
      idempotencyKey,
      empId,
      'DAILY_SUMMARY',
      'SENT',
      new Date().toISOString(),
    ]);
  });
}

/**
 * Nightly 11:30 PM IST: Automatic Google Drive backup of the master spreadsheet.
 */
function runNightlyDriveBackup() {
  const cfg = getConfig();
  if (!cfg.spreadsheetId || !cfg.backupFolderId) return;

  const file = DriveApp.getFileById(cfg.spreadsheetId);
  const folder = DriveApp.getFolderById(cfg.backupFolderId);
  const stamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd_HHmm');
  file.makeCopy(`Task360_Backup_${stamp}`, folder);
}
