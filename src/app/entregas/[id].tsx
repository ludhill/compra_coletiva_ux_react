import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeliveryMap } from '../../components/DeliveryMap';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import type { Entrega, EntregaStatus } from '../../features/entregas/types';
import { getNextStatus } from '../../features/entregas/statusMachine';
import { DEMO_PIN } from '../../services/mock/entregas';
import { USE_MOCK } from '../../services/config';
import {
  atualizarPosicao,
  atualizarStatus,
  confirmarPin,
  obterEntrega,
} from '../../services/entregas';
import { waypoints } from '../../data/waypoints';
import { colors, spacing } from '../../theme/tokens';

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível concluir a ação.';
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

export default function DeliveryDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Number(rawId);
  const [entrega, setEntrega] = useState<Entrega | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      setEntrega(await obterEntrega(id));
    } catch (loadError) {
      setError(messageOf(loadError));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void obterEntrega(id)
        .then((data) => {
          if (active) {
            setEntrega(data);
            setError('');
          }
        })
        .catch((loadError: unknown) => {
          if (active) setError(messageOf(loadError));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [id]),
  );

  const retryLoad = () => {
    setLoading(true);
    setError('');
    void load();
  };

  const applyStatus = async (status: EntregaStatus, observation: string) => {
    if (!entrega || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setEntrega(await atualizarStatus(entrega.id, status, observation));
    } catch (actionError) {
      setError(messageOf(actionError));
    } finally {
      setBusy(false);
    }
  };

  const advanceRoute = async () => {
    if (!entrega || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const step = Math.min(entrega.passoRotaSimulada + 1, waypoints.length - 1);
      setEntrega(await atualizarPosicao(entrega.id, step));
      if (step === waypoints.length - 1) setNotice('Destino alcançado. Confirme a chegada para liberar o PIN.');
    } catch (actionError) {
      setError(messageOf(actionError));
    } finally {
      setBusy(false);
    }
  };

  const submitPin = async () => {
    if (!entrega || pin.length !== 4 || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setEntrega(await confirmarPin(entrega.id, pin));
      setPin('');
      setNotice('Entrega confirmada. O ponto tem 24 horas para retirada da carga.');
    } catch (pinError) {
      setError(messageOf(pinError));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!entrega) {
    return (
      <View style={[styles.center, styles.padded, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Text style={styles.title}>Entrega indisponível</Text>
        <Text style={styles.body}>{error || 'Não foi possível abrir esta entrega.'}</Text>
        <PrimaryButton label="Tentar novamente" onPress={retryLoad} />
        <PrimaryButton label="Voltar para entregas" onPress={() => router.replace('/')} secondary />
      </View>
    );
  }

  const primaryLabel =
    entrega.status === 'EM_ROTA'
      ? entrega.passoRotaSimulada >= waypoints.length - 1
        ? 'Confirmar chegada ao ponto'
        : 'Avançar etapa da rota (simular GPS)'
      : entrega.status === 'CHEGOU_NO_PONTO'
        ? 'Confirmar entrega com PIN'
        : getNextStatus(entrega.status)
          ? `Avançar para ${getNextStatus(entrega.status)?.replace(/_/g, ' ').toLowerCase()}`
          : '';
  const isPinStep = entrega.status === 'CHEGOU_NO_PONTO';
  const isRouteStep = entrega.status === 'EM_ROTA' && entrega.passoRotaSimulada < waypoints.length - 1;
  const step = waypoints[entrega.passoRotaSimulada];

  const handlePrimary = () => {
    if (isRouteStep) {
      void advanceRoute();
    } else if (isPinStep) {
      void submitPin();
    } else {
      const status = entrega.status === 'EM_ROTA' ? 'CHEGOU_NO_PONTO' : getNextStatus(entrega.status);
      if (status) void applyStatus(status, `Status atualizado para ${status}.`);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 110 + Math.max(insets.bottom, 16) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text onPress={() => router.back()} style={styles.back}>‹  Entregas</Text>
        <View style={styles.heading}>
          <View>
            <Text style={styles.eyebrow}>DETALHE DA ENTREGA</Text>
            <Text style={styles.title}>Entrega #{entrega.id}</Text>
          </View>
          <StatusBadge status={entrega.status} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Ponto único de entrega</Text>
          <Text style={styles.cardTitle}>{entrega.destino.nomeLocal}</Text>
          <Text style={styles.body}>{entrega.destino.enderecoCompleto}</Text>
          <Text style={styles.body}>Responsável: {entrega.destino.responsavelNome}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Carga consolidada</Text>
          <Text style={styles.cardTitle}>
            {entrega.resumoCarga.qtdTotal} {entrega.resumoCarga.unidadeMedida} de {entrega.resumoCarga.produtoNome}
          </Text>
          {entrega.resumoCarga.participantes.map((participante) => (
            <View key={participante.pedidoParticipanteId} style={styles.participant}>
              <View style={styles.flex}>
                <Text style={styles.participantName}>{participante.mercadinho}</Text>
                <Text style={styles.body}>{participante.bairro}</Text>
              </View>
              <Text style={styles.quantity}>{participante.qtd} cx</Text>
            </View>
          ))}
        </View>

        {entrega.status === 'EM_ROTA' && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Progresso da rota</Text>
            <Text style={styles.cardTitle}>
              Passo {entrega.passoRotaSimulada} de {waypoints.length - 1}
            </Text>
            <Text style={styles.body}>{step?.nome}</Text>
            <DeliveryMap entrega={entrega} />
          </View>
        )}

        {isPinStep && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Código do organizador</Text>
            <Text style={styles.body}>Peça o PIN de 4 dígitos ao responsável no ponto.</Text>
            <TextInput
              accessibilityLabel="PIN de confirmação com quatro dígitos"
              autoComplete="one-time-code"
              keyboardType="number-pad"
              maxLength={4}
              onChangeText={(value) => setPin(value.replace(/\D/g, '').slice(0, 4))}
              placeholder="0000"
              value={pin}
              style={styles.pinInput}
            />
            {USE_MOCK ? (
              <Text style={styles.demoPinHint}>Modo demo — PIN: {DEMO_PIN}</Text>
            ) : null}
          </View>
        )}

        {entrega.status === 'ENTREGUE_NO_PONTO' && (
          <View style={styles.successCard}>
            <Text style={styles.cardTitle}>Recebimento confirmado</Text>
            <Text style={styles.body}>Janela de 24 horas para retirada da carga no ponto.</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Linha do tempo</Text>
          {entrega.historicoStatus.map((evento) => (
            <View key={evento.id} style={styles.timelineRow}>
              <View style={styles.timelineDot} />
              <View style={styles.flex}>
                <Text style={styles.participantName}>{evento.status.replace(/_/g, ' ')}</Text>
                <Text style={styles.body}>{evento.observacao}</Text>
              </View>
              <Text style={styles.time}>{formatTime(evento.criadoEm)}</Text>
            </View>
          ))}
        </View>

        <Link href={{ pathname: '/rastreio/[id]', params: { id: String(entrega.id) } }} asChild>
          <Text style={styles.link}>Abrir tela de rastreamento</Text>
        </Link>
        <Link href={{ pathname: '/entregas/[id]/ocorrencia', params: { id: String(entrega.id) } }} asChild>
          <Text style={styles.link}>Registrar ocorrência</Text>
        </Link>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {notice ? <Text accessibilityRole="text" style={styles.notice}>{notice}</Text> : null}
      </ScrollView>

      {primaryLabel ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <PrimaryButton
            disabled={isPinStep && pin.length !== 4}
            label={primaryLabel}
            loading={busy}
            onPress={handlePrimary}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.md, gap: 14 },
  padded: { padding: spacing.lg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14, backgroundColor: colors.canvas },
  back: { color: colors.primaryDark, fontSize: 16, fontWeight: '700', minHeight: 48, textAlignVertical: 'center' },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  title: { color: colors.ink, fontSize: 25, fontWeight: '800', marginTop: 4 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16, gap: 10 },
  sectionTitle: { color: colors.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardTitle: { color: colors.ink, fontSize: 17, lineHeight: 23, fontWeight: '800' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  participant: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border },
  participantName: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  quantity: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  flex: { flex: 1 },
  pinInput: {
    minHeight: 58,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.ink,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 12,
    textAlign: 'center',
    backgroundColor: colors.canvas,
  },
  demoPinHint: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  successCard: { backgroundColor: colors.successBg, borderRadius: 16, padding: 16, gap: 8 },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 7 },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: colors.primary },
  time: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  link: { minHeight: 48, color: colors.primaryDark, fontSize: 14, fontWeight: '700', textAlignVertical: 'center' },
  error: { padding: 12, borderRadius: 10, backgroundColor: colors.dangerBg, color: colors.danger, lineHeight: 20 },
  notice: { padding: 12, borderRadius: 10, backgroundColor: colors.successBg, color: colors.success, lineHeight: 20 },
  footer: { paddingHorizontal: spacing.md, paddingTop: 10, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
});
