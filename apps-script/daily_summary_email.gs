/**
 * SheetClean — Daily 8 AM Summary Email
 *
 * Sends a clean daily digest of row counts and total revenue/amount
 * from your active tracking sheet.
 *
 * Setup:
 * 1. Paste into Extensions -> Apps Script
 * 2. Update AMOUNT_COLUMN (1 = Column A, 2 = Column B, etc.)
 * 3. In Apps Script -> Triggers (clock icon) -> Add Trigger:
 *    - Function: sendDailySummaryEmail
 *    - Event source: Time-driven -> Day timer -> 8am to 9am
 */

const AMOUNT_COLUMN = 4; // Change this to your Amount column number (e.g. D = 4)

function sendDailySummaryEmail() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const data = sheet.getDataRange().getValues();

  if (data.length <= 1) return;

  let totalRows = data.length - 1;
  let totalAmount = 0;

  for (let r = 1; r < data.length; r++) {
    const raw = data[r][AMOUNT_COLUMN - 1];
    const num = parseFloat(String(raw).replace(/[^0-9.\-]/g, ''));
    if (!isNaN(num)) totalAmount += num;
  }

  const recipient = Session.getActiveUser().getEmail();
  const subject = `Daily Sheet Summary: ${ss.getName()} (${totalRows} rows)`;
  const body =
    `Good morning!\n\n` +
    `Here is your daily summary for "${ss.getName()}" (${sheet.getName()}):\n\n` +
    `• Total records: ${totalRows}\n` +
    `• Total sum (Column ${AMOUNT_COLUMN}): ${totalAmount.toLocaleString()}\n\n` +
    `Open Sheet: ${ss.getUrl()}`;

  MailApp.sendEmail(recipient, subject, body);
}
