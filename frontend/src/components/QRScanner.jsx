import { useCallback, useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";


function extractToken(value) {
  if (!value) return "";
  // Handle full URLs like http://localhost:8000/patient/uuid-here
  const segments = value.split("/");
  return segments.at(-1) || value;
}


export default function QRScanner({ onDetected }) {
  const [manualToken, setManualToken] = useState("");
  const [scannerActive, setScannerActive] = useState(false);
  const [scanStatus, setScanStatus] = useState("");
  const [scanError, setScanError] = useState("");
  const callbackRef = useRef(onDetected);
  const html5QrRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    callbackRef.current = onDetected;
  }, [onDetected]);

  // ─── Camera Scanner ───
  const startCamera = async () => {
    setScanError("");
    setScanStatus("Requesting camera access...");
    setScannerActive(true);

    // Wait for DOM to have #reader
    await new Promise((r) => setTimeout(r, 150));

    try {
      const html5Qr = new Html5Qrcode("reader");
      html5QrRef.current = html5Qr;

      await html5Qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          const token = extractToken(decodedText);
          setScanStatus(`✓ QR detected: ${token.slice(0, 8)}...`);
          html5Qr.stop().catch(() => {});
          html5QrRef.current = null;
          setScannerActive(false);
          callbackRef.current(token);
        },
        () => {} // ignore "no QR found" per-frame
      );

      setScanStatus("Camera active — point at a QR code");
    } catch (err) {
      setScanError(
        err?.message?.includes("NotAllowed")
          ? "Camera permission denied. Allow camera access in browser settings."
          : err?.message?.includes("NotFound")
          ? "No camera found on this device. Use 'Scan from Image' instead."
          : `Camera error: ${err?.message || err}`
      );
      setScannerActive(false);
    }
  };

  const stopCamera = async () => {
    if (html5QrRef.current) {
      try {
        await html5QrRef.current.stop();
      } catch {}
      html5QrRef.current = null;
    }
    setScannerActive(false);
    setScanStatus("");
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (html5QrRef.current) {
        html5QrRef.current.stop().catch(() => {});
        html5QrRef.current = null;
      }
    };
  }, []);

  // ─── File/Image Scanner ───
  const handleFileScan = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setScanError("");
    setScanStatus("Scanning image...");

    try {
      const html5Qr = new Html5Qrcode("file-scanner");
      const result = await html5Qr.scanFile(file, true);
      const token = extractToken(result);
      setScanStatus(`✓ QR found in image: ${token.slice(0, 8)}...`);
      html5Qr.clear();
      callbackRef.current(token);
    } catch {
      setScanError("No QR code found in the image. Try a clearer screenshot.");
    }

    // Reset file input so the same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ─── Manual Token ───
  const handleManualLookup = useCallback(() => {
    const token = extractToken(manualToken.trim());
    if (token) {
      onDetected(token);
      setManualToken("");
    }
  }, [manualToken, onDetected]);

  return (
    <section className="card section-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Module 02</p>
          <h2>QR Clinical Access</h2>
        </div>
      </div>

      <div className="scanner-methods">
        {/* Method 1: Camera */}
        <div className="scan-method">
          <button type="button" onClick={scannerActive ? stopCamera : startCamera}>
            {scannerActive ? "⏹ Stop Camera" : "📷 Scan with Camera"}
          </button>
          <span className="muted">Point phone/webcam at a QR code</span>
        </div>

        {/* Method 2: Image Upload */}
        <div className="scan-method">
          <button type="button" className="secondary-button" onClick={() => fileInputRef.current?.click()}>
            🖼 Scan from Image
          </button>
          <span className="muted">Upload a screenshot of the QR</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileScan}
            style={{ display: "none" }}
          />
        </div>

        {/* Method 3: Manual Token */}
        <div className="scan-method">
          <div className="manual-token-row">
            <input
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="Paste QR token or URL"
              onKeyDown={(e) => e.key === "Enter" && handleManualLookup()}
            />
            <button type="button" className="secondary-button" onClick={handleManualLookup}>
              Open
            </button>
          </div>
          <span className="muted">Paste the token copied from a patient card</span>
        </div>
      </div>

      {scanStatus ? <p className="scan-status">{scanStatus}</p> : null}
      {scanError ? <p className="error-text">{scanError}</p> : null}

      {scannerActive ? <div id="reader" className="scanner-box" /> : null}
      {/* Hidden div for file-based scanning */}
      <div id="file-scanner" style={{ display: "none" }} />
    </section>
  );
}