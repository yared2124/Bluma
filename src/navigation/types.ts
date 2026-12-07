import { NavigatorScreenParams } from '@react-navigation/native';
import { Difficulty } from '../domain/ai';

export type GameParams = {
  mode: 'local' | 'ai' | 'bluetooth' | 'bluetooth-demo' | 'tournament';
  difficulty?: Difficulty;
  opponentName?: string;
  bluetoothRole?: 'host' | 'guest';
  bluetoothPeerId?: string;
  resume?: boolean;
  tournament?: { id: string; matchId: string; p1: string; p2: string };
};

export type RootStackParamList = {
  Splash: undefined;
  Welcome: undefined;
  Main: NavigatorScreenParams<TabParamList> | undefined;
  Game: GameParams;
  History: undefined;
  Leaderboard: undefined;
  BluetoothDiscovery: undefined;
  ConnectionRequest: { peerName: string };
  CreateTournament: undefined;
  BtTournamentHost: undefined;
  BtTournamentJoin: undefined;
  TournamentBracket: { id: string };
  Settings: undefined;
  About: undefined;
};

export type TabParamList = {
  Home: undefined;
  Play: undefined;
  Tournaments: undefined;
  Profile: undefined;
  About: undefined;
};
