import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { browserWalletService, type WalletContext, type WalletService } from '../../services/wallet';

type WalletContextValue = {
  wallet: WalletContext;
  connecting: boolean;
  service: WalletService;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
};

const WalletContextState = createContext<WalletContextValue | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<WalletContext>({
    status: 'disconnected',
    account: null,
    chainId: null,
    chainName: null,
  });
  const [connecting, setConnecting] = useState(false);
  const service: WalletService = browserWalletService;

  useEffect(() => {
    const provider = window.ethereum;
    if (!provider) return;

    let active = true;
    browserWalletService.getContext().then((context) => {
      if (active) setWallet(context);
    });

    const onAccountsChanged = () => {
      if (active) browserWalletService.getContext().then(setWallet);
    };
    const onChainChanged = () => {
      if (active) browserWalletService.getContext().then(setWallet);
    };

    provider.on?.('accountsChanged', onAccountsChanged);
    provider.on?.('chainChanged', onChainChanged);
    return () => {
      active = false;
      provider.removeListener?.('accountsChanged', onAccountsChanged);
      provider.removeListener?.('chainChanged', onChainChanged);
    };
  }, []);

  const connect = async () => {
    setConnecting(true);
    try {
      setWallet(await service.connect());
    } finally {
      setConnecting(false);
    }
  };

  const disconnect = async () => setWallet(await service.disconnect());

  return (
    <WalletContextState.Provider value={{ wallet, connecting, service, connect, disconnect }}>
      {children}
    </WalletContextState.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWallet() {
  const context = useContext(WalletContextState);
  if (!context) throw new Error('useWallet must be used within WalletProvider');
  return context;
}
