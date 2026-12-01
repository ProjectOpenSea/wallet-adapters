/**
 * Bridge between WalletAdapter and viem's WalletClient.
 *
 * Creates a viem WalletClient from any WalletAdapter, routing eth_sendTransaction,
 * eth_signTypedData_v4 and personal_sign through the adapter's signing backend. Every other
 * request goes to the RPC endpoint. `signMessage` and `signTypedData` throw when the adapter does
 * not support them.
 *
 * @example
 * ```ts
 * import { createWalletFromEnv } from "@opensea/wallet-adapters"
 * import { walletAdapterToViemClient } from "@opensea/wallet-adapters/viem"
 * import { base } from "viem/chains"
 *
 * const adapter = createWalletFromEnv()
 * const client = await walletAdapterToViemClient(adapter, base)
 * ```
 *
 * viem is a peer dependency, so consumers must install it separately.
 */

import {
  type Address,
  type Chain,
  type CustomTransport,
  createPublicClient,
  createWalletClient,
  custom,
  type Hex,
  hexToBytes,
  http,
  type JsonRpcAccount,
  type WalletClient,
} from "viem"
import type { WalletAdapter } from "../types/index.js"
import { requireEvmAdapter } from "../types/index.js"

/** The client the bridge returns: its account is always set, as a JSON-RPC account. */
export type AdapterWalletClient<TChain extends Chain = Chain> = WalletClient<
  CustomTransport,
  TChain,
  JsonRpcAccount
>

interface TransactionParams {
  to: string
  data?: string
  value?: string
  gas?: string
  nonce?: string
  maxFeePerGas?: string
  maxPriorityFeePerGas?: string
}

interface TypedDataJson {
  domain?: Record<string, unknown>
  types: Record<string, Array<{ name: string; type: string }>>
  primaryType: string
  message: Record<string, unknown>
}

/**
 * Takes the `WalletAdapter` union, which is what `createWalletFromEnv()` returns, and throws
 * `WrongChainTypeError` for a Solana wallet, so `walletAdapterToViemClient(createWalletFromEnv(),
 * chain)` compiles without the caller narrowing first. Matches the ethers bridge.
 */
export async function walletAdapterToViemClient<TChain extends Chain>(
  adapter: WalletAdapter,
  chain: TChain,
  rpcUrl?: string,
): Promise<AdapterWalletClient<TChain>> {
  // A Solana wallet reaches here from a TypeScript caller passing the union, or from a JavaScript
  // consumer with no compile step. Without the check the client is built
  // happily around a base58 Solana key: `client.account.address` and `eth_accounts` both report it
  // as an Ethereum address, and the first transaction fails with "An unknown RPC error occurred",
  // which names neither the wallet nor the reason. Verified against a real Privy SVM wallet on
  // wallet-adapters 1.0.0.
  //
  // Before `getAddress()`, not after: viem rejects a base58 key, so a later guard is unreachable
  // and the caller sees an address error instead of a chain-type one.
  const evm = requireEvmAdapter(adapter, "a viem client")
  const address = (await evm.getAddress()) as Address
  const rpc = createPublicClient({ chain, transport: http(rpcUrl) })

  async function request({
    method,
    params,
  }: {
    method: string
    params?: unknown
  }): Promise<unknown> {
    switch (method) {
      case "eth_sendTransaction": {
        const [tx] = params as [TransactionParams]
        const result = await evm.sendTransaction({
          to: tx.to,
          data: tx.data ?? "0x",
          value: tx.value ? String(BigInt(tx.value)) : "0",
          chainId: chain.id,
          gas: tx.gas,
          nonce: tx.nonce ? Number.parseInt(tx.nonce, 16) : undefined,
          maxFeePerGas: tx.maxFeePerGas,
          maxPriorityFeePerGas: tx.maxPriorityFeePerGas,
        })
        return result.hash
      }
      case "eth_signTypedData_v4": {
        if (!evm.signTypedData) {
          throw new Error(
            `signTypedData is not supported by the ${evm.name} adapter`,
          )
        }
        // viem serializes the typed data to JSON, with bigints as decimal strings, and adds
        // EIP712Domain to `types`. Hand the adapter the shape the ethers bridge does.
        const [, json] = params as [Address, string]
        const typedData = JSON.parse(json) as TypedDataJson
        const { EIP712Domain: _domainType, ...types } = typedData.types
        return evm.signTypedData({
          domain: normalizeDomain(typedData.domain ?? {}),
          types,
          primaryType: typedData.primaryType,
          message: typedData.message,
        })
      }
      case "personal_sign": {
        if (!evm.signMessage) {
          throw new Error(
            `signMessage is not supported by the ${evm.name} adapter`,
          )
        }
        // viem hex-encodes the message (a string as its UTF-8 bytes), so sign the bytes.
        const [data] = params as [Hex, Address]
        return evm.signMessage({ message: hexToBytes(data) })
      }
      case "eth_accounts":
      case "eth_requestAccounts":
        return [address]
      case "eth_chainId":
        return `0x${chain.id.toString(16)}`
      default:
        return rpc.request({ method, params } as any)
    }
  }

  // An address (not a local account) makes viem treat it as a JSON-RPC account and send
  // eth_sendTransaction, eth_signTypedData_v4 and personal_sign through the transport above.
  return createWalletClient({
    account: address,
    chain,
    transport: custom({ request }),
  })
}

/**
 * viem's JSON serialization turns a bigint `chainId` into a decimal string. The ethers bridge hands
 * adapters a number when it is a safe integer, and adapters that post the request as JSON (Privy)
 * expect one, so convert it back.
 */
function normalizeDomain(
  domain: Record<string, unknown>,
): Record<string, unknown> {
  const { chainId } = domain
  if (typeof chainId === "string" && /^\d+$/.test(chainId)) {
    const asNumber = Number(chainId)
    if (Number.isSafeInteger(asNumber)) {
      return { ...domain, chainId: asNumber }
    }
  }
  return domain
}
