import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/PrimaryButton';
import { LoginScreen } from '../components/LoginScreen';
import { StatusBadge } from '../components/StatusBadge';
import type { Entrega } from '../features/entregas/types';
import { listarEntregas, resetarDemo } from '../services/entregas';
import { getAuthToken } from '../services/auth';
import { ApiError } from '../services/http';
import { USE_MOCK } from '../services/config';
import { colors, spacing } from '../theme/tokens';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível carregar as entregas.';
}

function getNeighborhood(address: string): string {
  return address.split('—')[1]?.split(',')[0]?.trim() || 'Bairro não informado';
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [entregas, setEntregas] = useState<Entrega[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [authReady, setAuthReady] = useState(USE_MOCK);
  const [authenticated, setAuthenticated] = useState(USE_MOCK);

  useEffect(() => {
    if (USE_MOCK) return;
    let active = true;
    void getAuthToken()
      .then((token) => {
        if (active) setAuthenticated(Boolean(token));
      })
      .catch((authError: unknown) => {
        if (active) setError(getErrorMessage(authError));
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadEntregas = useCallback(async () => {
    try {
      setEntregas(await listarEntregas());
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401 && !USE_MOCK) {
        setAuthenticated(false);
      } else {
        setError(getErrorMessage(loadError));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!authReady || !authenticated) return undefined;
      let active = true;
      void listarEntregas()
        .then((items) => {
          if (active) {
            setEntregas(items);
            setError('');
          }
        })
        .catch((loadError: unknown) => {
          if (active) {
            if (loadError instanceof ApiError && loadError.status === 401 && !USE_MOCK) {
              setAuthenticated(false);
            } else {
              setError(getErrorMessage(loadError));
            }
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [authReady, authenticated]),
  );

  const retryLoad = () => {
    setLoading(true);
    setError('');
    void loadEntregas();
  };

  const refreshList = () => {
    setRefreshing(true);
    setError('');
    void loadEntregas();
  };

  const handleReset = async () => {
    setResetting(true);
    setError('');
    try {
      await resetarDemo();
      await loadEntregas();
    } catch (resetError) {
      setError(getErrorMessage(resetError));
    } finally {
      setResetting(false);
    }
  };

  if (!authReady) {
    return (
      <View style={styles.screen}>
        <View style={styles.state}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.stateText}>Verificando acesso...</Text>
        </View>
      </View>
    );
  }

  if (!authenticated) {
    return (
      <LoginScreen
        onLoggedIn={() => {
          setAuthenticated(true);
          setError('');
          setLoading(true);
        }}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshList} />}
      >
        <View style={styles.top}>
          <View>
            <Text style={styles.eyebrow}>CAMADA DE ENTREGA</Text>
            <Text style={styles.title}>Minhas entregas</Text>
          </View>
          {USE_MOCK && (
            <Pressable
              accessibilityRole="button"
              disabled={resetting}
              onPress={() => void handleReset()}
              style={styles.reset}
            >
              <Text style={styles.resetLabel}>{resetting ? 'Resetando...' : 'Resetar demo'}</Text>
            </Pressable>
          )}
        </View>
        <Text style={styles.subtitle}>Confira o ponto de entrega e siga a próxima ação.</Text>

        {loading ? (
          <View style={styles.state}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.stateText}>Carregando entregas...</Text>
          </View>
        ) : error ? (
          <View style={[styles.state, styles.stateCard]}>
            <Text style={styles.stateTitle}>Não foi possível carregar</Text>
            <Text style={styles.stateText}>{error}</Text>
            <PrimaryButton label="Tentar novamente" onPress={retryLoad} />
          </View>
        ) : entregas.length === 0 ? (
          <View style={[styles.state, styles.stateCard]}>
            <Text style={styles.stateTitle}>Nenhuma entrega atribuída</Text>
            <Text style={styles.stateText}>Quando houver uma nova entrega, ela aparecerá aqui.</Text>
            <PrimaryButton label="Atualizar lista" onPress={refreshList} secondary />
          </View>
        ) : (
          <View style={styles.list}>
            {entregas.map((entrega) => (
              <View key={entrega.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.id}>Entrega #{entrega.id}</Text>
                  <StatusBadge status={entrega.status} />
                </View>
                <Text style={styles.destination}>{entrega.destino.nomeLocal}</Text>
                <Text style={styles.meta}>{getNeighborhood(entrega.destino.enderecoCompleto)}</Text>
                <View style={styles.divider} />
                <Text style={styles.meta}>
                  {entrega.resumoCarga.qtdTotal} {entrega.resumoCarga.unidadeMedida} · {entrega.resumoCarga.produtoNome}
                </Text>
                <PrimaryButton
                  label="Abrir entrega"
                  onPress={() =>
                    router.push({ pathname: '/entregas/[id]', params: { id: String(entrega.id) } })
                  }
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.md, paddingBottom: 36 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  title: { color: colors.ink, fontSize: 27, lineHeight: 34, fontWeight: '800', marginTop: 4 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 20 },
  reset: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 9 },
  resetLabel: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  list: { gap: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 11,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  id: { fontSize: 16, color: colors.ink, fontWeight: '800' },
  destination: { fontSize: 18, color: colors.ink, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  divider: { height: 1, backgroundColor: colors.border },
  state: { alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 200 },
  stateCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  stateTitle: { color: colors.ink, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  stateText: { color: colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
});
