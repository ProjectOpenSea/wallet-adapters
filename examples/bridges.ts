import {
  createWalletFromEnv,
  requireEvmAdapter,
} from "@opensea/wallet-adapters"
import { walletAdapterToEthersSigner } from "@opensea/wallet-adapters/ethers"
import { walletAdapterToViemClient } from "@opensea/wallet-adapters/viem"
import { Contract, type ContractRunner, JsonRpcProvider } from "ethers"
import { base } from "viem/chains"

// Both bridges throw WrongChainTypeError when given a Solana wallet.
const wallet = requireEvmAdapter(createWalletFromEnv(), "bridges example")

// A standard viem WalletClient.
const client = await walletAdapterToViemClient(
  wallet,
  base,
  "https://mainnet.base.org",
)
console.log(client.account?.address)

// A standard ethers Signer.
const provider = new JsonRpcProvider("https://mainnet.base.org")
const signer = walletAdapterToEthersSigner(wallet, provider)

// The bridge is typed against ethers' ESM declarations. An API typed with the
// CommonJS declarations (Contract in a CommonJS project, or
// @opensea/seaport-js in any project) rejects the signer at compile time even
// though it works at runtime, so cast it to that API's parameter type.
const token = new Contract(
  "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
  ["function balanceOf(address) view returns (uint256)"],
  signer as unknown as ContractRunner,
)
console.log(await token.balanceOf(await signer.getAddress()))
