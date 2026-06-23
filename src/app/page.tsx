"use client";

import { useState, useEffect } from "react";
import FileUpload from "@/components/FileUpload";
import ProviderCard from "@/components/ProviderCard";
import ProofResult from "@/components/ProofResult";
import {
  connectWallet,
  disconnectWallet,
  isConnected,
  getAddress,
  getActiveProviders,
  prepareUpload,
  uploadFile,
  type UploadResult,
  type Provider,
} from "@/lib/synapse";

type AppState =
  | "connect"
  | "loading-providers"
  | "browse"
  | "select"
  | "preparing"
  | "uploading"
  | "done"
  | "error";

export default function Home() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [state, setState] = useState<AppState>("connect");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<UploadResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);

  useEffect(() => {
    if (isConnected()) {
      setWalletAddress(getAddress());
      loadProviders();
    }
  }, []);

  const loadProviders = async () => {
    setState("loading-providers");
    setError("");
    try {
      const list = await getActiveProviders();
      setProviders(list);
      setState("browse");
    } catch (err) {
      console.error("Failed to load providers:", err);
      setError(err instanceof Error ? err.message : "Failed to load provider list");
      setState("error");
    }
  };

  const handleConnect = async () => {
    setConnecting(true);
    setError("");
    try {
      const addr = await connectWallet();
      setWalletAddress(addr);
      await loadProviders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect wallet");
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    disconnectWallet();
    setWalletAddress(null);
    setState("connect");
    setSelectedProvider(null);
    setResult(null);
  };

  const handleProviderSelect = (provider: Provider) => {
    setSelectedProvider(provider);
    setState("select");
    setError("");
  };

  const handleUpload = async (file: File) => {
    if (!selectedProvider) return;
    setFileName(file.name);
    setFileSize(file.size);
    setError("");

    try {
      setState("preparing");
      setStatus("Checking balance and approving storage...");

      const prep = await prepareUpload(file.size);
      if (prep.transaction) {
        setStatus("Funding storage account... (confirm in MetaMask)");
        await prep.transaction();
      }

      setState("uploading");
      setStatus("Uploading file to provider... (confirm in MetaMask)");

      const uploadResult = await uploadFile(file, Number(selectedProvider.id), (s) =>
        setStatus(s)
      );

      setResult(uploadResult);
      setState("done");
    } catch (err) {
      console.error("Upload failed:", err);
      setError(err instanceof Error ? err.message : "Upload failed. Check console for details.");
      setState("error");
    }
  };

  const handleReset = () => {
    setSelectedProvider(null);
    setResult(null);
    setState("browse");
    setError("");
    setFileName("");
    setFileSize(0);
  };

  const shortAddress = walletAddress
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : null;

  return (
    <main className="main">
      <header className="header">
        <div className="header-top">
          <h1 className="logo">
            <span className="logo-icon">&#9733;</span> ProofMarket
          </h1>
          {walletAddress ? (
            <div className="wallet-info">
              <span className="wallet-address">{shortAddress}</span>
              <button className="btn-ghost" onClick={handleDisconnect}>
                Disconnect
              </button>
            </div>
          ) : (
            <button
              className="btn-primary btn-connect"
              onClick={handleConnect}
              disabled={connecting}
            >
              {connecting ? "Connecting..." : "Connect MetaMask"}
            </button>
          )}
        </div>
        <p className="tagline">Browse Filecoin storage providers and pick the one for your data</p>
      </header>

      <section className="content">
        {state === "connect" && !walletAddress && (
          <div className="connect-prompt">
            <div className="connect-icon">&#128722;</div>
            <h2>Storage Provider Marketplace</h2>
            <p>
              Connect your wallet to browse active Filecoin storage providers on-chain
              and select one to store your file.
            </p>
            <p className="connect-hint">
              Make sure you&apos;re on the <strong>Calibration testnet</strong> and have
              test tFIL and tUSDFC.
            </p>
            <button
              className="btn-primary"
              onClick={handleConnect}
              disabled={connecting}
            >
              {connecting ? "Connecting..." : "Connect MetaMask"}
            </button>
          </div>
        )}

        {state === "loading-providers" && (
          <div className="status-area">
            <div className="spinner" />
            <span className="status-text">Loading storage providers from on-chain registry...</span>
          </div>
        )}

        {state === "error" && error && (
          <div className="error-area">
            <span className="error-text">{error}</span>
            <button className="btn-secondary" onClick={() => walletAddress ? loadProviders() : setState("connect")}>
              Try Again
            </button>
          </div>
        )}

        {state === "browse" && providers.length > 0 && (
          <>
            <div className="marketplace-header">
              <h2 className="section-title">
                Available Storage Providers
                <span className="provider-count">{providers.length} active</span>
              </h2>
              <p className="section-subtitle">
                Select a provider to store your file. Each provider is registered
                on the Filecoin on-chain Service Provider Registry.
              </p>
            </div>
            <div className="provider-grid">
              {providers.map((p) => (
                <ProviderCard key={p.id.toString()} provider={p} onSelect={handleProviderSelect} />
              ))}
            </div>
          </>
        )}

        {state === "browse" && providers.length === 0 && (
          <div className="status-area">
            <span className="status-text">No active providers found on Calibration.</span>
          </div>
        )}

        {(state === "select" || state === "preparing" || state === "uploading") && selectedProvider && (
          <>
            <div className="selected-provider-bar">
              <span className="selected-label">Selected provider:</span>
              <span className="selected-name">{selectedProvider.name}</span>
              {(state === "preparing" || state === "uploading") ? (
                <span className="selected-badge active">Uploading...</span>
              ) : (
                <button className="btn-ghost" onClick={() => { setSelectedProvider(null); setState("browse"); }}>
                  Change
                </button>
              )}
            </div>

            {state === "select" && (
              <FileUpload onFileSelected={handleUpload} disabled={false} />
            )}

            {(state === "preparing" || state === "uploading") && (
              <div className="status-area">
                <div className="spinner" />
                <span className="status-text">{status}</span>
              </div>
            )}
          </>
        )}

        {state === "done" && result && (
          <>
            <ProofResult
              pieceCid={result.pieceCid}
              dataSetId={result.dataSetId}
              provider={selectedProvider}
              fileName={fileName}
              fileSize={fileSize}
            />
            <button className="btn-primary upload-another" onClick={handleReset}>
              Store Another File
            </button>
          </>
        )}
      </section>

      <footer className="footer">
        <p>
          Powered by <a href="https://docs.filecoin.cloud" target="_blank" rel="noopener noreferrer">Filecoin Onchain Cloud</a> &middot; Synapse SDK
        </p>
      </footer>
    </main>
  );
}
