import { useNetInfo } from '@react-native-community/netinfo';

export function useOnline() {
  const n = useNetInfo(); // null tant que l'état est inconnu : on n'alarme pas pour rien
  return n.isConnected !== false && n.isInternetReachable !== false;
}
