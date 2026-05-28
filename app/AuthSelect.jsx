import { useRouter } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
const isSmallScreen = width < 380;

export default function AuthSelect() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoRow}>
            <Text style={styles.logoText}>Pet</Text>
            <View style={styles.logoDot} />
            <Text style={styles.logoText}>me</Text>
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>Continue as</Text>

        {/* 2x2 Grid Cards */}
        <View style={styles.grid}>
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => router.push('/UserLogin')}
          >
            <Text style={styles.cardTitle}>User Login</Text>
            <Text style={styles.cardDesc}>Existing user account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => router.push('/UserSignup')}
          >
            <Text style={styles.cardTitle}>User Signup</Text>
            <Text style={styles.cardDesc}>Create a user account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => router.push('/ShopLogin')}
          >
            <Text style={styles.cardTitle}>Shop Login</Text>
            <Text style={styles.cardDesc}>Existing shop owner</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => router.push('/ShopSignup')}
          >
            <Text style={styles.cardTitle}>Shop Signup</Text>
            <Text style={styles.cardDesc}>Create a shop owner account</Text>
          </TouchableOpacity>
        </View>

        {/* Back Button - Pinned to bottom */}
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FF8C42',
  },
  inner: {
    flex: 1,
    backgroundColor: '#fff',
    margin: isSmallScreen ? 16 : 24,
    marginVertical: isSmallScreen ? 32 : 48,
    borderRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 25,
    elevation: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 52,
    fontWeight: '900',
    color: '#FF8C42',
    letterSpacing: -1.5,
  },
  logoDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FF8C42',
    marginHorizontal: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#222',
    textAlign: 'center',
    marginBottom: 40,
    letterSpacing: -0.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 20,
    marginBottom: 'auto', // Pushes back button to bottom
  },
  card: {
    width: isSmallScreen ? '100%' : '48%',
    height: 130,
    backgroundColor: '#fff',
    borderWidth: 2.5,
    borderColor: '#FFE1CC',
    borderRadius: 24,
    padding: 20,
    justifyContent: 'center',
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#FF6B22',
    marginBottom: 10,
  },
  cardDesc: {
    fontSize: 14.5,
    color: '#666',
    lineHeight: 20,
  },
  backBtn: {
    alignSelf: 'center',
    backgroundColor: '#FF8C42',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 20,
    marginTop: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  backText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});