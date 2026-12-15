import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { PrimaryButton } from './PrimaryButton';
import { colors, spacing } from '../theme/tokens';
import { login } from '../services/auth';

const DEMO_EMAIL = 'entregador@jacynal.demo';
const DEMO_PASSWORD = 'demo123';

type Props = {
  onLoggedIn: () => void;
};

export function LoginScreen({ onLoggedIn }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (loginEmail = email, loginPassword = password) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await login(loginEmail, loginPassword);
      onLoggedIn();
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : 'Não foi possível entrar. Tente novamente.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>ACESSO DO ENTREGADOR</Text>
        <Text style={styles.title}>Entre para ver suas entregas</Text>
        <TextInput
          accessibilityLabel="E-mail"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="seu@email.com"
          value={email}
          style={styles.input}
        />
        <TextInput
          accessibilityLabel="Senha"
          autoCapitalize="none"
          autoComplete="current-password"
          onChangeText={setPassword}
          placeholder="Senha"
          secureTextEntry
          value={password}
          style={styles.input}
        />
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <PrimaryButton
          disabled={!email.trim() || !password}
          label="Entrar"
          loading={busy}
          onPress={() => void submit()}
        />
        <PrimaryButton
          disabled={busy}
          label="Entrar como entregador demo"
          loading={busy}
          onPress={() => void submit(DEMO_EMAIL, DEMO_PASSWORD)}
          secondary
        />
        <Text style={styles.hint}>{DEMO_EMAIL} · senha {DEMO_PASSWORD}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.canvas,
  },
  card: {
    gap: 14,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  title: { color: colors.ink, fontSize: 23, lineHeight: 30, fontWeight: '800' },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.canvas,
    color: colors.ink,
    fontSize: 16,
  },
  error: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.dangerBg,
    color: colors.danger,
    lineHeight: 20,
  },
  hint: { color: colors.muted, fontSize: 12, textAlign: 'center' },
});
