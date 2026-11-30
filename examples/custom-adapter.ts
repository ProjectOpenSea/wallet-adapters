import type {
  EvmTransactionRequest,
  EvmWalletAdapter,
  SignMessageRequest,
  SignTypedDataRequest,
  TransactionResult,
  WalletCapabilities,
} from "@opensea/wallet-adapters"

// A new provider implements EvmWalletAdapter (or SvmWalletAdapter for Solana).
// Register it in createWalletFromEnv() in src/factory.ts so the CLI and
// tool-sdk detect it from environment variables.
export class MyProviderAdapter implements EvmWalletAdapter {
  readonly name = "my-provider"
  readonly chainType = "evm" as const
  readonly capabilities: WalletCapabilities = {
    signMessage: true,
    signTypedData: true,
    managedGas: true,
    managedNonce: true,
  }

  async getAddress(): Promise<string> {
    throw new Error("Not implemented")
  }

  async sendTransaction(
    _tx: EvmTransactionRequest,
  ): Promise<TransactionResult> {
    throw new Error("Not implemented")
  }

  async signMessage(_request: SignMessageRequest): Promise<string> {
    throw new Error("Not implemented")
  }

  async signTypedData(_request: SignTypedDataRequest): Promise<string> {
    throw new Error("Not implemented")
  }

  static fromEnv(): MyProviderAdapter {
    return new MyProviderAdapter()
  }
}
