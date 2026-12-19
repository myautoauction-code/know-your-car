/**
 * ============================================================================
 * Know Your Car — Backend Click & Car-of-Interest Tracker (Google Apps Script)
 * ============================================================================
 *
 * PLAIN-ENGLISH SETUP INSTRUCTIONS (RM 0 / $0 Forever — No Card Needed)
 * ----------------------------------------------------------------------------
 * 1. Go to https://sheets.google.com and create a new blank Google Sheet.
 *    Name it: "Know Your Car — Click Tracker"
 * 2. In the menu bar, click: Extensions -> Apps Script
 * 3. Delete any starter code, paste this ENTIRE file, and press Ctrl + S.
 * 4. In the top dropdown, pick "setupTrackerSheet" and click "Run".
 *    (Approve permissions when asked. This creates two formatted tabs:
 *     "Car Summary" and "Click Log".)
 * 5. Optional test: pick "testTracker" and click "Run" to confirm a sample
 *    row appears in both tabs.
 * 6. Click "Deploy" (blue button top right) -> "New deployment":
 *    - Click the gear icon next to "Select type" -> choose "Web app"
 *    - Description: Know Your Car Click Tracker
 *    - Execute as: Me
 *    - Who has access: Anyone
 *    - Click "Deploy" and COPY the Web app URL
 *      (looks like: https://script.google.com/macros/s/AKfy.../exec)
 * 7. Paste that URL into src/config/tracking.config.json:
 *    {
 *      "trackingEnabled": true,
 *      "endpointUrl": "https://script.google.com/macros/s/YOUR_ID/exec"
 *    }
 *    Then push to GitHub (or ask Antigravity to paste & push it for you)!
 *
 * PRIVACY & SECURITY NOTES:
 * - Logs ONLY aggregate click events, car name/slug/chassis, page path, and
 *   coarse device type ("Mobile" or "Desktop") in Malaysia Time (MYT).
 * - Does NOT collect IP addresses, cookies, names, emails, or personal data.
 * - Sanitizes all cells to prevent Google Sheets formula injection.
 * ============================================================================
 */

var SUMMARY_SHEET_NAME = 'Car Summary';
var LOG_SHEET_NAME = 'Click Log';
var TIMEZONE = 'Asia/Kuala_Lumpur';

var ALLOWED_EVENTS = {
  car_click: true,
  car_view: true,
  pdf_download: true,
  tiktok_click: true
};

var SUMMARY_HEADERS = [
  'Slug',
  'Car Name',
  'Make',
  'Model',
  'Chassis Code',
  'Total Clicks',
  'Card Clicks',
  'Guide Views',
  'PDF Downloads',
  'TikTok Clicks',
  'Last Activity (MYT)'
];

var LOG_HEADERS = [
  'Timestamp (MYT)',
  'Event',
  'Car Name',
  'Make',
  'Model',
  'Chassis Code',
  'Slug',
  'Source Page',
  'Device'
];

function sanitizeCell(value, maxLen) {
  var limit = maxLen || 120;
  var text = String(value == null ? '' : value)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim();
  if (text.length > limit) {
    text = text.substring(0, limit);
  }
  // Prevent spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return text;
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0F172A');
    headerRange.setFontColor('#FFFFFF');
  }
  return sheet;
}

function setupTrackerSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Open this script from inside a Google Sheet (Extensions -> Apps Script).');
  }
  getOrCreateSheet(ss, SUMMARY_SHEET_NAME, SUMMARY_HEADERS);
  getOrCreateSheet(ss, LOG_SHEET_NAME, LOG_HEADERS);

  // Remove untouched default "Sheet1" if empty
  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length > 2) {
    ss.deleteSheet(defaultSheet);
  }

  Logger.log('Tracker sheets ready: "' + SUMMARY_SHEET_NAME + '" and "' + LOG_SHEET_NAME + '".');
}

function recordEvent(payload) {
  var eventType = sanitizeCell(payload.event, 30).toLowerCase();
  if (!ALLOWED_EVENTS[eventType]) {
    return { ok: false, error: 'Unsupported event type.' };
  }

  var slug = sanitizeCell(payload.slug || 'site-general', 120);
  var carName = sanitizeCell(payload.carName || slug, 120);
  var make = sanitizeCell(payload.make || '', 60);
  var model = sanitizeCell(payload.model || '', 80);
  var chassisCode = sanitizeCell(payload.chassisCode || '', 40);
  var sourcePage = sanitizeCell(payload.sourcePage || '/', 140);
  var device = payload.device === 'Mobile' ? 'Mobile' : 'Desktop';
  var timestamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return { ok: false, error: 'Server busy; retry shortly.' };
  }

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var logSheet = getOrCreateSheet(ss, LOG_SHEET_NAME, LOG_HEADERS);
    var summarySheet = getOrCreateSheet(ss, SUMMARY_SHEET_NAME, SUMMARY_HEADERS);

    // 1. Append raw event to Click Log
    logSheet.appendRow([
      timestamp,
      eventType,
      carName,
      make,
      model,
      chassisCode,
      slug,
      sourcePage,
      device
    ]);

    // 2. Upsert counters in Car Summary
    var lastRow = summarySheet.getLastRow();
    var foundRow = -1;
    if (lastRow > 1) {
      var slugs = summarySheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var i = 0; i < slugs.length; i++) {
        if (String(slugs[i][0]) === slug) {
          foundRow = i + 2;
          break;
        }
      }
    }

    var addCard = eventType === 'car_click' ? 1 : 0;
    var addView = eventType === 'car_view' ? 1 : 0;
    var addPdf = eventType === 'pdf_download' ? 1 : 0;
    var addTiktok = eventType === 'tiktok_click' ? 1 : 0;

    if (foundRow === -1) {
      summarySheet.appendRow([
        slug,
        carName,
        make,
        model,
        chassisCode,
        1,
        addCard,
        addView,
        addPdf,
        addTiktok,
        timestamp
      ]);
    } else {
      var rowVals = summarySheet.getRange(foundRow, 1, 1, 11).getValues()[0];
      summarySheet.getRange(foundRow, 2, 1, 10).setValues([[
        carName || rowVals[1],
        make || rowVals[2],
        model || rowVals[3],
        chassisCode || rowVals[4],
        Number(rowVals[5] || 0) + 1,
        Number(rowVals[6] || 0) + addCard,
        Number(rowVals[7] || 0) + addView,
        Number(rowVals[8] || 0) + addPdf,
        Number(rowVals[9] || 0) + addTiktok,
        timestamp
      ]]);
    }

    // Keep Car Summary sorted with the most-clicked cars at the top
    var newLastRow = summarySheet.getLastRow();
    if (newLastRow > 2) {
      summarySheet.getRange(2, 1, newLastRow - 1, SUMMARY_HEADERS.length)
        .sort([{ column: 6, ascending: false }]);
    }

    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function doPost(e) {
  try {
    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!rawBody || rawBody.length > 4096) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Invalid payload size.' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var payload = JSON.parse(rawBody);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Payload must be a JSON object.' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var result = recordEvent(payload);
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    Logger.log('Tracker doPost error: ' + err.message);
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: 'Unable to record event.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function testTracker() {
  var res = recordEvent({
    event: 'car_click',
    slug: '2012-mercedes-benz-e250-w212-sample',
    carName: 'Mercedes-Benz E250 CGI (W212)',
    make: 'Mercedes-Benz',
    model: 'E250 CGI',
    chassisCode: 'W212',
    sourcePage: '/',
    device: 'Desktop'
  });
  Logger.log('testTracker result: ' + JSON.stringify(res));
}
