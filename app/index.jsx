import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions
} from 'react-native';

import pt1 from '../assets/images/pt1.jpeg';
import pt2 from '../assets/images/pt2.jpeg';
import pt3 from '../assets/images/pt3.jpg';
import pt4 from '../assets/images/pt4.jpg';

const images = [pt1, pt2, pt3, pt4];

export default function PetMeSplash() {
  const { width, height } = useWindowDimensions();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef(null);
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Determine if desktop (width > 768px)
  const isDesktop = width > 768;

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  // Auto-scroll every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      const nextIndex = (currentIndex + 1) % images.length;

      if (isDesktop) {
        // For desktop, just update the index with fade animation
        Animated.sequence([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
        setCurrentIndex(nextIndex);
      } else {
        // For mobile, use FlatList scroll
        if (flatListRef.current) {
          try {
            flatListRef.current.scrollToIndex({ index: nextIndex, animated: true });
          } catch {
            flatListRef.current.scrollToOffset({
              offset: nextIndex * width,
              animated: true,
            });
          }
        }
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [currentIndex, isDesktop, width, fadeAnim]);

  const renderImageMobile = ({ item }) => (
    <View style={[styles.imageSlide, { width }]}>
      <Image source={item} style={styles.backgroundImage} resizeMode="cover" />
      <View style={styles.overlay} />
    </View>
  );

  // MOBILE VIEW (Original)
  if (!isDesktop) {
    return (
      <View style={styles.container}>
        <View style={[styles.imageContainer, { width, height: height * 0.5 }]}>
          <FlatList
            ref={flatListRef}
            data={images}
            renderItem={renderImageMobile}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            keyExtractor={(_, index) => index.toString()}
            getItemLayout={(_, index) => ({
              length: width,
              offset: width * index,
              index,
            })}
          />

          <View style={styles.pagination}>
            {images.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.paginationDot,
                  currentIndex === index && styles.paginationDotActive,
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.contentContainer}>
          <Text style={styles.greeting}>Hello!!</Text>

          <Text style={styles.description}>
            We're here together because we love animals. Do you love them too?
          </Text>

          <Text style={styles.subDescription}>
            How would you like to use the app?
          </Text>

          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>Pet</Text>
            <View style={styles.logoDot} />
            <Text style={styles.logoText}>me</Text>
          </View>

          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.8}
            onPress={() => router.push('/AuthSelect')}
          >
            <Text style={styles.buttonText}>Let's get started!</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // DESKTOP VIEW (New Layout with simple image display)
  return (
    <View style={styles.desktopContainer}>
      {/* Left Side - Content */}
      <View style={styles.desktopLeftPanel}>
        <View style={styles.desktopContent}>
          <Text style={styles.desktopGreeting}>Hello!!</Text>

          <Text style={styles.desktopDescription}>
            We're here together because we love animals. Do you love them too?
          </Text>

          <Text style={styles.desktopSubDescription}>
            How would you like to use the app?
          </Text>

          <View style={styles.desktopLogoContainer}>
            <Text style={styles.desktopLogoText}>Pet</Text>
            <View style={styles.desktopLogoDot} />
            <Text style={styles.desktopLogoText}>me</Text>
          </View>

          <TouchableOpacity
            style={styles.desktopButton}
            activeOpacity={0.8}
            onPress={() => router.push('/AuthSelect')}
          >
            <Text style={styles.desktopButtonText}>Let's get started!</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Right Side - Image Display */}
      <View style={styles.desktopRightPanel}>
        <Animated.View style={[styles.desktopImageContainer, { opacity: fadeAnim }]}>
          <Image 
            source={images[currentIndex]} 
            style={styles.desktopImage} 
            resizeMode="cover" 
          />
          <View style={styles.desktopOverlay} />
        </Animated.View>

        <View style={styles.desktopPagination}>
          {images.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => setCurrentIndex(index)}
              style={[
                styles.desktopPaginationDot,
                currentIndex === index && styles.desktopPaginationDotActive,
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // MOBILE STYLES (Original)
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  imageContainer: {
    overflow: 'hidden',
  },
  imageSlide: {
    height: '100%',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  pagination: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: '#fff',
    width: 24,
    borderRadius: 4,
  },
  contentContainer: {
    flex: 1,
    backgroundColor: '#FF8C42',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30,
    paddingHorizontal: 32,
    paddingTop: 40,
    alignItems: 'center',
  },
  greeting: {
    fontSize: 36,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
  },
  subDescription: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 40,
  },
  logoText: {
    fontSize: 48,
    fontWeight: '700',
    color: '#fff',
  },
  logoDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#fff',
    marginHorizontal: 2,
  },
  button: {
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 25,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF8C42',
  },

  // DESKTOP STYLES (New)
  desktopContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#fff',
  },
  desktopLeftPanel: {
    flex: 1,
    backgroundColor: '#FF8C42',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 60,
  },
  desktopContent: {
    maxWidth: 500,
    alignItems: 'center',
  },
  desktopGreeting: {
    fontSize: 56,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 24,
  },
  desktopDescription: {
    fontSize: 20,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 32,
  },
  desktopSubDescription: {
    fontSize: 20,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 60,
    lineHeight: 32,
  },
  desktopLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 50,
  },
  desktopLogoText: {
    fontSize: 64,
    fontWeight: '700',
    color: '#fff',
  },
  desktopLogoDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
    marginHorizontal: 4,
  },
  desktopButton: {
    backgroundColor: '#fff',
    paddingVertical: 20,
    paddingHorizontal: 60,
    borderRadius: 30,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  desktopButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FF8C42',
  },
  desktopRightPanel: {
    width: 600,
    backgroundColor: '#f5f5f5',
    position: 'relative',
  },
  desktopImageContainer: {
    width: '100%',
    height: '100%',
  },
  desktopImage: {
    width: '100%',
    height: '100%',
  },
  desktopOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  desktopPagination: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
  },
  desktopPaginationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.5)',
    marginHorizontal: 6,
  },
  desktopPaginationDotActive: {
    backgroundColor: '#fff',
    width: 30,
    borderRadius: 5,
  },
});