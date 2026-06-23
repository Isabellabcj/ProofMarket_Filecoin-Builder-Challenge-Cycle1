"use client";

import type { Provider } from "@/lib/synapse";

interface ProofResultProps {
  pieceCid: string;
  dataSetId: string | null;
  provider: Provider | null;
  fileName: string;
  fileSize: number;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ProofResult({
  pieceCid,
  dataSetId,
  provider,
  fileName,
  fileSize,
}: ProofResultProps) {
  return (
    <div className="proof-result">
      <div className="proof-header">
        <div className="proof-badge live">
          <span className="badge-dot" />
          STORED ON FILECOIN
        </div>
        <h2 className="proof-title">File Stored Successfully</h2>
      </div>

      <div className="proof-card">
        <div className="proof-field">
          <label>File</label>
          <span className="proof-value">{fileName}</span>
        </div>
        <div className="proof-field">
          <label>Size</label>
          <span className="proof-value">{formatSize(fileSize)}</span>
        </div>
        {provider && (
          <div className="proof-field">
            <label>Provider</label>
            <span className="proof-value">{provider.name}</span>
          </div>
        )}
        <div className="proof-field">
          <label>PieceCID</label>
          <span className="proof-value mono">{pieceCid}</span>
        </div>
        {dataSetId !== null && (
          <div className="proof-field">
            <label>Data Set ID</label>
            <span className="proof-value">{String(dataSetId)}</span>
          </div>
        )}
      </div>

      <div className="proof-heartbeat">
        <div className="heartbeat-pulse active" />
        <span>
          Your file is stored and the provider must cryptographically prove
          data possession each proving period. The PieceCID above is your
          immutable proof of existence on Filecoin.
        </span>
      </div>

      <div className="proof-explanation">
        <h3>How the marketplace works</h3>
        <p>
          You selected a provider from the on-chain <strong>Service Provider Registry</strong> on
          Filecoin Calibration testnet. Your file was uploaded directly to the provider&apos;s
          PDP service and committed on-chain as a data set.
        </p>
        <p>
          The provider now participates in <strong>Proof of Data Possession (PDP)</strong> —
          a challenge-response protocol where the blockchain verifies they still hold your
          data. Failure to prove results in on-chain penalties.
        </p>
      </div>

      <div className="proof-actions">
        <a
          className="btn-secondary"
          href={`https://calibration.filscan.io/`}
          target="_blank"
          rel="noopener noreferrer"
        >
          View on Calibration Explorer
        </a>
      </div>
    </div>
  );
}
