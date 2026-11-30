import {
  createWalletFromEnv,
  requireEvmAdapter,
} from "@opensea/wallet-adapters"

// Auto-detects the provider from environment variables.
// Priority: Privy > Fireblocks > Turnkey > Bankr > PrivateKey
const wallet = requireEvmAdapter(createWalletFromEnv(), "quick start")

const address = await wallet.getAddress()
const result = await wallet.sendTransaction({
  to: "0x0000000000000000000000000000000000000001",
  data: "0x",
  value: "0",
  chainId: 8453,
})
console.log(`${address} sent ${result.hash}`)
