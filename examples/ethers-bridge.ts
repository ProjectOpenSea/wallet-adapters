import {
  createWalletFromEnv,
  requireEvmAdapter,
} from "@opensea/wallet-adapters"
import { walletAdapterToEthersSigner } from "@opensea/wallet-adapters/ethers"
import { Contract, type ContractRunner, JsonRpcProvider } from "ethers"

// For projects already on ethers v6. New code should prefer the viem bridge
// (examples/bridges.ts). The bridge throws WrongChainTypeError when given a
// Solana wallet.
const wallet = requireEvmAdapter(createWalletFromEnv(), "ethers bridge example")

// A standard ethers Signer.
const provider = new JsonRpcProvider("https://mainnet.base.org")
const signer = walletAdapterToEthersSigner(wallet, provider)

// The bridge is typed against ethers' ESM declarations. An API typed with the
// CommonJS declarations (Contract in a CommonJS project) rejects the signer at
// compile time even though it works at runtime, so cast it to that API's
// parameter type.
const token = new Contract(
  "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
  ["function balanceOf(address) view returns (uint256)"],
  signer as unknown as ContractRunner,
)
console.log(await token.balanceOf(await signer.getAddress()))
