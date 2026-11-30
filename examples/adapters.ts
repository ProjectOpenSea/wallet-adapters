import {
  BankrAdapter,
  createWalletFromEnv,
  FireblocksAdapter,
  PrivateKeyAdapter,
  PrivyAdapter,
  TurnkeyAdapter,
} from "@opensea/wallet-adapters"

// Each adapter reads its own environment variables; the README lists them.
export const privy = () => PrivyAdapter.fromEnv()
export const fireblocks = () => FireblocksAdapter.fromEnv()
export const turnkey = () => TurnkeyAdapter.fromEnv()
export const bankr = () => BankrAdapter.fromEnv()
export const privateKey = () => PrivateKeyAdapter.fromEnv()

// A Solana wallet. Only Privy supports it, and it reads PRIVY_SVM_WALLET_ID
// instead of PRIVY_WALLET_ID.
export const solana = () => createWalletFromEnv({ chainType: "svm" })
