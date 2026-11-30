import {
  createWalletFromEnv,
  requireEvmAdapter,
} from "@opensea/wallet-adapters"

const wallet = requireEvmAdapter(createWalletFromEnv(), "capabilities example")

// Each adapter declares what it supports, so callers can check before calling
// an optional method.
if (wallet.capabilities.signMessage) {
  const signature = await wallet.signMessage?.({ message: "hello" })
  console.log(signature)
}

if (wallet.capabilities.managedGas) {
  // No need to estimate gas: the provider handles it.
}

// Trace adapter calls.
wallet.onRequest = (method, params) => {
  console.log(`-> ${method}`, params)
}
wallet.onResponse = (method, result, durationMs) => {
  console.log(`<- ${method} (${durationMs}ms)`, result)
}
