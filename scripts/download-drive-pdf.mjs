/**
 * Know Your Car — Direct Google Drive Private PDF Downloader (Zero Dependencies)
 *
 * Performs standard Google OAuth2 Service Account JWT exchange (RS256 via
 * built-in node:crypto -> https://oauth2.googleapis.com/token) so private
 * Google Drive PDFs download cleanly without requiring iamcredentials API or
 * Service Account Token Creator IAM roles.
 *
 * Required environment variables:
 * - GOOGLE_SERVICE_ACCOUNT_JSON : Full JSON key of the read-only Service Account
 * - DRIVE_FILE_ID               : Google Drive file ID (validated strictly)
 * - PDF_PATH                    : Destination file path for the verified PDF
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const MAX_PDF_BYTES = 52428800; // 50 MB Gemini API PDF limit
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.readonly";
const FILE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,128}$/;

function base64Url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function createServiceAccountJwt(sa, nowSeconds = Math.floor(Date.now() / 1000)) {
  const tokenUri = sa.token_uri || "https://oauth2.googleapis.com/token";
  const parsedTokenUri = new URL(tokenUri);
  if (parsedTokenUri.protocol !== "https:") {
    throw new Error("Service account token_uri must use https://.");
  }

  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: DRIVE_SCOPE,
      aud: tokenUri,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    })
  );
  const unsigned = `${header}.${claimSet}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = base64Url(signer.sign(sa.private_key));
  return { assertion: `${unsigned}.${signature}`, tokenUri };
}

async function fetchAccessToken(sa) {
  const { assertion, tokenUri } = createServiceAccountJwt(sa);
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion,
  });

  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    const errText = (await res.text()).slice(0, 300);
    throw new Error(`Google OAuth2 token exchange failed (HTTP ${res.status}): ${errText}`);
  }

  const data = await res.json();
  if (!data.access_token || typeof data.access_token !== "string") {
    throw new Error("Google OAuth2 response did not contain an access_token.");
  }
  console.log(`::add-mask::${data.access_token}`);
  return data.access_token;
}

async function downloadDrivePdf(accessToken, fileId, destPath, clientEmail) {
  const driveUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`;
  const res = await fetch(driveUrl, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
    redirect: "follow",
  });

  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    if (res.status === 403 || res.status === 404) {
      throw new Error(
        `Google Drive returned HTTP ${res.status} for file ${fileId}. Check that your KYC-Publish-Queue folder is shared as Viewer with "${clientEmail}". Details: ${detail}`
      );
    }
    throw new Error(`Google Drive download failed (HTTP ${res.status}): ${detail}`);
  }

  const contentLengthHeader = res.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_PDF_BYTES) {
      throw new Error(`PDF exceeds 50 MB limit (${declaredBytes} bytes).`);
    }
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.length === 0) {
    throw new Error("Downloaded PDF is empty.");
  }
  if (buffer.length > MAX_PDF_BYTES) {
    throw new Error(`Downloaded PDF exceeds 50 MB limit (${buffer.length} bytes).`);
  }
  const magic = buffer.subarray(0, 5).toString("ascii");
  if (magic !== "%PDF-") {
    throw new Error("Downloaded file does not begin with a valid %PDF- header.");
  }

  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const tmpPath = `${destPath}.tmp`;
  fs.writeFileSync(tmpPath, buffer);
  fs.renameSync(tmpPath, destPath);
  console.log(`Verified PDF download at ${destPath} (${buffer.length} bytes).`);
}

async function main() {
  const saRaw = requireEnv("GOOGLE_SERVICE_ACCOUNT_JSON");
  const fileId = requireEnv("DRIVE_FILE_ID");
  const destPath = requireEnv("PDF_PATH");

  if (!FILE_ID_PATTERN.test(fileId)) {
    throw new Error(`Invalid DRIVE_FILE_ID format: ${fileId}`);
  }

  let sa;
  try {
    sa = JSON.parse(saRaw);
  } catch {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON secret is not valid JSON. Copy the entire downloaded .json key file.");
  }

  if (!sa.client_email || !sa.private_key) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is missing client_email or private_key.");
  }

  console.log(`Authenticating as Service Account: ${sa.client_email}`);
  const accessToken = await fetchAccessToken(sa);
  await downloadDrivePdf(accessToken, fileId, destPath, sa.client_email);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
if (isDirectRun) {
  main().catch((err) => {
    console.error(`Drive PDF download failed: ${err?.message || err}`);
    process.exit(1);
  });
}
