export const automationMock = {
  scheduleRules: [
    {
      id: 'rule-001',
      name: '5-Day Pre-Due Reminder',
      trigger: '5 days before due date',
      channels: ['WhatsApp', 'SMS'],
      template: 'friendly_reminder',
      status: 'Active',
      studentsTargeted: 32,
      lastRun: '2026-11-25',
      nextRun: '2026-12-01',
    },
    {
      id: 'rule-002',
      name: 'Due Date Alert',
      trigger: 'On due date',
      channels: ['WhatsApp', 'SMS', 'Email'],
      template: 'due_today',
      status: 'Active',
      studentsTargeted: 18,
      lastRun: '2026-11-26',
      nextRun: '2026-12-02',
    },
    {
      id: 'rule-003',
      name: '3-Day Overdue Follow-up',
      trigger: '3 days after due date',
      channels: ['WhatsApp', 'Email'],
      template: 'friendly_reminder',
      status: 'Active',
      studentsTargeted: 14,
      lastRun: '2026-11-27',
      nextRun: '2026-12-03',
    },
    {
      id: 'rule-004',
      name: 'Weekly Overdue Escalation',
      trigger: 'Every 7 days (overdue >7d)',
      channels: ['SMS', 'Email'],
      template: 'due_today',
      status: 'Paused',
      studentsTargeted: 9,
      lastRun: '2026-11-20',
      nextRun: null,
    },
  ],
  templates: {
    friendly_reminder: {
      id: 'friendly_reminder',
      name: 'Friendly Reminder',
      whatsapp: `Dear {parent_name},

This is a friendly reminder that the fee of *₹{amount}* for {student_name} ({class}) is due on *{due_date}*.

Thank you,
Sunshine Kindergarten`,
      sms: `Dear {parent_name}, Fee of Rs.{amount} for {student_name} due on {due_date}. - Sunshine Kindergarten`,
      email: {
        subject: 'Fee Due Reminder — {student_name}',
        body: `Dear {parent_name},\n\nThe fee of ₹{amount} for {student_name} ({class}) is due on {due_date}.\n\nRegards,\nSunshine Kindergarten`,
      },
    },
    due_today: {
      id: 'due_today',
      name: 'Due Today Alert',
      whatsapp: `Dear {parent_name},

The fee of *₹{amount}* for {student_name} is *due TODAY*.

Thank you,
Sunshine Kindergarten`,
      sms: `URGENT: Fee of Rs.{amount} for {student_name} is DUE TODAY. - Sunshine Kindergarten`,
      email: {
        subject: 'ACTION REQUIRED: Fee Due Today — {student_name}',
        body: `Dear {parent_name},\n\nThe fee of ₹{amount} for {student_name} is due today.`,
      },
    },
  },
  deliveryLogs: [
    {
      id: 'log-2026-01',
      rule: '5-Day Pre-Due Reminder',
      student: 'Vihaan Krishnan (ADM-2026-101)',
      parent: 'Karthik Krishnan',
      channel: 'WhatsApp',
      sentAt: '2026-11-22 09:15',
      status: 'Delivered',
      messagePreview: 'Dear Karthik Krishnan, This is a friendly reminder...',
    },
    {
      id: 'log-2026-02',
      rule: 'Due Date Alert',
      student: 'Diya Deshmukh (ADM-2026-102)',
      parent: 'Snehal Deshmukh',
      channel: 'SMS',
      sentAt: '2026-11-24 10:30',
      status: 'Delivered',
      messagePreview: 'Dear Snehal Deshmukh, Fee of Rs.14,000...',
    },
    {
      id: 'log-2026-03',
      rule: '3-Day Overdue Follow-up',
      student: 'Reyansh Gupta (ADM-2026-103)',
      parent: 'Neha Gupta',
      channel: 'Email',
      sentAt: '2026-11-25 11:05',
      status: 'Opened',
      messagePreview: 'Dear Neha Gupta, The fee of ₹11,500...',
    },
  ],
}
