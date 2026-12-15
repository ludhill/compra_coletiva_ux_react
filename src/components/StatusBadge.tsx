import { StyleSheet, Text, View } from 'react-native';
import type { EntregaStatus } from '../features/entregas/types';
import { colors } from '../theme/tokens';

const statusInfo: Record<EntregaStatus, { label: string; foreground: string; background: string }> = {
  PENDENTE: { label: 'Pendente', foreground: colors.pending, background: colors.pendingBg },
  EM_SEPARACAO: { label: 'Em separação', foreground: colors.separation, background: colors.separationBg },
  EM_ROTA: { label: 'Em rota', foreground: colors.route, background: colors.routeBg },
  CHEGOU_NO_PONTO: { label: 'Chegou no ponto', foreground: colors.arrived, background: colors.arrivedBg },
  ENTREGUE_NO_PONTO: { label: 'Entregue no ponto', foreground: colors.success, background: colors.successBg },
  ENTREGUE_COM_OCORRENCIA: {
    label: 'Entregue com ocorrência',
    foreground: colors.danger,
    background: colors.dangerBg,
  },
};

export function StatusBadge({ status }: { status: EntregaStatus }) {
  const info = statusInfo[status];
  return (
    <View style={[styles.badge, { backgroundColor: info.background }]}>
      <View style={[styles.dot, { backgroundColor: info.foreground }]} />
      <Text style={[styles.label, { color: info.foreground }]}>{info.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: 12, fontWeight: '700' },
});
