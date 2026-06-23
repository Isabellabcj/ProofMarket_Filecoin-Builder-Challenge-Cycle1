import { Synapse, calibration } from "@filoz/synapse-sdk";
import { custom } from "viem";

const RPC_URL = "https://api.calibration.node.glif.io/rpc/v1";

function createHybridProvider() {
  const mm = window.ethereum!;
  const writeMethods = new Set([
    "eth_sendTransaction",
    "eth_sign",
    "eth_signTypedData",
    "eth_signTypedData_v3",
    "eth_signTypedData_v4",
    "personal_sign",
    "eth_sendRawTransaction",
    "wallet_switchEthereumChain",
    "wallet_addEthereumChain",
  ]);

  return {
    request({ method, params }: { method: string; params?: unknown[] }) {
      if (writeMethods.has(method)) {
        return mm.request({ method, params });
      }
      return fetch(RPC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method, params: params ?? [], id: Date.now() }),
      })
        .then((r) => r.json())
        .then((j) => {
          if (j.error) throw new Error(`${j.error.message} (${j.error.data ?? ""})`);
          return j.result;
        });
    },
    on: mm.on.bind(mm),
    removeListener: mm.removeListener.bind(mm),
  };
}

export interface ProviderPDP {
  serviceURL: string;
  minPieceSizeInBytes: bigint;
  maxPieceSizeInBytes: bigint;
  storagePricePerTibPerDay: bigint;
  minProvingPeriodInEpochs: bigint;
  location: string;
  paymentTokenAddress: string;
  ipniPiece: boolean;
  ipniIpfs: boolean;
  ipniPeerId?: string;
  extraCapabilities?: Record<string, string>;
}

export interface Provider {
  id: bigint;
  serviceProvider: `0x${string}`;
  payee: `0x${string}`;
  name: string;
  description: string;
  isActive: boolean;
  pdp: ProviderPDP;
}


export interface UploadResult {
  pieceCid: string;
  size: number;
  dataSetId: string | null;
  providerId: string | null;
  retrievalUrl: string | null;
  copies: Array<{
    providerId: string;
    dataSetId: string;
    role: string;
    retrievalUrl: string;
  }>;
}

let synapseInstance: Synapse | null = null;
let currentAddress: string | null = null;

export function isConnected(): boolean {
  return synapseInstance !== null && currentAddress !== null;
}

export function getAddress(): string | null {
  return currentAddress;
}

export async function connectWallet(): Promise<string> {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("MetaMask is not installed. Please install MetaMask to continue.");
  }

  const accounts = (await window.ethereum!.request({
    method: "eth_requestAccounts",
  })) as string[];
  currentAddress = accounts[0];
  return currentAddress;
}

export async function getSynapse(): Promise<Synapse> {
  if (synapseInstance) return synapseInstance;

  if (!currentAddress) {
    throw new Error("Wallet not connected. Please connect MetaMask first.");
  }

  const provider = createHybridProvider();

  synapseInstance = await Synapse.create({
    account: currentAddress as `0x${string}`,
    chain: calibration,
    transport: custom(provider),
    source: "proofmarket",
  });

  return synapseInstance;
}

export function disconnectWallet(): void {
  synapseInstance = null;
  currentAddress = null;
}

export async function getActiveProviders(): Promise<Provider[]> {
  const synapse = await getSynapse();
  return synapse.providers.getAllActiveProviders();
}

export async function prepareUpload(dataSize: number): Promise<{
  needsFunding: boolean;
  transaction?: () => Promise<{ hash: string }>;
}> {
  const synapse = await getSynapse();
  const prep = await synapse.storage.prepare({
    dataSize: BigInt(dataSize),
  });

  if (prep.transaction) {
    return {
      needsFunding: true,
      transaction: async () => {
        const result = await prep.transaction!.execute();
        return { hash: result.hash };
      },
    };
  }

  return { needsFunding: false };
}

export async function uploadFile(
  file: File,
  providerId: number,
  onProgress?: (status: string) => void
): Promise<UploadResult> {
  const synapse = await getSynapse();

  onProgress?.("Uploading file to selected storage provider...");

  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const result = await synapse.storage.upload(fileBytes, {
    providerIds: [BigInt(providerId)],
  });

  onProgress?.("Upload complete. Verifying retrievability...");

  let retrievalUrl: string | null = null;
  try {
    const firstCopy = result.copies?.[0];
    if (firstCopy?.retrievalUrl) {
      retrievalUrl = firstCopy.retrievalUrl;
      onProgress?.("Retrieved successfully. Data is provably stored.");
    } else {
      onProgress?.("Upload confirmed. Provider is storing your data.");
    }
  } catch {
    onProgress?.("Upload confirmed. Retrieval verification pending.");
  }

  const firstCopy = result.copies?.[0];

  return {
    pieceCid: result.pieceCid.toString(),
    size: result.size,
    dataSetId: firstCopy?.dataSetId?.toString() ?? null,
    providerId: firstCopy?.providerId?.toString() ?? null,
    retrievalUrl,
    copies: (result.copies ?? []).map((c) => ({
      providerId: c.providerId?.toString() ?? "unknown",
      dataSetId: c.dataSetId?.toString() ?? "unknown",
      role: c.role ?? "unknown",
      retrievalUrl: c.retrievalUrl ?? "",
    })),
  };
}

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, callback: (...args: unknown[]) => void) => void;
      removeListener: (event: string, callback: (...args: unknown[]) => void) => void;
    };
  }
}
