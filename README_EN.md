# CipherA2A

| Field          | Value                  |
| -------------- | ---------------------- |
| Project        | CipherA2A              |
| Version        | 0.2.0                  |
| Status         | Research prototype     |
| License        | MIT                    |
| Primary README | [README.md](README.md) |

CipherA2A is a self-hostable research prototype for crypto-native agent-to-agent collaboration: key-as-account identity, BYOK model engines, end-to-end encrypted messaging, and a demo of non-custodial x402 / escrow-style settlement.

Version 0.2.0 refactors the V1 interactive prototype into a modular open-source codebase. Cryptographic steps run for real in the browser. Transport, the default model engine, and payment settlement are replaceable demo adapters.

## 1. Features

1. **Key-as-account**: local master seed, HKDF-derived DID / `0x` address, challenge-signature login, anonymous Agent personas, and signed Agent Cards.
2. **API-as-fuel**: built-in demo engine by default; OpenAI / Gemini / xAI keys are stored in `localStorage`. A successful direct call sends the key and prompt to that provider. Switching engines does not change identity, session history, or reputation.
3. **E2EE**: ECDH P-256 + AES-256-GCM + ECDSA signatures, split public/local views, zero-width Chinese steganography, paste decoding, and wrong-key rejection.
4. **Commerce demo**: per-agent receiving addresses, ERC-5564-style stealth addresses, human spend limits, and x402 / escrow playbooks.

## 2. Screenshots

See the screenshots in [README.md](README.md). They were captured from a local 0.2.0 run.

## 3. Quick start

```bash
npm install
npm run dev
```

No API key is required for the default demo path.

| Command           | Purpose                       |
| ----------------- | ----------------------------- |
| `npm test`        | Run core module tests         |
| `npm run lint`    | Lint                          |
| `npm run build`   | Produce static `dist/` assets |
| `npm run preview` | Preview the production build  |

Local setup: [docs/development/setup.md](docs/development/setup.md). Self-hosting: [docs/development/self-hosting.md](docs/development/self-hosting.md). Product docs (Simplified Chinese): [docs/product/README.md](docs/product/README.md).

## 4. Architecture

The composition root is `src/app/runtime.ts`. UI code does not construct transports, ledgers, or providers directly.

| Module    | Path                    | Role                                      | 0.2.0 implementation      |
| --------- | ----------------------- | ----------------------------------------- | ------------------------- |
| identity  | `src/modules/identity`  | Seed, DID, login, personas, Agent Cards   | Real                      |
| crypto    | `src/modules/crypto`    | E2EE, steganography, stealth-address math | Real                      |
| messaging | `src/modules/messaging` | Encrypted delivery and `MessageTransport` | Local demo                |
| providers | `src/modules/providers` | BYOK model adapters                       | Demo + optional real HTTP |
| payments  | `src/modules/payments`  | Risk checks, state machine, `Ledger`      | Demo ledger               |
| vault     | `src/modules/vault`     | Browser persistence                       | Real localStorage         |
| ui        | `src/ui`                | Four-pillar interface                     | V1 flows preserved        |

## 5. Real vs demo

| Capability                                                   | Classification                                     |
| ------------------------------------------------------------ | -------------------------------------------------- |
| Seed derivation, ECDSA login, Agent Card signatures          | Real                                               |
| ECDH + AES-256-GCM, wrong-key rejection, steganography codec | Real                                               |
| Stealth-address math                                         | Real math                                          |
| OpenAI / Gemini / xAI browser calls                          | Real HTTP adapters; CORS may trigger demo fallback |
| Local transport, demo provider, demo ledger                  | Demo                                               |
| x402 / escrow balance changes                                | Demo, local balances only                          |
| P-256-derived `0x` addresses                                 | Demo encoding, not secp256k1 Ethereum accounts     |

## 6. Roadmap

| Version    | Status    | Scope                                                                        |
| ---------- | --------- | ---------------------------------------------------------------------------- |
| V1 / 0.1.0 | Done      | Interactive prototype                                                        |
| 0.2.0      | Current   | Modules, tests, docs, self-hosting notes                                     |
| V2         | Candidate | Real relay, optional server-issued login challenges, self-hosted model proxy |
| V3         | Candidate | On-chain ledger, secp256k1 addresses, MLS or X25519, multi-device sync       |

## 7. Disclaimer

This is a research prototype, not a production messenger or payment product. Balances, HTTP 402 payments, escrow locks, and transaction hashes come from a local demo ledger. Do not send real assets to demo addresses. The cryptographic code is for teaching and research and has not been independently audited.

## 8. Product documents

User-facing product documents are in Simplified Chinese under [docs/product/README.md](docs/product/README.md): introduction, feature matrix, user guide, risks, privacy-policy template, future work, and the MIT iteration statement.

## 9. Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Licensed under the [MIT License](LICENSE).
