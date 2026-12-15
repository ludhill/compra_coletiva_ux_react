import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeliveryMap } from '../../components/DeliveryMap';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import type { Entrega } from '../../features/entregas/types';
import { obterRastreio } from '../../services/entregas';
import { colors, spacing } from '../../theme/tokens';

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível atualizar o rastreamento.';
}

export default function TrackingScreen() {
  const insets = useSafeAreaInsets();
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Number(rawId);
  const [entrega, setEntrega] = useState<Entrega | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async (initial = false) => {
    if (initial) setLoading(true);
    try {
      const next = await obterRastreio(id);
      setEntrega(next);
      setError('');
    } catch (refreshError) {
      setError(messageOf(refreshError));
    } finally {
      if (initial) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    const poll = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const next = await obterRastreio(id);
        if (active) {
          setEntrega(next);
          setError('');
        }
      } catch (pollError) {
        if (active) setError(messageOf(pollError));
      } finally {
        inFlight = false;
        if (active) setLoading(false);
      }
    };

    void poll();
    const timer = setInterval(() => void poll(), 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id]);

  if (loading && !entrega) {
    return (
      <View style={[styles.center, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!entrega) {
    return (
      <View style={[styles.center, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Text style={styles.title}>Rastreamento indisponível</Text>
        <Text style={styles.body}>{error}</Text>
        <PrimaryButton label="Tentar novamente" onPress={() => void refresh(true)} />
        <PrimaryButton label="Voltar" onPress={() => router.back()} secondary />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.max(insets.bottom, 16) },
      ]}
    >
      <Text onPress={() => router.back()} style={styles.back}>‹  Voltar</Text>
      <Text style={styles.eyebrow}>RASTREAMENTO DO PEDIDO</Text>
      <Text style={styles.title}>Entrega #{entrega.id}</Text>
      <View style={styles.badgeRow}>
        <StatusBadge status={entrega.status} />
        <Text style={styles.live}>{error ? 'Atualização pausada' : 'Atualiza a cada 3 s'}</Text>
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <DeliveryMap entrega={entrega} />
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Ponto de entrega</Text>
        <Text style={styles.cardTitle}>{entrega.destino.nomeLocal}</Text>
        <Text style={styles.body}>{entrega.destino.enderecoCompleto}</Text>
        <Text style={styles.body}>
          {entrega.resumoCarga.qtdTotal} {entrega.resumoCarga.unidadeMedida} de {entrega.resumoCarga.produtoNome}
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Linha do tempo</Text>
        {entrega.historicoStatus.map((event) => (
          <View key={event.id} style={styles.timeline}>
            <View style={styles.dot} />
            <View style={styles.flex}>
              <Text style={styles.participantName}>{event.status.replace(/_/g, ' ')}</Text>
              <Text style={styles.body}>{event.observacao}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: 14, backgroundColor: colors.canvas },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg, gap: 12, backgroundColor: colors.canvas },
  back: { minHeight: 48, textAlignVertical: 'center', color: colors.primaryDark, fontSize: 16, fontWeight: '700' },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  title: { color: colors.ink, fontSize: 25, fontWeight: '800' },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  live: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16, gap: 9 },
  sectionTitle: { color: colors.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  cardTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  timeline: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 6 },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 5, backgroundColor: colors.primary },
  flex: { flex: 1 },
  participantName: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  error: { padding: 12, borderRadius: 10, backgroundColor: colors.warningBg, color: colors.route, lineHeight: 20 },
});
