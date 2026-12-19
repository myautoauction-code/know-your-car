/**
 * ============================================================================
 * Know Your Car — Google Drive PDF Watcher (Google Apps Script, V8 Runtime)
 * ============================================================================
 *
 * PLAIN-ENGLISH SETUP INSTRUCTIONS (Solo Creator Guide)
 * ----------------------------------------------------------------------------
 * 1. Go to https://script.google.com and click "New project".
 * 2. Delete any starter code, paste this entire file, and save (Ctrl+S).
 * 3. Open "Project Settings" (gear icon on the left) -> scroll down to
 *    "Script Properties" -> click "Add script property" for each setting below:
 *
 *    REQUIRED SCRIPT PROPERTIES:
 *    - KYC_FOLDER_ID   : The ID at the end of your Google Drive watch folder URL
 *                        (e.g. from https://drive.google.com/drive/folders/ABC123 -> ABC123)
 *    - GITHUB_OWNER    : Your GitHub username or organization name
 *    - GITHUB_REPO     : Your website repository name (e.g. know-your-car)
 *    - GITHUB_PAT      : A GitHub Fine-Grained Personal Access Token with
 *                        Repository access limited to your website repo and
 *                        Contents: Read & Write permission (needed for repository_dispatch).
 *
 *    OPTIONAL SCRIPT PROPERTIES (leave unset to use defaults):
 *    - DISPATCH_EVENT_TYPE : Defaults to "publish-car-guide"
 *    - MAX_FILES_PER_RUN   : Defaults to "5" (keeps runs fast and well inside
 *                            Google's free 6-min/run and 90-min/day quotas)
 *    - DRY_RUN             : Set to "true" to test without calling GitHub or
 *                            marking files done. Defaults to "false".
 *    - RESET_FILE_ID       : Optional Drive file ID to clear when clicking Run
 *                            on resetProcessedFile() in the toolbar.
 *
 * 4. Security Rule: NEVER paste your GITHUB_PAT or folder ID directly into code.
 *    Always keep them in Script Properties.
 * 5. Select "setupCheck" from the function dropdown at the top and click "Run".
 *    Approve Google Drive + external request permissions when prompted, and check
 *    the Execution Log to confirm all checks pass.
 * 6. Select "installTrigger" and click "Run" ONCE to automatically check your
 *    Google Drive folder every 15 minutes.
 *
 * OPTIONAL MAINTENANCE HELPERS:
 * - removeTriggers()            : Stops the automatic 15-minute schedule.
 * - resetProcessedFile(fileId)  : Clears one file's processed marker so it runs
 *                                 again next cycle (pass fileId or set RESET_FILE_ID).
 * ============================================================================
 */

const MAX_PDF_BYTES = 52428800; // 50 MB (Gemini PDF API limit)
const MAX_EXECUTION_MS = 240000; // 4 minutes (safe margin under 6-min limit & 90-min/day quota)
const LOCK_TIMEOUT_MS = 30000;
const RETRY_DELAY_MS = 2000; // Polite pause before 1 retry on temporary GitHub 429/5xx errors
const PROP_KEY_PREFIX = 'processed_';

/**
 * Main scheduled entry point.
 * Checks the configured Google Drive folder for new, non-trashed PDF files
 * and triggers GitHub Actions via repository_dispatch.
 */
function checkKycPublishQueue() {
  const startTime = Date.now();
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(LOCK_TIMEOUT_MS)) {
    Logger.log('Skipped run: another checkKycPublishQueue execution holds the script lock.');
    return;
  }

  try {
    const props = PropertiesService.getScriptProperties();
    const config = loadConfig_(props);

    if (!config.valid) {
      Logger.log('Configuration incomplete. Missing Script Properties: ' + config.missing.join(', '));
      return;
    }

    const folder = DriveApp.getFolderById(config.folderId);
    // Filter server-side by MimeType.PDF and load Properties once (O(1) quota calls per run)
    const files = folder.getFilesByType(MimeType.PDF);
    const allProps = props.getProperties();

    let inspected = 0;
    let dispatched = 0;
    let skipped = 0;

    while (files.hasNext()) {
      if (Date.now() - startTime > MAX_EXECUTION_MS) {
        Logger.log('Execution time guard reached (> 240,000 ms). Stopping cleanly until next trigger.');
        break;
      }

      if (dispatched >= config.maxFilesPerRun) {
        Logger.log('Reached MAX_FILES_PER_RUN (' + config.maxFilesPerRun + '). Remaining files will run next cycle.');
        break;
      }

      const file = files.next();
      inspected++;

      const fileId = file.getId();
      const propKey = PROP_KEY_PREFIX + fileId;
      if (Object.prototype.hasOwnProperty.call(allProps, propKey)) {
        skipped++;
        continue;
      }

      if (file.isTrashed()) {
        skipped++;
        continue;
      }

      const fileName = file.getName();
      const mimeType = file.getMimeType();
      const fileSize = file.getSize();

      if (mimeType !== MimeType.PDF) {
        skipped++;
        continue;
      }

      if (fileSize <= 0 || fileSize > MAX_PDF_BYTES) {
        Logger.log(
          'Skipping "' + fileName + '" (' + fileId + '): invalid size ' + fileSize +
          ' bytes (must be > 0 and <= ' + MAX_PDF_BYTES + ' bytes).'
        );
        skipped++;
        continue;
      }

      const modifiedTime = file.getLastUpdated()
        ? file.getLastUpdated().toISOString()
        : new Date().toISOString();

      if (config.dryRun) {
        Logger.log(
          '[DRY_RUN] Would dispatch "' + fileName + '" (' + fileId + ', ' + fileSize +
          ' bytes) to ' + config.owner + '/' + config.repo + ' with event "' + config.eventType + '".'
        );
        dispatched++;
        continue;
      }

      const ok = dispatchToGitHub_(config, {
        file_id: fileId,
        file_name: fileName,
        mime_type: mimeType,
        file_size: fileSize,
        modified_time: modifiedTime
      }, startTime);

      if (ok) {
        // Keep each stored record compact (~130-160 bytes total) so 500+ PDFs stay under ~80 KB / 500 KB limit
        const record = {
          name: fileName.slice(0, 80),
          size: fileSize,
          dispatchedAt: new Date().toISOString()
        };
        const serialized = JSON.stringify(record);
        props.setProperty(propKey, serialized);
        allProps[propKey] = serialized;
        dispatched++;
        Logger.log('Dispatched and recorded "' + fileName + '" (' + fileId + ').');
      } else {
        Logger.log('Failed to dispatch "' + fileName + '" (' + fileId + '). Will retry on next run.');
      }
    }

    Logger.log(
      'Run finished in ' + (Date.now() - startTime) + ' ms. ' +
      'Inspected: ' + inspected + ', Dispatched: ' + dispatched + ', Skipped: ' + skipped +
      (config.dryRun ? ' [DRY_RUN]' : '')
    );
  } finally {
    lock.releaseLock();
  }
}

/**
 * Validates Script Properties and Google Drive folder access without exposing secrets.
 */
function setupCheck() {
  const props = PropertiesService.getScriptProperties();
  const config = loadConfig_(props);

  Logger.log('=== Know Your Car Watcher Setup Check ===');
  if (!config.valid) {
    Logger.log('FAIL — Missing required Script Properties: ' + config.missing.join(', '));
    return false;
  }

  if (/^https?:\/\//i.test(config.folderId) || config.folderId.indexOf('/') !== -1) {
    Logger.log('FAIL — KYC_FOLDER_ID looks like a URL or path. Paste ONLY the folder ID at the end of your Google Drive folder URL.');
    return false;
  }

  if (config.owner.indexOf('/') !== -1 || config.repo.indexOf('/') !== -1) {
    Logger.log('FAIL — GITHUB_OWNER and GITHUB_REPO should be plain names (not URLs or "owner/repo").');
    return false;
  }

  Logger.log('OK — GITHUB_OWNER: ' + config.owner);
  Logger.log('OK — GITHUB_REPO: ' + config.repo);
  Logger.log('OK — GITHUB_PAT: [REDACTED, length ' + config.githubPat.length + ']');
  Logger.log('OK — DISPATCH_EVENT_TYPE: ' + config.eventType);
  Logger.log('OK — MAX_FILES_PER_RUN: ' + config.maxFilesPerRun);
  Logger.log('OK — DRY_RUN: ' + config.dryRun);

  try {
    const folder = DriveApp.getFolderById(config.folderId);
    Logger.log('OK — Drive folder accessible: "' + folder.getName() + '" (' + config.folderId + ')');
  } catch (err) {
    Logger.log('FAIL — Unable to access KYC_FOLDER_ID (' + config.folderId + '): ' + err.message);
    return false;
  }

  const allProps = props.getProperties();
  let processedCount = 0;
  let totalPropBytes = 0;
  const propKeys = Object.keys(allProps);
  for (let i = 0; i < propKeys.length; i++) {
    const k = propKeys[i];
    totalPropBytes += k.length + String(allProps[k]).length;
    if (k.indexOf(PROP_KEY_PREFIX) === 0) {
      processedCount++;
    }
  }
  Logger.log(
    'Tracked processed PDFs: ' + processedCount +
    ' (~' + (totalPropBytes / 1024).toFixed(1) + ' KB / 500 KB Script Properties limit)'
  );

  const triggers = ScriptApp.getProjectTriggers().filter(function (t) {
    return t.getHandlerFunction() === 'checkKycPublishQueue';
  });
  Logger.log('Active 15-min watcher triggers: ' + triggers.length);
  Logger.log('=== Setup Check Complete ===');
  return true;
}

/**
 * Removes duplicate triggers and installs a clean 15-minute time-driven trigger.
 */
function installTrigger() {
  removeTriggers();
  ScriptApp.newTrigger('checkKycPublishQueue')
    .timeBased()
    .everyMinutes(15)
    .create();
  Logger.log('Installed 15-minute trigger for checkKycPublishQueue.');
}

/**
 * Removes all triggers associated with checkKycPublishQueue.
 */
function removeTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  let removed = 0;

  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'checkKycPublishQueue') {
      ScriptApp.deleteTrigger(triggers[i]);
      removed++;
    }
  }

  Logger.log('Removed ' + removed + ' existing trigger(s) for checkKycPublishQueue.');
}

/**
 * Clears the processed marker for a single Drive file ID so it can be re-queued.
 * Pass fileId in code, OR set the RESET_FILE_ID Script Property and click Run.
 * @param {string=} fileId Google Drive file ID.
 */
function resetProcessedFile(fileId) {
  const props = PropertiesService.getScriptProperties();
  const targetId = (typeof fileId === 'string' && fileId.trim())
    ? fileId.trim()
    : (props.getProperty('RESET_FILE_ID') || '').trim();

  if (!targetId) {
    Logger.log('Provide a Drive fileId to resetProcessedFile(fileId) or set the RESET_FILE_ID Script Property before clicking Run.');
    return;
  }

  const propKey = PROP_KEY_PREFIX + targetId;
  if (props.getProperty(propKey) === null) {
    Logger.log('No processed record found for file ID: ' + targetId);
  } else {
    props.deleteProperty(propKey);
    Logger.log('Cleared processed record for file ID: ' + targetId);
  }

  if (props.getProperty('RESET_FILE_ID') !== null) {
    props.deleteProperty('RESET_FILE_ID');
  }
}

/**
 * Clears ALL processed_* markers so every PDF in the watch folder will be
 * re-dispatched on the next run. Never touches your folder ID, repo, or PAT.
 */
function resetAllProcessedFiles() {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  let removed = 0;
  for (const key in all) {
    if (key.indexOf(PROP_KEY_PREFIX) === 0) {
      props.deleteProperty(key);
      removed++;
    }
  }
  Logger.log('Cleared ' + removed + ' processed PDF marker(s). Your folder, repo, and GITHUB_PAT were left untouched.');
}

/**
 * Loads and validates Script Properties.
 * @private
 */
function loadConfig_(props) {
  const folderId = (props.getProperty('KYC_FOLDER_ID') || '').trim();
  const owner = (props.getProperty('GITHUB_OWNER') || '').trim();
  const repo = (props.getProperty('GITHUB_REPO') || '').trim();
  const githubPat = (props.getProperty('GITHUB_PAT') || '').trim();

  const missing = [];
  if (!folderId) missing.push('KYC_FOLDER_ID');
  if (!owner) missing.push('GITHUB_OWNER');
  if (!repo) missing.push('GITHUB_REPO');
  if (!githubPat) missing.push('GITHUB_PAT');

  const eventType = (props.getProperty('DISPATCH_EVENT_TYPE') || 'publish-car-guide').trim() || 'publish-car-guide';
  const parsedMax = parseInt(props.getProperty('MAX_FILES_PER_RUN') || '5', 10);
  const maxFilesPerRun = (!isNaN(parsedMax) && parsedMax > 0) ? parsedMax : 5;
  const dryRun = ((props.getProperty('DRY_RUN') || 'false').trim().toLowerCase() === 'true');

  return {
    valid: missing.length === 0,
    missing: missing,
    folderId: folderId,
    owner: owner,
    repo: repo,
    githubPat: githubPat,
    eventType: eventType,
    maxFilesPerRun: maxFilesPerRun,
    dryRun: dryRun
  };
}

/**
 * Sends a GitHub repository_dispatch event with a strict <= 5 key client_payload.
 * Marks success ONLY on HTTP 204, retries once on transient 429/5xx/network errors,
 * and never logs secrets or auth headers.
 * @private
 */
function dispatchToGitHub_(config, clientPayload, startTime) {
  const url = 'https://api.github.com/repos/' +
    encodeURIComponent(config.owner) + '/' +
    encodeURIComponent(config.repo) + '/dispatches';

  const body = {
    event_type: config.eventType,
    client_payload: {
      file_id: clientPayload.file_id,
      file_name: clientPayload.file_name,
      mime_type: clientPayload.mime_type,
      file_size: clientPayload.file_size,
      modified_time: clientPayload.modified_time
    }
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      Authorization: 'Bearer ' + config.githubPat,
      'User-Agent': 'kyc-drive-watcher/1.0'
    },
    payload: JSON.stringify(body)
  };

  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let isTransient = false;
    try {
      const response = UrlFetchApp.fetch(url, options);
      const statusCode = response.getResponseCode();

      if (statusCode === 204) {
        return true;
      }

      const rawBody = (response.getContentText() || '').slice(0, 400);
      if (statusCode === 401) {
        Logger.log('GitHub API error 401 (Unauthorized): Your GITHUB_PAT is invalid or expired. Generate a new Fine-Grained PAT and update Script Properties.');
        return false;
      }
      if (statusCode === 403) {
        Logger.log('GitHub API error 403 (Forbidden): Ensure GITHUB_PAT has "Contents: Read and write" access to ' + config.owner + '/' + config.repo + ' (or wait if rate-limited).');
        return false;
      }
      if (statusCode === 404) {
        Logger.log('GitHub API error 404 (Not Found): Check GITHUB_OWNER, GITHUB_REPO, and verify GITHUB_PAT grants access to that repo.');
        return false;
      }
      if (statusCode === 422) {
        Logger.log('GitHub API error 422 (Unprocessable Entity): Invalid dispatch payload or event_type. Details: ' + rawBody);
        return false;
      }

      if (statusCode === 429 || statusCode >= 500) {
        isTransient = true;
        Logger.log('GitHub API temporary error ' + statusCode + ' (attempt ' + attempt + '/' + maxAttempts + ').');
      } else {
        Logger.log('GitHub API unexpected status ' + statusCode + ': ' + rawBody);
        return false;
      }
    } catch (err) {
      isTransient = true;
      Logger.log('Network/fetch exception while dispatching to GitHub (attempt ' + attempt + '/' + maxAttempts + '): ' + err.message);
    }

    if (isTransient && attempt < maxAttempts && (Date.now() - startTime < MAX_EXECUTION_MS - 10000)) {
      Utilities.sleep(RETRY_DELAY_MS);
    } else {
      return false;
    }
  }

  return false;
}
