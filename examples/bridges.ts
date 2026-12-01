import {
  createWalletFromEnv,
  requireEvmAdapter,
} from "@opensea/wallet-adapters"
import { walletAdapterToViemClient } from "@opensea/wallet-adapters/viem"
import { createPublicClient, erc20Abi, http } from "viem"
import { base } from "viem/chains"

// The bridge throws WrongChainTypeError when given a Solana wallet.
const wallet = requireEvmAdapter(createWalletFromEnv(), "bridges example")

// A standard viem WalletClient. Transactions, typed data and messages go
// through the adapter; every other request goes to the RPC URL.
const client = await walletAdapterToViemClient(
  wallet,
  base,
  "https://mainnet.base.org",
)
const signature = await client.signMessage({ message: "hello" })
console.log(signature)

const publicClient = createPublicClient({
  chain: base,
  transport: http("https://mainnet.base.org"),
})
const balance = await publicClient.readContract({
  address: "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
  abi: erc20Abi,
  functionName: "balanceOf",
  args: [client.account.address],
})
console.log(balance)
