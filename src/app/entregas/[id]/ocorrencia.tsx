import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../../components/PrimaryButton';
import type { Entrega, OcorrenciaTipo } from '../../../features/entregas/types';
import { obterEntrega, registrarOcorrencia } from '../../../services/entregas';
import { USE_MOCK } from '../../../services/config';
import { colors, spacing } from '../../../theme/tokens';

const MOCK_PHOTO_URI = '/assets/mock/avaria-caixa.jpg';

const tipos: { value: OcorrenciaTipo; label: string }[] = [
  { value: 'FALTA', label: 'Falta' },
  { value: 'AVARIA', label: 'Avaria' },
  { value: 'ATRASO', label: 'Atraso' },
  { value: 'PONTO_FECHADO', label: 'Ponto fechado' },
];

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível registrar a ocorrência.';
}

export default function OccurrenceScreen() {
  const insets = useSafeAreaInsets();
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Number(rawId);
  const [entrega, setEntrega] = useState<Entrega | null>(null);
  const [tipo, setTipo] = useState<OcorrenciaTipo>('FALTA');
  const [participantId, setParticipantId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await obterEntrega(id);
      setEntrega(data);
      setParticipantId(data.resumoCarga.participantes[0]?.pedidoParticipanteId ?? null);
      setError('');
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
            setParticipantId(data.resumoCarga.participantes[0]?.pedidoParticipanteId ?? null);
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

  const needsParticipant = tipo === 'FALTA' || tipo === 'AVARIA';
  const isMockPhoto = photoUri === MOCK_PHOTO_URI;
  const participant = entrega?.resumoCarga.participantes.find(
    (item) => item.pedidoParticipanteId === participantId,
  );
  const quantityNumber = Number(quantity);
  const invalidQuantity =
    needsParticipant &&
    (!participant || !Number.isInteger(quantityNumber) || quantityNumber <= 0 || quantityNumber > (participant?.qtd ?? 0));
  const credit = needsParticipant && !invalidQuantity
    ? quantityNumber * (entrega?.resumoCarga.precoUnitario ?? 0)
    : 0;
  const canSubmit = Boolean(
    entrega &&
      description.trim() &&
      !invalidQuantity &&
      (!needsParticipant || participantId !== null),
  );

  const pickPhoto = async () => {
    setError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.6,
      });
      if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
    } catch (pickerError) {
      setError(messageOf(pickerError));
    }
  };

  const submit = async () => {
    if (!entrega || !canSubmit || busy) return;
    setBusy(true);
    setError('');
    try {
      await registrarOcorrencia(entrega.id, {
        tipo,
        ...(needsParticipant
          ? { pedidoParticipanteId: participantId ?? undefined, qtdAfetada: quantityNumber }
          : {}),
        descricao: description.trim(),
        ...(photoUri ? { fotoUrlMock: photoUri } : {}),
      });
      setSuccess(true);
    } catch (submitError) {
      setError(messageOf(submitError));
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

  if (success) {
    return (
      <View style={[styles.center, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Text style={styles.successTitle}>Ocorrência registrada</Text>
        <Text style={styles.body}>
          {needsParticipant
            ? 'A ocorrência foi registrada. Participante e fornecedor foram notificados.'
            : 'A ocorrência foi registrada para acompanhamento.'}
        </Text>
        <PrimaryButton label="Voltar à entrega" onPress={() => router.replace(`/entregas/${id}`)} />
      </View>
    );
  }

  if (!entrega) {
    return (
      <View style={[styles.center, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Text style={styles.title}>Entrega indisponível</Text>
        <Text style={styles.body}>{error}</Text>
        <PrimaryButton label="Tentar novamente" onPress={retryLoad} />
        <PrimaryButton label="Voltar" onPress={() => router.back()} secondary />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text onPress={() => router.back()} style={styles.back}>‹  Voltar à entrega</Text>
        <Text style={styles.eyebrow}>REGISTRO OPERACIONAL</Text>
        <Text style={styles.title}>Nova ocorrência</Text>
        <Text style={styles.body}>Registre somente o que foi verificado no ponto.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Tipo de ocorrência</Text>
          <View style={styles.options}>
            {tipos.map((item) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: tipo === item.value }}
                key={item.value}
                onPress={() => setTipo(item.value)}
                style={[styles.option, tipo === item.value && styles.optionSelected]}
              >
                <Text style={[styles.optionText, tipo === item.value && styles.optionTextSelected]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {needsParticipant && (
            <>
              <Text style={styles.label}>Participante afetado</Text>
              <View style={styles.participants}>
                {entrega.resumoCarga.participantes.map((item) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: participantId === item.pedidoParticipanteId }}
                    key={item.pedidoParticipanteId}
                    onPress={() => setParticipantId(item.pedidoParticipanteId)}
                    style={[styles.participant, participantId === item.pedidoParticipanteId && styles.optionSelected]}
                  >
                    <Text style={[styles.optionText, participantId === item.pedidoParticipanteId && styles.optionTextSelected]}>
                      {item.mercadinho} · {item.qtd} cx
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Quantidade afetada</Text>
              <TextInput
                accessibilityLabel="Quantidade afetada em caixas"
                keyboardType="number-pad"
                maxLength={String(participant?.qtd ?? 0).length}
                onChangeText={(value) => setQuantity(value.replace(/\D/g, ''))}
                placeholder={`1 a ${participant?.qtd ?? 0}`}
                value={quantity}
                style={styles.input}
              />
              {invalidQuantity && quantity.length > 0 ? (
                <Text style={styles.inlineError}>Informe uma quantidade entre 1 e {participant?.qtd ?? 0}.</Text>
              ) : null}
              {credit > 0 ? (
                <View style={styles.credit}>
                  <Text style={styles.creditTitle}>Prévia do crédito</Text>
                  <Text style={styles.creditText}>
                    {quantityNumber} cx × R$ {entrega.resumoCarga.precoUnitario.toFixed(2).replace('.', ',')} ={' '}
                    <Text style={styles.creditValue}>
                      R$ {credit.toFixed(2).replace('.', ',')}
                    </Text>
                  </Text>
                </View>
              ) : null}
            </>
          )}

          <Text style={styles.label}>Descrição obrigatória</Text>
          <TextInput
            accessibilityLabel="Descrição da ocorrência"
            multiline
            onChangeText={setDescription}
            placeholder="Descreva o que aconteceu"
            textAlignVertical="top"
            value={description}
            style={[styles.input, styles.descriptionInput]}
          />
          <Text style={styles.label}>Foto (opcional)</Text>
          <PrimaryButton label={photoUri ? 'Trocar foto' : 'Anexar foto'} onPress={() => void pickPhoto()} secondary />
          {USE_MOCK ? (
            <PrimaryButton
              label="Usar imagem mock local"
              onPress={() => setPhotoUri(MOCK_PHOTO_URI)}
              secondary
            />
          ) : null}
          {photoUri ? (
            isMockPhoto ? (
              <View accessibilityLabel="Imagem mock de avaria anexada" style={styles.mockPhoto}>
                <Text style={styles.mockPhotoText}>Imagem mock anexada · avaria-caixa.jpg</Text>
              </View>
            ) : (
              <Image accessibilityLabel="Foto anexada" source={{ uri: photoUri }} style={styles.photo} />
            )
          ) : null}
        </View>

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <PrimaryButton
          disabled={!canSubmit}
          label="Confirmar ocorrência"
          loading={busy}
          onPress={() => void submit()}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.md, gap: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg, gap: 14, backgroundColor: colors.canvas },
  back: { minHeight: 48, textAlignVertical: 'center', color: colors.primaryDark, fontSize: 16, fontWeight: '700' },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  title: { color: colors.ink, fontSize: 25, fontWeight: '800' },
  successTitle: { color: colors.success, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16, gap: 10 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '700', marginTop: 4 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { minHeight: 48, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 12, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border },
  optionSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  optionTextSelected: { color: colors.surface },
  participants: { gap: 8 },
  participant: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, color: colors.ink, backgroundColor: colors.canvas, fontSize: 16 },
  descriptionInput: { minHeight: 96, paddingTop: 12 },
  inlineError: { color: colors.danger, fontSize: 13 },
  credit: { padding: 12, backgroundColor: colors.successBg, borderRadius: 12, gap: 4 },
  creditTitle: { color: colors.success, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  creditText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  creditValue: { color: colors.success, fontWeight: '800' },
  photo: { width: '100%', height: 180, borderRadius: 12, backgroundColor: colors.canvas },
  mockPhoto: { minHeight: 72, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.warningBg },
  mockPhotoText: { color: colors.route, fontSize: 14, fontWeight: '700' },
  error: { padding: 12, borderRadius: 10, backgroundColor: colors.dangerBg, color: colors.danger, lineHeight: 20 },
});
