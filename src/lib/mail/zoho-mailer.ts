import nodemailer from 'nodemailer';

export interface TaskEmailPayload {
  toEmail: string;
  toName: string;
  taskTitle: string;
  priority: string;
  deadline: string;
  assignedByName: string;
}

export async function sendTaskAssignedEmail(payload: TaskEmailPayload): Promise<{
  sent: boolean;
  reason?: string;
}> {
  const user = process.env.ZOHO_SMTP_USER;
  const pass = process.env.ZOHO_SMTP_PASS;
  const host = process.env.ZOHO_SMTP_HOST || 'smtp.zoho.in';
  const port = Number(process.env.ZOHO_SMTP_PORT || 465);

  if (!user || !pass) {
    return { sent: false, reason: 'ZOHO_SMTP_USER or ZOHO_SMTP_PASS not configured' };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"SmartEdge Task360" <${user}>`,
    to: payload.toEmail,
    subject: `[${payload.priority}] New Task Assigned: ${payload.taskTitle}`,
    text: `Namaste ${payload.toName},\n\nYou have been assigned a new task in SmartEdge Task360.\n\nTask: ${payload.taskTitle}\nPriority: ${payload.priority}\nDeadline: ${new Date(payload.deadline).toLocaleString('en-IN')}\nAssigned By: ${payload.assignedByName}\n\nPlease log in to SmartEdge Task360 to Start & Submit your work.`,
  });

  return { sent: true };
}

export async function sendTaskSubmittedEmail(payload: {
  toEmails: string[];
  employeeName: string;
  taskTitle: string;
  needsApproval: boolean;
}): Promise<{ sent: boolean; reason?: string }> {
  const user = process.env.ZOHO_SMTP_USER;
  const pass = process.env.ZOHO_SMTP_PASS;
  const host = process.env.ZOHO_SMTP_HOST || 'smtp.zoho.in';
  const port = Number(process.env.ZOHO_SMTP_PORT || 465);

  const recipients = Array.from(new Set(payload.toEmails.filter(Boolean)));
  if (!user || !pass || recipients.length === 0) {
    return { sent: false, reason: 'SMTP not configured or no recipients' };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const subject = payload.needsApproval
    ? `[Approval Needed] ${payload.employeeName} submitted: ${payload.taskTitle}`
    : `[Completed] ${payload.employeeName} completed: ${payload.taskTitle}`;

  const body = payload.needsApproval
    ? `${payload.employeeName} has submitted "${payload.taskTitle}" (e.g. post/reel/work) and needs your approval.\n\nPlease log in to SmartEdge Task360 to Approve or Reject.`
    : `${payload.employeeName} has completed the task "${payload.taskTitle}".`;

  await transporter.sendMail({
    from: `"SmartEdge Task360" <${user}>`,
    to: recipients.join(', '),
    subject,
    text: body,
  });

  return { sent: true };
}
