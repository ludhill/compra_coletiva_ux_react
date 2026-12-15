import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import type { Entrega } from '../features/entregas/types';
import { waypoints } from '../data/waypoints';
import { colors } from '../theme/tokens';

export function DeliveryMap({ entrega }: { entrega: Entrega }) {
  return (
    <View style={styles.frame}>
      <MapView
        accessibilityLabel="Mapa da rota simulada"
        initialRegion={{
          latitude: -5.9015,
          longitude: -35.2368,
          latitudeDelta: 0.06,
          longitudeDelta: 0.06,
        }}
        style={StyleSheet.absoluteFill}
      >
        <Polyline
          coordinates={waypoints.map(({ latitude, longitude }) => ({ latitude, longitude }))}
          strokeColor={colors.primary}
          strokeWidth={4}
        />
        <Marker coordinate={entrega.origem} title="Origem" description={entrega.origem.nomeLocal} pinColor="#275D9B" />
        <Marker
          coordinate={entrega.destino}
          title="Destino"
          description={entrega.destino.nomeLocal}
          pinColor="#146C3E"
        />
        <Marker coordinate={entrega.posicaoAtual} title="Posição atual" pinColor="#D47A00" />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 230,
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#E8F0EB',
  },
});
