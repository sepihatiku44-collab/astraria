import { createDevelopmentAccount, createSupabaseAccount, type Account } from './account';
import type { CloudConfig } from './cloud-config';
import { GameServer } from './game-server';

/** Everything for playing with others. The page loads this only when somebody wants to. */
export interface Online {
  account: Account;
  server: GameServer;
}

export function connectOnline(serverUrl: string, cloud: CloudConfig | null): Online {
  const account = cloud ? createSupabaseAccount(cloud) : createDevelopmentAccount(serverUrl);
  return { account, server: new GameServer(serverUrl, () => account.token()) };
}
