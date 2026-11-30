export type WalletStatus = 'disconnected' | 'connecting' | 'connected' | 'unsupported' | 'provider-unavailable';

export type WalletContext = {
  status: WalletStatus;
  account: string | null;
  chainId: number | null;
  chainName: string | null;
};

export interface WalletService {
  connect(): Promise<WalletContext>;
  disconnect(): Promise<WalletContext>;
  getContext(): Promise<WalletContext>;
}

type EthereumProvider = {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on?(event: 'accountsChanged', listener: (accounts: string[]) => void): void;
  on?(event: 'chainChanged', listener: (chainId: string) => void): void;
  removeListener?(event: 'accountsChanged', listener: (accounts: string[]) => void): void;
  removeListener?(event: 'chainChanged', listener: (chainId: string) => void): void;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export const SUPPORTED_CHAINS: Record<number, string> = {
  1: 'Ethereum Mainnet',
  11155111: 'Ethereum Sepolia',
};

function contextForChain(account: string | null, chainHex: string | null): WalletContext {
  if (!chainHex) {
    return { status: account ? 'connected' : 'disconnected', account, chainId: null, chainName: null };
  }
  const chainId = Number.parseInt(chainHex, 16);
  const chainName = SUPPORTED_CHAINS[chainId];
  return {
    status: chainName ? 'connected' : 'unsupported',
    account,
    chainId,
    chainName: chainName ?? `Unsupported network (chain ${chainId})`,
  };
}

export const browserWalletService: WalletService = {
  async connect() {
    const provider = window.ethereum;
    if (!provider) return { status: 'provider-unavailable', account: null, chainId: null, chainName: null };
    const accounts = await provider.request({ method: 'eth_requestAccounts' });
    const chainHex = await provider.request({ method: 'eth_chainId' }) as string;
    const account = Array.isArray(accounts) && typeof accounts[0] === 'string' ? accounts[0] : null;
    return contextForChain(account, chainHex);
  },
  async disconnect() {
    return { status: 'disconnected', account: null, chainId: null, chainName: null };
  },
  async getContext() {
    const provider = window.ethereum;
    if (!provider) return { status: 'provider-unavailable', account: null, chainId: null, chainName: null };
    const accounts = await provider.request({ method: 'eth_accounts' }) as string[];
    const chainHex = await provider.request({ method: 'eth_chainId' }) as string;
    return contextForChain(accounts?.[0] ?? null, chainHex);
  },
};

export const mockWalletService: WalletService = {
  async connect() {
    await new Promise((resolve) => window.setTimeout(resolve, 550));
    return {
      status: 'connected',
      account: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      chainId: 1,
      chainName: 'Ethereum Mainnet',
    };
  },
  async disconnect() {
    return { status: 'disconnected', account: null, chainId: null, chainName: null };
  },
  async getContext() {
    return { status: 'disconnected', account: null, chainId: null, chainName: null };
  },
};
