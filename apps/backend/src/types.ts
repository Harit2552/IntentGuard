import type { Request } from 'express';

export type AuthUser = {
  id: string;
  displayName: string;
  email: string;
};

export type AuthenticatedRequest = Request & { authUser?: AuthUser };

export type IntentDraft = {
  id: string;
  userId: string;
  operation: 'transfer';
  asset: 'ETH';
  amount: string;
  recipient: string;
  network: 'Ethereum Mainnet' | 'Ethereum Sepolia';
  chainId: number;
  account: string | null;
  limit: string;
  draftVersion: number;
  createdAt: string;
};
