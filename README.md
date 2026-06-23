# ProofMarket

**Choose your Filecoin storage provider. Store with confidence.**

A marketplace that connects you directly to Filecoin storage providers registered on-chain. Browse real provider profiles — names, locations, prices, capacity — select one, and upload your file. What you get is not just storage, but cryptographic proof that your data exists and is being actively verified.

## What is this?

ProofMarket turns Filecoin's Service Provider Registry into a browsable marketplace. Storage providers register themselves on-chain with their PDP offering details — service URL, price per TiB per day, location, capacity, proving period — and you pick the one that fits your needs.

When you upload a file to your chosen provider:

1. Your file is stored directly by that provider's PDP service
2. A **data set** is created on the Filecoin Warm Storage Service contract
3. The provider enters **Proof of Data Possession (PDP)** challenge cycles, where the blockchain repeatedly asks them to cryptographically prove they still hold your data
4. You receive a **PieceCID** — the unique content identifier that acts as your immutable proof of existence on Filecoin

This is not a generic file upload app. The Filecoin storage layer is the entire product — you see the providers, you pick one, and you watch your data get proven alive.

## What makes it different

- **Provider transparency**: Every provider listed is registered on the Filecoin on-chain Service Provider Registry. You see their identity, pricing, location, and capacity before you upload.
- **Real on-chain data**: The provider list is fetched live from Calibration testnet, not mocked or hardcoded.
- **Verifiable storage**: Your upload is backed by PDP — cryptographic challenge-response proofs that run on every proving period. If a provider loses your data, they fail the challenge on-chain.

## Tech stack

- **Next.js** — React framework
- **Synapse SDK** (`@filoz/synapse-sdk`) — Filecoin Onchain Cloud integration
- **Viem** — Ethereum interaction and wallet management
- **MetaMask** — Browser wallet for Calibration testnet

No backend needed. All data comes from on-chain via the Synapse SDK.

## Getting started

### Prerequisites

- Node.js 18+
- MetaMask browser extension
- MetaMask set to **Filecoin Calibration testnet** (chain ID 314159)
- **tFIL** for gas fees ([Calibration faucet](https://faucet.calibration.fildev.network/))
- **tUSDFC** for storage payments ([USDFC faucet](https://faucet.usdfc.zondax.net/))

### Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), connect MetaMask, and start browsing providers.

No environment variables required.
