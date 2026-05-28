import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Dimensions, Image, Linking, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CartService } from '../utils/storage';

const { width, height } = Dimensions.get('window');

const carouselImages = [
  "https://i.pinimg.com/736x/e8/fa/82/e8fa827621b708adf9237a6e1e43cd83.jpg",
  "https://i.pinimg.com/1200x/68/aa/5e/68aa5e39bafd44871c71df3f91575352.jpg",
  "https://i.pinimg.com/1200x/e1/d4/8f/e1d48f78f4a84b14c046f154bda38757.jpg"
];



export default function PetMeUserDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [availablePets, setAvailablePets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [purchasedItems, setPurchasedItems] = useState([]);
  const [showPurchaseHistory, setShowPurchaseHistory] = useState(false);
  const [serviceType, setServiceType] = useState('buy'); // 'buy', 'grooming', 'daycare'

  // Booking state
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedServiceType, setSelectedServiceType] = useState(null);
  const [selectedGroomingType, setSelectedGroomingType] = useState('FULL_GROOM');
  const [selectedDaycareHours, setSelectedDaycareHours] = useState('4');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [selectedPetName, setSelectedPetName] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [appointmentDuration, setAppointmentDuration] = useState('2');
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [userName, setUserName] = useState('User');
  const [healthLogs, setHealthLogs] = useState([]);
  const [healthLogsLoading, setHealthLogsLoading] = useState(false);
  const [showHealthLogForm, setShowHealthLogForm] = useState(false);
  const [editingHealthLogId, setEditingHealthLogId] = useState(null);
  const [healthLogFormData, setHealthLogFormData] = useState({
    petName: '',
    ownerName: '',
    logDate: '',
    symptoms: '',
    medications: '',
    notes: '',
  });
  const [healthLogSubmitting, setHealthLogSubmitting] = useState(false);
  const flatListRef = useRef(null);

  useEffect(() => {
    fetchAvailablePets();
    loadUserEmail();
    loadUserName();
  }, []);

  const loadUserEmail = async () => {
    try {
      const email = await AsyncStorage.getItem('userEmail');
      console.log('Raw email from AsyncStorage:', email);
      if (email && email.trim() !== '') {
        setUserEmail(email.trim());
        console.log('User email successfully loaded:', email.trim());
      } else {
        console.warn('No email found in AsyncStorage, using default');
        setUserEmail('user@petme.com');
      }
    } catch (error) {
      console.error('Error loading user email:', error);
      setUserEmail('user@petme.com');
    }
  };

  const loadUserName = async () => {
    try {
      const name = await AsyncStorage.getItem('userName');
      console.log('Raw name from AsyncStorage:', name);
      if (name && name.trim() !== '') {
        setUserName(name.trim());
        console.log('User name successfully loaded:', name.trim());
      } else {
        console.warn('No name found in AsyncStorage, using default');
        setUserName('User');
      }
    } catch (error) {
      console.error('Error loading user name:', error);
      setUserName('User');
    }
  };

  // Logout handler
  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('userEmail');
      await AsyncStorage.removeItem('userName');
      router.replace('/');
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  useEffect(() => {
    if (activeTab === 'services') {
      fetchAvailablePets();
    } else if (activeTab === 'cart') {
      fetchCartItems();
    } else if (activeTab === 'health-logs') {
      fetchHealthLogs();
    } else if (activeTab === 'dashboard') {
      // Fetch all dashboard data
      fetchAvailablePets();
      fetchCartItems();
      fetchPurchasedItems();
      fetchAppointments();
      fetchHealthLogs();
    }
  }, [activeTab]);

  const fetchAvailablePets = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://10.252.223.207:8080/pets');
      if (response.ok) {
        const petsData = await response.json();
        console.log('Fetched available pets:', petsData);

        const availablePetsOnly = petsData.filter(pet => pet.quantity > 0);

        const transformedPets = availablePetsOnly.map(pet => ({
          id: pet.id,
          name: pet.breed || 'Unknown Breed',
          petType: pet.petType,
          breed: pet.breed,
          price: pet.price || 0,
          age: pet.age || 0,
          image: pet.petImage || getDefaultPetEmoji(pet.petType),
          quantity: pet.quantity,
          description: pet.description || 'No description available'
        }));

        setAvailablePets(transformedPets);
      } else {
        console.error('Failed to fetch pets:', response.status);
      }
    } catch (error) {
      console.error('Error fetching pets:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDefaultPetEmoji = (petType) => {
    switch (petType?.toLowerCase()) {
      case 'dog':
        return '🐕';
      case 'cat':
        return '🐱';
      case 'bird':
        return '🦜';
      case 'rabbit':
        return '🐰';
      case 'fish':
        return '🐠';
      default:
        return '🐾';
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAvailablePets();
    setRefreshing(false);
  };

  const fetchCartItems = async () => {
    try {
      setCartLoading(true);
      const result = await CartService.getCartItems();
      if (result.success) {
        setCartItems(result.data || []);
      } else {
        Alert.alert('Error', 'Failed to load cart items');
      }
    } catch (error) {
      console.error('Error fetching cart items:', error);
    } finally {
      setCartLoading(false);
    }
  };

  const fetchPurchasedItems = async () => {
    try {
      // Get user email
      const email = await AsyncStorage.getItem('userEmail');
      if (!email || email.trim() === '') {
        console.warn('No user email found');
        setPurchasedItems([]);
        return false;
      }

      console.log('Fetching purchased items from http://10.252.223.207:8080/buy for email:', email.trim());
      const response = await fetch('http://10.252.223.207:8080/buy');
      if (response.ok) {
        const purchasedData = await response.json();
        console.log('Fetched all purchased items:', purchasedData);

        // Filter purchases by user email
        const userPurchases = Array.isArray(purchasedData)
          ? purchasedData.filter(item => item.email === email.trim())
          : [];

        console.log(`Filtered purchases for email ${email.trim()}:`, userPurchases);
        setPurchasedItems(userPurchases || []);
        return true;
      } else {
        console.error('Failed to fetch purchased items:', response.status);
        Alert.alert('Error', `Failed to fetch purchased items: ${response.status}`);
        return false;
      }
    } catch (error) {
      console.error('Error fetching purchased items:', error);
      Alert.alert('Error', `Error: ${error.message}`);
      return false;
    }
  };

  const fetchAppointments = async () => {
    try {
      setAppointmentsLoading(true);
      console.log('Fetching appointments from http://10.252.223.207:8080/api/appointments');
      const response = await fetch('http://10.252.223.207:8080/api/appointments');
      if (response.ok) {
        const appointmentsData = await response.json();
        console.log('Fetched all appointments:', appointmentsData);

        // Filter appointments by current user's email
        let filteredAppointments = [];
        if (userEmail && userEmail.trim() !== '') {
          filteredAppointments = Array.isArray(appointmentsData)
            ? appointmentsData.filter(apt => apt.userEmail === userEmail.trim())
            : [];
          console.log(`Filtered appointments for ${userEmail}:`, filteredAppointments);
        } else {
          filteredAppointments = Array.isArray(appointmentsData) ? appointmentsData : [];
        }

        setAppointments(filteredAppointments);
      } else {
        console.error('Failed to fetch appointments:', response.status);
        Alert.alert('Error', `Failed to fetch appointments: ${response.status}`);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
      Alert.alert('Error', `Error: ${error.message}`);
    } finally {
      setAppointmentsLoading(false);
    }
  };

  const fetchHealthLogs = async () => {
    try {
      setHealthLogsLoading(true);
      console.log('Fetching health logs from http://10.252.223.207:8080/api/health-logs');
      const response = await fetch('http://10.252.223.207:8080/api/health-logs');
      if (response.ok) {
        const logsData = await response.json();
        console.log('Fetched all health logs:', logsData);

        // Filter health logs by current user's name
        let filteredLogs = [];
        if (userName && userName.trim() !== '') {
          filteredLogs = Array.isArray(logsData)
            ? logsData.filter(log => log.ownerName === userName.trim())
            : [];
          console.log(`Filtered health logs for ${userName}:`, filteredLogs);
        } else {
          filteredLogs = Array.isArray(logsData) ? logsData : [];
        }

        setHealthLogs(filteredLogs);
      } else {
        console.error('Failed to fetch health logs:', response.status);
      }
    } catch (error) {
      console.error('Error fetching health logs:', error);
    } finally {
      setHealthLogsLoading(false);
    }
  };

  const submitHealthLog = async () => {
    const { petName, ownerName, logDate, symptoms, medications, notes } = healthLogFormData;

    if (!petName || !ownerName || !logDate || !symptoms) {
      Alert.alert('Error', 'Please fill in all required fields (Pet Name, Owner Name, Date, Symptoms)');
      return;
    }

    setHealthLogSubmitting(true);

    try {
      const payload = {
        petName: petName.trim(),
        ownerName: ownerName.trim(),
        logDate: logDate.trim(),
        symptoms: symptoms.trim(),
        medications: medications.trim(),
        notes: notes.trim(),
      };

      console.log('Submitting health log:', payload);

      let url = 'http://10.252.223.207:8080/api/health-logs';
      let method = 'POST';

      if (editingHealthLogId) {
        url = `http://10.252.223.207:8080/api/health-logs/${editingHealthLogId}`;
        method = 'PUT';
        console.log(`Updating health log ${editingHealthLogId}:`, payload);
      }

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const newLog = await response.json();
        console.log('Health log saved successfully:', newLog);
        Alert.alert('Success', editingHealthLogId ? 'Health log updated successfully!' : 'Health log entry added successfully!');

        // Reset form
        setHealthLogFormData({
          petName: '',
          ownerName: '',
          logDate: '',
          symptoms: '',
          medications: '',
          notes: '',
        });
        setShowHealthLogForm(false);
        setEditingHealthLogId(null);

        // Refresh health logs
        fetchHealthLogs();
      } else {
        const errorData = await response.text();
        console.error('Failed to save health log:', errorData);
        Alert.alert('Error', 'Failed to save health log entry. Please try again.');
      }
    } catch (error) {
      console.error('Error submitting health log:', error);
      Alert.alert('Error', `Error: ${error.message}`);
    } finally {
      setHealthLogSubmitting(false);
    }
  };

  const handleEditHealthLog = (log) => {
    console.log('Editing health log:', log);
    setHealthLogFormData({
      petName: log.petName,
      ownerName: log.ownerName,
      logDate: log.logDate,
      symptoms: log.symptoms,
      medications: log.medications || '',
      notes: log.notes || '',
    });
    setEditingHealthLogId(log.id);
    setShowHealthLogForm(true);
  };

  const handleCancelEdit = () => {
    setHealthLogFormData({
      petName: '',
      ownerName: '',
      logDate: '',
      symptoms: '',
      medications: '',
      notes: '',
    });
    setEditingHealthLogId(null);
    setShowHealthLogForm(false);
  };

  const editHealthLog = (log) => {
    console.log('Editing health log:', log);
    setEditingHealthLogId(log.id);
    setHealthLogFormData({
      petName: log.petName || '',
      ownerName: log.ownerName || '',
      logDate: log.logDate || '',
      symptoms: log.symptoms || '',
      medications: log.medications || '',
      notes: log.notes || '',
    });
    setShowHealthLogForm(true);
  };

  const deleteHealthLog = async (logId) => {
    Alert.alert(
      'Delete Health Log',
      'Are you sure you want to delete this health log?',
      [
        {
          text: 'Cancel',
          onPress: () => console.log('Delete cancelled'),
          style: 'cancel',
        },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              console.log(`Deleting health log ${logId}`);
              const response = await fetch(`http://10.252.223.207:8080/api/health-logs/${logId}`, {
                method: 'DELETE',
              });

              if (response.ok) {
                console.log('Health log deleted successfully');
                Alert.alert('Success', 'Health log deleted successfully!');
                fetchHealthLogs();
              } else {
                console.error('Failed to delete health log:', response.status);
                Alert.alert('Error', 'Failed to delete health log. Please try again.');
              }
            } catch (error) {
              console.error('Error deleting health log:', error);
              Alert.alert('Error', `Error: ${error.message}`);
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const downloadHealthLogPDF = async (logId, petName) => {
    try {
      const pdfUrl = `http://10.252.223.207:8080/api/health-logs/${logId}/pdf`;
      console.log('Opening health log PDF from:', pdfUrl);

      // Open the PDF URL in the default browser or PDF viewer
      await Linking.openURL(pdfUrl);
      console.log('Health log PDF opened successfully');
    } catch (error) {
      console.error('Error opening health log PDF:', error);
      Alert.alert('Error', `Failed to open PDF: ${error.message}`);
    }
  };

  const addToCart = async (pet) => {
    try {
      // Get user email
      const email = await AsyncStorage.getItem('userEmail');
      if (!email || email.trim() === '') {
        Alert.alert('Error', 'User email not found. Please login again.');
        return;
      }

      // Check if item already exists in cart
      const existingItem = cartItems.find(item => (item.petId || item.id) === pet.id);

      if (existingItem) {
        // Item already in cart, increment quantity
        const newQuantity = (existingItem.quantity || 1) + 1;
        await updateCartQuantity(pet.id, newQuantity, email.trim());
        Alert.alert('Updated', `${pet.breed} quantity updated to ${newQuantity}!`);
      } else {
        // New item, add to cart with email
        console.log('Adding pet to cart with email:', email.trim());
        const response = await fetch(`http://10.252.223.207:8080/cart/add/${pet.id}?quantity=1&email=${encodeURIComponent(email.trim())}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          console.log('Pet added to cart:', data);
          Alert.alert('Success', `${pet.breed} added to cart!`);
          fetchCartItems();
        } else {
          console.error('Failed to add to cart:', response.status);
          Alert.alert('Error', 'Failed to add to cart');
        }
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      Alert.alert('Error', `Error: ${error.message}`);
    }
  };

  const updateCartQuantity = async (petId, newQuantity, email) => {
    try {
      console.log(`Updating cart quantity for petId ${petId} to ${newQuantity} with email ${email}`);
      const response = await fetch(`http://10.252.223.207:8080/cart/update-by-pet/${petId}?quantity=${newQuantity}&email=${encodeURIComponent(email)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        console.log('Cart quantity updated successfully');
        fetchCartItems();
      } else {
        console.error('Failed to update quantity:', response.status);
        Alert.alert('Error', 'Failed to update quantity');
      }
    } catch (error) {
      console.error('Error updating cart quantity:', error);
      Alert.alert('Error', 'Failed to update quantity');
    }
  };

  const removeFromCart = async (petId) => {
    try {
      const result = await CartService.removeFromCart(petId);
      if (result.success) {
        Alert.alert('Success', 'Item removed from cart');
        fetchCartItems();
      } else {
        Alert.alert('Error', result.error || 'Failed to remove from cart');
      }
    } catch (error) {
      console.error('Error removing from cart:', error);
      Alert.alert('Error', 'Failed to remove from cart');
    }
  };

  const handleBookService = async () => {
    // Validation
    if (!selectedPetName) {
      Alert.alert('Error', 'Please select a pet');
      return;
    }
    if (!appointmentDate) {
      Alert.alert('Error', 'Please select an appointment date');
      return;
    }
    if (!appointmentTime) {
      Alert.alert('Error', 'Please select an appointment time');
      return;
    }
    if (!appointmentDuration) {
      Alert.alert('Error', 'Please select a duration');
      return;
    }
    if (!userEmail || userEmail.trim() === '') {
      Alert.alert('Error', 'User email not found. Please log in again.');
      return;
    }

    setBookingLoading(true);

    try {
      const appointmentPayload = {
        petName: selectedPetName,
        userEmail: userEmail.trim(),
        appointmentDate: appointmentDate,
        appointmentTime: appointmentTime,
        serviceType: selectedServiceType === 'grooming' ? 'GROOMING' : 'DAY_CARE',
        groomingType: selectedServiceType === 'grooming' ? selectedGroomingType : null,
        duration: parseInt(appointmentDuration),
        durationUnit: 'HOURS',
        notes: bookingNotes,
      };

      console.log('Booking appointment:', appointmentPayload);
      console.log('Email being sent:', appointmentPayload.userEmail);
      console.log('Duration being sent:', appointmentPayload.duration);
      console.log('Duration unit being sent:', appointmentPayload.durationUnit);

      const response = await fetch('http://10.252.223.207:8080/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(appointmentPayload),
      });

      if (response.ok) {
        const appointmentData = await response.json();
        console.log('Appointment booked successfully:', appointmentData);

        Alert.alert(
          'Booking Confirmed ✅',
          `Your ${selectedServiceType} appointment has been booked!\nDate: ${appointmentDate}\nTime: ${appointmentTime}\nDuration: ${appointmentDuration} hours`,
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setShowBookingModal(false);
                setSelectedPetName('');
                setAppointmentDate('');
                setAppointmentTime('');
                setBookingNotes('');
                setSelectedGroomingType('FULL_GROOM');
                setSelectedDaycareHours('4');
                setAppointmentDuration('2');
              },
            },
          ]
        );
      } else {
        const errorData = await response.text();
        console.error('Booking failed:', errorData);
        Alert.alert('Error', `Failed to book appointment: ${response.status}`);
      }
    } catch (error) {
      console.error('Error booking appointment:', error);
      Alert.alert('Error', `Booking failed: ${error.message}`);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCheckout = async () => {
    console.log('Checkout clicked, cartItems:', cartItems);

    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Please add items to cart before checkout');
      return;
    }

    setCheckoutLoading(true);

    try {
      console.log('Starting checkout process...');

      // Call checkout endpoint
      console.log('Calling POST http://10.252.223.207:8080/buy/checkout');
      const checkoutResponse = await fetch('http://10.252.223.207:8080/buy/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('Checkout response status:', checkoutResponse.status);
      const checkoutResponseText = await checkoutResponse.text();
      console.log('Checkout response body:', checkoutResponseText);

      // Clear the local cart first
      console.log('Clearing cart...');
      await CartService.clearCart();
      setCartItems([]);

      // Add a small delay to ensure server has processed the order
      console.log('Waiting 500ms...');
      await new Promise(resolve => setTimeout(resolve, 500));

      // Fetch purchased items after successful checkout
      let purchasedData = [];
      try {
        const email = await AsyncStorage.getItem('userEmail');
        console.log('Fetching purchased items from http://10.252.223.207:8080/buy for email:', email);
        const response = await fetch('http://10.252.223.207:8080/buy');
        console.log('Purchased items response status:', response.status);

        if (response.ok) {
          const allPurchasedData = await response.json();
          console.log('Fetched all purchased items:', allPurchasedData);

          // Filter purchases by user email
          if (email && email.trim() !== '') {
            purchasedData = Array.isArray(allPurchasedData)
              ? allPurchasedData.filter(item => item.email === email.trim())
              : [];
          }

          console.log('Filtered purchases after checkout:', purchasedData);
          console.log('Setting purchased items state with:', purchasedData);
          setPurchasedItems(purchasedData || []);
        } else {
          console.error('Failed to fetch purchased items:', response.status);
        }
      } catch (fetchError) {
        console.error('Error fetching purchased items:', fetchError);
      }

      console.log('Purchase completed successfully!');
      setCheckoutLoading(false);

      // Show success and navigate
      Alert.alert(
        'Purchase Successful ✔️',
        `Your order has been placed!\nYou now have ${purchasedData.length} purchase(s).`,
        [
          {
            text: 'View Purchases',
            onPress: () => {
              console.log('User clicked View Purchases button');
              setActiveTab('purchases');
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error during checkout:', error);
      setCheckoutLoading(false);
      Alert.alert('Error', `Checkout failed: ${error.message}`);
    }
  };

  const renderDashboard = () => {
    const totalSpent = purchasedItems.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
    const cartTotal = cartItems.reduce((sum, item) => sum + ((item.totalPrice || item.price || 0) * (item.quantity || 1)), 0);

    return (
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View>
              <Text style={styles.welcomeText}>Welcome back 👋</Text>
              <Text style={styles.userName}>{userName}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Carousel */}
        <View style={styles.carouselContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(event) => {
              const offset = event.nativeEvent.contentOffset.x;
              const index = Math.round(offset / width);
              setCurrentImageIndex(index % carouselImages.length);
            }}
          >
            {carouselImages.map((image, index) => (
              <View key={`carousel-${index}`} style={{ width: width - 40 }}>
                <Image
                  source={{ uri: image }}
                  style={styles.carouselImage}
                  resizeMode="cover"
                />
              </View>
            ))}
          </ScrollView>

          {/* Carousel Indicators */}
          <View style={styles.carouselIndicators}>
            {carouselImages.map((_, index) => (
              <View
                key={`indicator-${index}`}
                style={[
                  styles.indicator,
                  currentImageIndex === index && styles.indicatorActive
                ]}
              />
            ))}
          </View>
        </View>

        {/* Overview Statistics */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: '#E8F5E9' }]}>
            <Text style={styles.statIcon}>🛒</Text>
            <Text style={styles.statValue}>{cartItems.length}</Text>
            <Text style={styles.statLabel}>Items in Cart</Text>
            {cartTotal > 0 && (
              <Text style={styles.statPrice}>${cartTotal.toFixed(2)}</Text>
            )}
          </View>

          <View style={[styles.statCard, { backgroundColor: '#FFF3E0' }]}>
            <Text style={styles.statIcon}>📦</Text>
            <Text style={styles.statValue}>{purchasedItems.length}</Text>
            <Text style={styles.statLabel}>Purchases</Text>
            {totalSpent > 0 && (
              <Text style={styles.statPrice}>${totalSpent.toFixed(2)}</Text>
            )}
          </View>

          <View style={[styles.statCard, { backgroundColor: '#F3E5F5' }]}>
            <Text style={styles.statIcon}>📅</Text>
            <Text style={styles.statValue}>{appointments.length}</Text>
            <Text style={styles.statLabel}>Appointments</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#E3F2FD' }]}>
            <Text style={styles.statIcon}>📋</Text>
            <Text style={styles.statValue}>{healthLogs.length}</Text>
            <Text style={styles.statLabel}>Health Logs</Text>
          </View>
        </View>
        {/* Available Pets Preview */}
        {availablePets.length > 0 && (
          <View style={styles.availablePetsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Available Pets</Text>
              <TouchableOpacity onPress={() => setActiveTab('services')}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.availablePetsScroll}
            >
              {availablePets.slice(0, 5).map((pet) => (
                <TouchableOpacity
                  key={pet.id}
                  style={styles.availablePetItem}
                  onPress={() => {
                    setActiveTab('services');
                    setServiceType('buy');
                  }}
                >
                  <View style={styles.availablePetImageContainer}>
                    {pet.image.startsWith('http') ? (
                      <Image
                        source={{ uri: pet.image }}
                        style={styles.availablePetImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.availablePetEmojiContainer}>
                        <Text style={styles.availablePetEmoji}>{pet.image}</Text>
                      </View>
                    )}
                    <View style={styles.availablePetQty}>
                      <Text style={styles.availablePetQtyText}>Qty: {pet.quantity}</Text>
                    </View>
                  </View>
                  <View style={styles.availablePetInfo}>
                    <Text style={styles.availablePetBreed}>{pet.breed}</Text>
                    <Text style={styles.availablePetPrice}>${pet.price.toFixed(2)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => {
                setActiveTab('services');
                setServiceType('buy');
              }}
            >
              <Text style={styles.quickActionIcon}>🐾</Text>
              <Text style={styles.quickActionText}>Buy Pets</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => {
                setActiveTab('services');
                setServiceType('grooming');
              }}
            >
              <Text style={styles.quickActionIcon}>✂️</Text>
              <Text style={styles.quickActionText}>Grooming</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => {
                setActiveTab('services');
                setServiceType('daycare');
              }}
            >
              <Text style={styles.quickActionIcon}>🏠</Text>
              <Text style={styles.quickActionText}>Day Care</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => setActiveTab('health-logs')}
            >
              <Text style={styles.quickActionIcon}>📋</Text>
              <Text style={styles.quickActionText}>Health Logs</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Purchases Section */}
        {purchasedItems.length > 0 && (
          <View style={styles.recentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Purchases</Text>
              <TouchableOpacity onPress={() => setActiveTab('purchases')}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            {purchasedItems.slice(0, 2).map((item, index) => (
              <View key={`recent-purchase-${index}`} style={styles.recentItemCard}>
                <View style={styles.recentItemImage}>
                  {item.petImage && item.petImage.startsWith('http') ? (
                    <Image
                      source={{ uri: item.petImage }}
                      style={styles.recentImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.recentEmojiContainer}>
                      <Text style={styles.recentEmoji}>{getDefaultPetEmoji(item.petType)}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.recentItemInfo}>
                  <Text style={styles.recentItemName}>{item.breed}</Text>
                  <Text style={styles.recentItemType}>{item.petType}</Text>
                  <Text style={styles.recentItemPrice}>${(item.totalPrice || item.price).toFixed(2)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}



        {/* Upcoming Appointments */}
        {appointments.length > 0 && (
          <View style={styles.appointmentsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Appointments</Text>
              <TouchableOpacity onPress={() => setActiveTab('appointments')}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            {appointments.slice(0, 2).map((apt, index) => (
              <View key={`appointment-${index}`} style={styles.appointmentItemCard}>
                <View style={styles.appointmentTime}>
                  <Text style={styles.appointmentDate}>{apt.appointmentDate}</Text>
                  <Text style={styles.appointmentHour}>{apt.appointmentTime}</Text>
                </View>
                <View style={styles.appointmentDetails}>
                  <Text style={styles.appointmentPet}>🐾 {apt.selectedPetName}</Text>
                  <Text style={styles.appointmentType}>
                    {apt.selectedServiceType === 'grooming' ? '✂️ Grooming' : '🏠 Day Care'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    );
  };

  const renderServices = () => (
    <ScrollView
      style={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.pageTitle}>Services</Text>

      {/* Service Type Tabs */}
      <View style={styles.serviceTabsContainer}>
        <TouchableOpacity
          style={[styles.serviceTab, serviceType === 'buy' && styles.serviceTabActive]}
          onPress={() => setServiceType('buy')}
        >
          <Text style={[styles.serviceTabText, serviceType === 'buy' && styles.serviceTabTextActive]}>
            🛍️ Buy Pets
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.serviceTab, serviceType === 'grooming' && styles.serviceTabActive]}
          onPress={() => setServiceType('grooming')}
        >
          <Text style={[styles.serviceTabText, serviceType === 'grooming' && styles.serviceTabTextActive]}>
            ✂️ Grooming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.serviceTab, serviceType === 'daycare' && styles.serviceTabActive]}
          onPress={() => setServiceType('daycare')}
        >
          <Text style={[styles.serviceTabText, serviceType === 'daycare' && styles.serviceTabTextActive]}>
            🏠 Day Care
          </Text>
        </TouchableOpacity>
      </View>

      {/* Buy Pets Section */}
      {serviceType === 'buy' && (
        <>
          <View style={styles.serviceHeaderCard}>
            <View style={styles.serviceHeaderContent}>
              <Text style={styles.serviceHeaderIcon}>🐾</Text>
              <View style={styles.serviceHeaderText}>
                <Text style={styles.serviceHeaderTitle}>Pet Adoption Service</Text>
                <Text style={styles.serviceHeaderSubtitle}>Find your perfect companion</Text>
              </View>
            </View>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading available pets...</Text>
            </View>
          ) : availablePets.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🐾</Text>
              <Text style={styles.emptyText}>No pets available</Text>
              <Text style={styles.emptySubtext}>Check back later for new arrivals!</Text>
            </View>
          ) : (
            <View style={styles.petsForSaleGrid}>
              {availablePets.map((pet) => (
                <View key={pet.id} style={styles.petForSaleCard}>
                  <View style={styles.petForSaleImageContainer}>
                    {pet.image.startsWith('http') ? (
                      <Image
                        source={{ uri: pet.image }}
                        style={styles.petForSaleImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.petForSaleEmojiContainer}>
                        <Text style={styles.petForSaleEmoji}>{pet.image}</Text>
                      </View>
                    )}

                    <View style={styles.availableBadge}>
                      <Text style={styles.availableBadgeText}>Available</Text>
                    </View>

                    <View style={styles.quantityBadgeForSale}>
                      <Text style={styles.quantityBadgeText}>Qty: {pet.quantity}</Text>
                    </View>
                  </View>

                  <View style={styles.petForSaleInfo}>
                    <Text style={styles.petForSaleName}>{pet.breed}</Text>
                    <Text style={styles.petForSaleType}>{pet.petType} • {pet.age} years old</Text>
                    <Text style={styles.petForSalePrice}>${pet.price.toFixed(2)}</Text>

                    {pet.description && (
                      <Text style={styles.petForSaleDescription} numberOfLines={2}>
                        {pet.description}
                      </Text>
                    )}

                    <TouchableOpacity
                      style={styles.adoptButton}
                      onPress={() => addToCart(pet)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.adoptButtonText}>🛒 Add to Cart</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </>
      )}

      {/* Grooming Section */}
      {serviceType === 'grooming' && (
        <>
          <View style={styles.serviceHeaderCard}>
            <View style={styles.serviceHeaderContent}>
              <Text style={styles.serviceHeaderIcon}>✂️</Text>
              <View style={styles.serviceHeaderText}>
                <Text style={styles.serviceHeaderTitle}>Pet Grooming Service</Text>
                <Text style={styles.serviceHeaderSubtitle}>Keep your pet looking beautiful</Text>
              </View>
            </View>
          </View>

          <View style={styles.servicesGrid}>
            {[
              { id: 1, name: 'Bath & Wash', price: 1500, icon: '🛁', description: 'Complete bath with shampoo and conditioner', groomingType: 'SPA' },
              { id: 2, name: 'Hair Trim', price: 2500, icon: '✂️', description: 'Professional hair cutting and styling', groomingType: 'HAIRCUT' },
              { id: 3, name: 'Nail Trim', price: 800, icon: '💅', description: 'Safe nail clipping and filing', groomingType: 'NAIL_TRIMMING' },
              { id: 4, name: 'Full Grooming', price: 5000, icon: '👑', description: 'Complete grooming package', groomingType: 'FULL_GROOM' },
            ].map((service) => (
              <View key={service.id} style={styles.serviceCard}>
                <View style={styles.serviceCardIcon}>
                  <Text style={styles.serviceCardIconText}>{service.icon}</Text>
                </View>
                <Text style={styles.serviceCardName}>{service.name}</Text>
                <Text style={styles.serviceCardDescription}>{service.description}</Text>
                <Text style={styles.serviceCardPrice}>${service.price}</Text>
                <TouchableOpacity
                  style={styles.bookButton}
                  activeOpacity={0.8}
                  onPress={() => {
                    setSelectedServiceType('grooming');
                    setSelectedGroomingType(service.groomingType);
                    setShowBookingModal(true);
                  }}
                >
                  <Text style={styles.bookButtonText}>📅 Book Now</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </>
      )}

      {/* Day Care Section */}
      {serviceType === 'daycare' && (
        <>
          <View style={styles.serviceHeaderCard}>
            <View style={styles.serviceHeaderContent}>
              <Text style={styles.serviceHeaderIcon}>🏠</Text>
              <View style={styles.serviceHeaderText}>
                <Text style={styles.serviceHeaderTitle}>Pet Day Care Service</Text>
                <Text style={styles.serviceHeaderSubtitle}>Safe care while you're away</Text>
              </View>
            </View>
          </View>

          <View style={styles.servicesGrid}>
            {[
              { id: 1, name: '4 Hours', price: 2000, icon: '⏱️', description: 'Half day care with playtime', hours: '4' },
              { id: 2, name: '8 Hours', price: 3500, icon: '☀️', description: 'Full day care with meals and activities', hours: '8' },
              { id: 3, name: '12 Hours', price: 5000, icon: '🌙', description: 'Extended care with dinner included', hours: '12' },
              { id: 4, name: '24 Hours', price: 7500, icon: '🛌', description: 'Overnight boarding with full care', hours: '24' },
            ].map((service) => (
              <View key={service.id} style={styles.serviceCard}>
                <View style={styles.serviceCardIcon}>
                  <Text style={styles.serviceCardIconText}>{service.icon}</Text>
                </View>
                <Text style={styles.serviceCardName}>{service.name}</Text>
                <Text style={styles.serviceCardDescription}>{service.description}</Text>
                <Text style={styles.serviceCardPrice}>${service.price}</Text>
                <TouchableOpacity
                  style={styles.bookButton}
                  activeOpacity={0.8}
                  onPress={() => {
                    setSelectedServiceType('daycare');
                    setSelectedDaycareHours(service.hours);
                    setShowBookingModal(true);
                  }}
                >
                  <Text style={styles.bookButtonText}>📅 Book Now</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );

  const renderCart = () => {
    const total = cartItems.reduce((sum, item) => sum + (item.totalPrice || item.price * item.quantity), 0);

    // Deduplicate cart items by petId
    const uniqueCartItems = [];
    const seenIds = new Set();

    cartItems.forEach((item) => {
      const itemId = item.petId || item.id;
      if (!seenIds.has(itemId)) {
        seenIds.add(itemId);
        uniqueCartItems.push(item);
      }
    });

    return (
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Shopping Cart</Text>

        {cartLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading cart...</Text>
          </View>
        ) : uniqueCartItems.length > 0 ? (
          <>
            {uniqueCartItems.map((item, index) => (
              <View key={`cart-item-${item.petId || item.id}-${index}`} style={styles.cartItem}>
                {item.petImage && item.petImage.startsWith('http') ? (
                  <Image
                    source={{ uri: item.petImage }}
                    style={styles.cartItemImage}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={styles.cartItemIcon}>🐾</Text>
                )}
                <View style={styles.cartItemDetails}>
                  <Text style={styles.cartItemName}>{item.breed}</Text>
                  <Text style={styles.cartItemType}>{item.petType}</Text>
                  <Text style={styles.cartItemPrice}>${(item.totalPrice || item.price).toFixed(2)}</Text>
                  <View style={styles.quantityContainer}>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() => {
                        if (item.quantity > 1) {
                          updateCartQuantity(item.petId || item.id, item.quantity - 1);
                        }
                      }}
                    >
                      <Text style={styles.quantityButtonText}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.quantity}>{item.quantity}</Text>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() => {
                        updateCartQuantity(item.petId || item.id, item.quantity + 1);
                      }}
                    >
                      <Text style={styles.quantityButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeFromCart(item.petId || item.id)}
                >
                  <Text style={styles.removeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}

            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalAmount}>${total.toFixed(2)}</Text>
            </View>

            <TouchableOpacity
              style={[styles.checkoutButton, checkoutLoading && styles.checkoutButtonDisabled]}
              onPress={handleCheckout}
              disabled={checkoutLoading}
              activeOpacity={0.8}
            >
              <Text style={styles.checkoutButtonText}>
                {checkoutLoading ? 'Processing...' : 'Proceed to Checkout'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.emptyCart}>
            <Text style={styles.emptyCartIcon}>🛒</Text>
            <Text style={styles.emptyCartText}>Your cart is empty</Text>
            <Text style={styles.emptyCartSubtext}>Add pets from the services tab to get started</Text>
          </View>
        )}
      </ScrollView>
    );
  };

  const renderPurchases = () => (
    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>My Purchases</Text>

      {purchasedItems.length > 0 ? (
        <>
          <View style={styles.purchasesSummary}>
            <Text style={styles.purchasesCount}>Total Purchases: {purchasedItems.length}</Text>
            <Text style={styles.purchasesTotal}>
              Total Spent: ${purchasedItems.reduce((sum, item) => sum + (item.totalPrice || 0), 0).toFixed(2)}
            </Text>
          </View>

          {purchasedItems.map((item, index) => (
            <View key={`purchase-${item.petId || item.id}-${index}`} style={styles.purchaseCard}>
              <View style={styles.purchaseImageContainer}>
                {item.petImage && item.petImage.startsWith('http') ? (
                  <Image
                    source={{ uri: item.petImage }}
                    style={styles.purchaseImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.purchaseEmojiContainer}>
                    <Text style={styles.purchaseEmoji}>{getDefaultPetEmoji(item.petType)}</Text>
                  </View>
                )}
              </View>

              <View style={styles.purchaseInfo}>
                <Text style={styles.purchaseName}>{item.breed}</Text>
                <Text style={styles.purchaseType}>{item.petType} • {item.age} years old</Text>
                <Text style={styles.purchaseDescription} numberOfLines={2}>
                  {item.description}
                </Text>
                <View style={styles.purchaseFooter}>
                  <Text style={styles.purchasePrice}>${(item.totalPrice || item.price).toFixed(2)}</Text>
                  <View style={styles.purchaseQuantityBadge}>
                    <Text style={styles.purchaseQuantityText}>Qty: {item.quantity}</Text>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </>
      ) : (
        <View style={styles.emptyPurchases}>
          <Text style={styles.emptyPurchasesIcon}>📦</Text>
          <Text style={styles.emptyPurchasesText}>No purchases yet</Text>
          <Text style={styles.emptyPurchasesSubtext}>Your purchased pets will appear here</Text>
        </View>
      )}
    </ScrollView>
  );

  const renderAppointments = () => (
    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>My Appointments</Text>

      {appointmentsLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading appointments...</Text>
        </View>
      ) : appointments.length > 0 ? (
        <>
          <View style={styles.appointmentsSummary}>
            <Text style={styles.appointmentsCount}>Total Appointments: {appointments.length}</Text>
          </View>

          {appointments.map((appointment, index) => (
            <View key={`appointment-${appointment.id}-${index}`} style={styles.appointmentCard}>
              <View style={styles.appointmentHeaderRow}>
                <View style={styles.appointmentIconContainer}>
                  <Text style={styles.appointmentIcon}>
                    {appointment.serviceType === 'GROOMING' ? '✂️' : '🏠'}
                  </Text>
                </View>
                <View style={styles.appointmentHeaderContent}>
                  <Text style={styles.appointmentPetName}>{appointment.petName}</Text>
                  <Text style={styles.appointmentServiceType}>
                    {appointment.serviceType === 'GROOMING' ? 'Grooming Service' : 'Day Care Service'}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: appointment.status === 'BOOKED' ? '#4CAF50' : '#FFC107' }]}>
                  <Text style={styles.statusBadgeText}>{appointment.status}</Text>
                </View>
              </View>

              <View style={styles.appointmentDetailsGrid}>
                <View style={styles.appointmentDetailItem}>
                  <Text style={styles.appointmentDetailLabel}>📅 Date</Text>
                  <Text style={styles.appointmentDetailValue}>{appointment.appointmentDate}</Text>
                </View>
                <View style={styles.appointmentDetailItem}>
                  <Text style={styles.appointmentDetailLabel}>🕐 Time</Text>
                  <Text style={styles.appointmentDetailValue}>{appointment.appointmentTime}</Text>
                </View>
                <View style={styles.appointmentDetailItem}>
                  <Text style={styles.appointmentDetailLabel}>⏱️ Duration</Text>
                  <Text style={styles.appointmentDetailValue}>{appointment.duration} {appointment.durationUnit}</Text>
                </View>
              </View>

              {appointment.serviceType === 'GROOMING' && (
                <View style={styles.appointmentServiceDetails}>
                  <Text style={styles.appointmentDetailLabel}>✨ Grooming Type</Text>
                  <Text style={styles.appointmentDetailValue}>{appointment.groomingType}</Text>
                </View>
              )}

              {appointment.notes && (
                <View style={styles.appointmentServiceDetails}>
                  <Text style={styles.appointmentDetailLabel}>📝 Notes</Text>
                  <Text style={styles.appointmentNotes}>{appointment.notes}</Text>
                </View>
              )}

              <View style={styles.appointmentFooter}>
                <Text style={styles.appointmentEmail}>📧 {appointment.userEmail}</Text>
              </View>
            </View>
          ))}
        </>
      ) : (
        <View style={styles.emptyAppointments}>
          <Text style={styles.emptyAppointmentsIcon}>📅</Text>
          <Text style={styles.emptyAppointmentsText}>No appointments booked</Text>
          <Text style={styles.emptyAppointmentsSubtext}>Book a service from the Services tab to create an appointment</Text>
        </View>
      )}
    </ScrollView>
  );

  const renderHealthLogs = () => (
    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.healthLogsHeader}>
        <Text style={styles.pageTitle}>Pet Health Logs</Text>
        <TouchableOpacity
          style={styles.addHealthLogButton}
          onPress={() => {
            setEditingHealthLogId(null);
            setHealthLogFormData({
              petName: '',
              ownerName: '',
              logDate: '',
              symptoms: '',
              medications: '',
              notes: '',
            });
            setShowHealthLogForm(!showHealthLogForm);
          }}
        >
          <Text style={styles.addHealthLogButtonText}>{showHealthLogForm ? 'Cancel' : '+ Add Log'}</Text>
        </TouchableOpacity>
      </View>

      {showHealthLogForm && (
        <View style={styles.healthLogFormContainer}>
          <Text style={styles.formSectionTitle}>{editingHealthLogId ? 'Edit Health Log' : 'Add New Health Log'}</Text>

          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Pet Name *</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., Buddy"
              placeholderTextColor="#999"
              value={healthLogFormData.petName}
              onChangeText={(text) => setHealthLogFormData({ ...healthLogFormData, petName: text })}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Owner Name *</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., John Doe"
              placeholderTextColor="#999"
              value={healthLogFormData.ownerName}
              onChangeText={(text) => setHealthLogFormData({ ...healthLogFormData, ownerName: text })}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Log Date (YYYY-MM-DD) *</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., 2025-12-15"
              placeholderTextColor="#999"
              value={healthLogFormData.logDate}
              onChangeText={(text) => setHealthLogFormData({ ...healthLogFormData, logDate: text })}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Symptoms *</Text>
            <TextInput
              style={[styles.textInput, styles.multilineInput]}
              placeholder="e.g., Fever, low appetite"
              placeholderTextColor="#999"
              value={healthLogFormData.symptoms}
              onChangeText={(text) => setHealthLogFormData({ ...healthLogFormData, symptoms: text })}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Medications</Text>
            <TextInput
              style={[styles.textInput, styles.multilineInput]}
              placeholder="e.g., Paracetamol"
              placeholderTextColor="#999"
              value={healthLogFormData.medications}
              onChangeText={(text) => setHealthLogFormData({ ...healthLogFormData, medications: text })}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Notes</Text>
            <TextInput
              style={[styles.textInput, styles.multilineInput]}
              placeholder="e.g., Improving slowly"
              placeholderTextColor="#999"
              value={healthLogFormData.notes}
              onChangeText={(text) => setHealthLogFormData({ ...healthLogFormData, notes: text })}
              multiline
              numberOfLines={3}
            />
          </View>

          <TouchableOpacity
            style={[styles.submitButton, healthLogSubmitting && styles.submitButtonDisabled]}
            onPress={submitHealthLog}
            disabled={healthLogSubmitting}
          >
            <Text style={styles.submitButtonText}>{healthLogSubmitting ? 'Saving...' : editingHealthLogId ? 'Update Health Log' : 'Save Health Log'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {healthLogsLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading health logs...</Text>
        </View>
      ) : healthLogs.length > 0 ? (
        <View style={styles.healthLogsListContainer}>
          {healthLogs.map((log, index) => (
            <View key={`health-log-${log.id || index}`} style={styles.healthLogCard}>
              <View style={styles.healthLogHeader}>
                <View style={styles.healthLogTitleSection}>
                  <Text style={styles.healthLogPetName}>🐾 {log.petName}</Text>
                  <Text style={styles.healthLogDate}>{log.logDate}</Text>
                </View>
                <View style={styles.healthLogOwner}>
                  <Text style={styles.healthLogOwnerLabel}>Owner</Text>
                  <Text style={styles.healthLogOwnerName}>{log.ownerName}</Text>
                </View>
              </View>

              <View style={styles.healthLogContent}>
                <View style={styles.healthLogField}>
                  <Text style={styles.healthLogFieldLabel}>🤒 Symptoms</Text>
                  <Text style={styles.healthLogFieldValue}>{log.symptoms}</Text>
                </View>

                {log.medications && (
                  <View style={styles.healthLogField}>
                    <Text style={styles.healthLogFieldLabel}>💊 Medications</Text>
                    <Text style={styles.healthLogFieldValue}>{log.medications}</Text>
                  </View>
                )}

                {log.notes && (
                  <View style={styles.healthLogField}>
                    <Text style={styles.healthLogFieldLabel}>📝 Notes</Text>
                    <Text style={styles.healthLogFieldValue}>{log.notes}</Text>
                  </View>
                )}
              </View>

              <View style={styles.healthLogActions}>
                <TouchableOpacity
                  style={styles.downloadButton}
                  onPress={() => downloadHealthLogPDF(log.id, log.petName)}
                >
                  <Text style={styles.downloadButtonText}>📥 Download</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEditHealthLog(log)}
                >
                  <Text style={styles.editButtonText}>✏️ Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteHealthLog(log.id)}
                >
                  <Text style={styles.deleteButtonText}>🗑️ Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptyHealthLogs}>
          <Text style={styles.emptyHealthLogsIcon}>📋</Text>
          <Text style={styles.emptyHealthLogsText}>No health logs yet</Text>
          <Text style={styles.emptyHealthLogsSubtext}>Add your first pet health log to track their wellness</Text>
        </View>
      )}
    </ScrollView>
  );

  const renderBookingModal = () => {
    if (!showBookingModal) return null;

    return (
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedServiceType === 'grooming' ? '✂️ Book Grooming' : '🏠 Book Day Care'}
            </Text>
            <TouchableOpacity
              onPress={() => setShowBookingModal(false)}
              style={styles.modalCloseButton}
            >
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalFormContainer} showsVerticalScrollIndicator={false}>
            {/* Pet Selection */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Select Your Pet</Text>
              <View style={styles.petSelectionContainer}>
                {purchasedItems.map((item, index) => (
                  <TouchableOpacity
                    key={`pet-${index}`}
                    style={[
                      styles.petSelectionButton,
                      selectedPetName === item.breed && styles.petSelectionButtonActive,
                    ]}
                    onPress={() => setSelectedPetName(item.breed)}
                  >
                    <Text style={styles.petSelectionText}>{item.breed}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {purchasedItems.length === 0 && (
                <Text style={styles.noDataText}>No purchased pets available. Buy a pet first!</Text>
              )}
            </View>

            {/* Grooming Type Selection (only for grooming) */}
            {selectedServiceType === 'grooming' && (
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Grooming Type</Text>
                <View style={styles.optionContainer}>
                  {[
                    { label: 'Bath & Wash', value: 'SPA' },
                    { label: 'Hair Trim', value: 'HAIRCUT' },
                    { label: 'Nail Trim', value: 'NAIL_TRIMMING' },
                    { label: 'Full Groom', value: 'FULL_GROOM' },
                  ].map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.optionButton,
                        selectedGroomingType === option.value && styles.optionButtonActive,
                      ]}
                      onPress={() => setSelectedGroomingType(option.value)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selectedGroomingType === option.value && styles.optionTextActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Duration Input */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Duration</Text>
              <Text style={styles.durationLabel}>{appointmentDuration} Hours</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={true}
                style={styles.durationScroller}
              >
                {[1, 2, 3, 4, 5, 6, 8, 10, 12, 24].map((hours) => (
                  <TouchableOpacity
                    key={hours}
                    style={[
                      styles.durationButton,
                      parseInt(appointmentDuration) === hours && styles.durationButtonActive,
                    ]}
                    onPress={() => setAppointmentDuration(String(hours))}
                  >
                    <Text
                      style={[
                        styles.durationButtonText,
                        parseInt(appointmentDuration) === hours && styles.durationButtonTextActive,
                      ]}
                    >
                      {hours}h
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Date Input */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Appointment Date (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g., 2025-12-20"
                placeholderTextColor="#999"
                value={appointmentDate}
                onChangeText={setAppointmentDate}
              />
              <Text style={styles.helperText}>Example: 2025-12-25</Text>
            </View>

            {/* Time Input */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Appointment Time (HH:MM)</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={true}
                style={styles.timeScroller}
              >
                {Array.from({ length: 24 }).map((_, hour) => (
                  <TouchableOpacity
                    key={`${hour}:00`}
                    style={[
                      styles.timeButton,
                      appointmentTime.startsWith(String(hour).padStart(2, '0')) && styles.timeButtonActive,
                    ]}
                    onPress={() => setAppointmentTime(`${String(hour).padStart(2, '0')}:00`)}
                  >
                    <Text
                      style={[
                        styles.timeButtonText,
                        appointmentTime.startsWith(String(hour).padStart(2, '0')) && styles.timeButtonTextActive,
                      ]}
                    >
                      {String(hour).padStart(2, '0')}:00
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Text style={styles.helperText}>Or type custom time:</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g., 10:30"
                placeholderTextColor="#999"
                value={appointmentTime}
                onChangeText={setAppointmentTime}
              />
            </View>

            {/* Notes */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Additional Notes (Optional)</Text>
              <TextInput
                style={[styles.textInput, styles.multilineInput]}
                placeholder="e.g., Sensitive skin, special requests..."
                placeholderTextColor="#999"
                value={bookingNotes}
                onChangeText={setBookingNotes}
                multiline
                numberOfLines={4}
              />
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowBookingModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmButton, bookingLoading && styles.confirmButtonDisabled]}
              onPress={handleBookService}
              disabled={bookingLoading}
            >
              <Text style={styles.confirmButtonText}>
                {bookingLoading ? 'Booking...' : 'Confirm Booking'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'services' && renderServices()}
      {activeTab === 'cart' && renderCart()}
      {activeTab === 'purchases' && renderPurchases()}
      {activeTab === 'appointments' && renderAppointments()}
      {activeTab === 'health-logs' && renderHealthLogs()}
      {renderBookingModal()}

      <View style={styles.navbar}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setActiveTab('dashboard')}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'dashboard' && styles.navIconActive]}>🏠</Text>
          <Text style={[styles.navLabel, activeTab === 'dashboard' && styles.navLabelActive]}>
            Dashboard
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setActiveTab('services')}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'services' && styles.navIconActive]}>🛎️</Text>
          <Text style={[styles.navLabel, activeTab === 'services' && styles.navLabelActive]}>
            Services
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setActiveTab('cart')}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'cart' && styles.navIconActive]}>🛒</Text>
          <Text style={[styles.navLabel, activeTab === 'cart' && styles.navLabelActive]}>
            Cart
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            setActiveTab('purchases');
            fetchPurchasedItems();
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'purchases' && styles.navIconActive]}>📦</Text>
          <Text style={[styles.navLabel, activeTab === 'purchases' && styles.navLabelActive]}>
            Purchases
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            setActiveTab('appointments');
            fetchAppointments();
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'appointments' && styles.navIconActive]}>📅</Text>
          <Text style={[styles.navLabel, activeTab === 'appointments' && styles.navLabelActive]}>
            Appointments
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            setActiveTab('health-logs');
            fetchHealthLogs();
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'health-logs' && styles.navIconActive]}>📋</Text>
          <Text style={[styles.navLabel, activeTab === 'health-logs' && styles.navLabelActive]}>
            Health Logs
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingTop: 40, // Safe area for status bar
  },
  headerRight: {
    position: 'absolute',
    right: 20,
    top: 20,
  },
  logoutButton: {
    backgroundColor: '#ff4d4d',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
  },
  logoutButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  content: {
    flex: 1,
    marginBottom: 70,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50,
    backgroundColor: '#fff',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  welcomeText: {
    fontSize: 12,
    color: '#999',
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 18,
  },
  carouselContainer: {
    paddingHorizontal: 20,
    marginVertical: 20,
  },
  carouselImage: {
    width: '100%',
    height: 180,
    borderRadius: 16,
  },
  carouselIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ccc',
  },
  indicatorActive: {
    backgroundColor: '#FF8C42',
    width: 24,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    marginVertical: 20,
    gap: 12,
  },
  statCard: {
    width: (width - 50) / 2,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  statIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  statPrice: {
    fontSize: 12,
    color: '#FF8C42',
    fontWeight: '600',
    marginTop: 4,
  },
  quickActionsSection: {
    paddingHorizontal: 20,
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionButton: {
    width: (width - 60) / 2,
    paddingVertical: 16,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  quickActionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  recentSection: {
    paddingHorizontal: 20,
    marginVertical: 20,
  },
  recentItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  recentItemImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    overflow: 'hidden',
    marginRight: 12,
  },
  recentImage: {
    width: '100%',
    height: '100%',
  },
  recentEmojiContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentEmoji: {
    fontSize: 40,
  },
  recentItemInfo: {
    flex: 1,
  },
  recentItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  recentItemType: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  recentItemPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF8C42',
    marginTop: 4,
  },
  availablePetsSection: {
    paddingHorizontal: 20,
    marginVertical: 20,
  },
  availablePetsScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  availablePetItem: {
    width: 140,
    marginRight: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  availablePetImageContainer: {
    width: '100%',
    height: 100,
    position: 'relative',
  },
  availablePetImage: {
    width: '100%',
    height: '100%',
  },
  availablePetEmojiContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  availablePetEmoji: {
    fontSize: 48,
  },
  availablePetQty: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FF8C42',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  availablePetQtyText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  availablePetInfo: {
    padding: 10,
  },
  availablePetBreed: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333',
  },
  availablePetPrice: {
    fontSize: 12,
    color: '#FF8C42',
    fontWeight: '600',
    marginTop: 4,
  },
  appointmentsSection: {
    paddingHorizontal: 20,
    marginVertical: 20,
  },
  appointmentItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  appointmentTime: {
    backgroundColor: '#E3F2FD',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginRight: 12,
    alignItems: 'center',
  },
  appointmentDate: {
    fontSize: 11,
    color: '#1976D2',
    fontWeight: '600',
  },
  appointmentHour: {
    fontSize: 12,
    color: '#1976D2',
    fontWeight: '700',
    marginTop: 2,
  },
  appointmentDetails: {
    flex: 1,
  },
  appointmentPet: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333',
  },
  appointmentType: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  promoBanner: {
    flexDirection: 'row',
    backgroundColor: '#5D3A1A',
    marginHorizontal: 20,
    marginVertical: 20,
    borderRadius: 20,
    overflow: 'hidden',
    height: 140,
  },
  promoContent: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  promoDiscount: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  promoTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 10,
  },
  shopButton: {
    backgroundColor: '#FF8C42',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  shopButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  promoImage: {
    width: 140,
    height: '100%',
  },
  categoriesSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  seeAllText: {
    fontSize: 14,
    color: '#FF8C42',
    fontWeight: '600',
  },
  serviceTabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    marginBottom: 16,
    gap: 8,
  },
  serviceTab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  serviceTabActive: {
    backgroundColor: '#FF8C42',
    borderColor: '#FF8C42',
  },
  serviceTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  serviceTabTextActive: {
    color: '#fff',
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    paddingBottom: 20,
  },
  serviceCard: {
    width: '48%',
    marginHorizontal: '1%',
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    alignItems: 'center',
  },
  serviceCardIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFE8D0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  serviceCardIconText: {
    fontSize: 32,
  },
  serviceCardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 6,
    textAlign: 'center',
  },
  serviceCardDescription: {
    fontSize: 11,
    color: '#999',
    marginBottom: 10,
    textAlign: 'center',
    lineHeight: 14,
  },
  serviceCardPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FF8C42',
    marginBottom: 12,
  },
  bookButton: {
    backgroundColor: '#FF8C42',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    width: '100%',
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  categoriesScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  categoryItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginRight: 12,
    minWidth: 70,
  },
  categoryItemActive: {
    borderWidth: 2,
    borderColor: '#FF8C42',
  },
  categoryIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  categoryName: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  petsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
    paddingBottom: 20,
  },
  petCard: {
    width: (width - 50) / 2,
    margin: 10,
    borderRadius: 20,
    overflow: 'hidden',
  },
  petImage: {
    width: '100%',
    height: 140,
  },
  petInfo: {
    padding: 12,
  },
  petName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  petDetails: {
    fontSize: 11,
    color: '#666',
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#333',
    padding: 20,
    paddingTop: 50,
  },
  serviceHeaderCard: {
    backgroundColor: '#FF8C42',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 4,
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  serviceHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceHeaderIcon: {
    fontSize: 40,
    marginRight: 16,
  },
  serviceHeaderText: {
    flex: 1,
  },
  serviceHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  serviceHeaderSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  petsForSaleGrid: {
    paddingHorizontal: 10,
  },
  petForSaleCard: {
    backgroundColor: '#fff',
    marginHorizontal: 10,
    marginBottom: 20,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  petForSaleImageContainer: {
    height: 200,
    backgroundColor: '#f8f9fa',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  petForSaleImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
  },
  petForSaleEmojiContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#FF8C42',
    alignItems: 'center',
    justifyContent: 'center',
  },
  petForSaleEmoji: {
    fontSize: 64,
  },
  availableBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#4CAF50',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    elevation: 2,
  },
  availableBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  quantityBadgeForSale: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    elevation: 2,
  },
  quantityBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  petForSaleInfo: {
    padding: 20,
  },
  petForSaleName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 6,
  },
  petForSaleType: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    fontWeight: '500',
  },
  petForSalePrice: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FF8C42',
    marginBottom: 8,
  },
  petForSaleDescription: {
    fontSize: 13,
    color: '#666',
    marginBottom: 16,
    lineHeight: 18,
  },
  adoptButton: {
    backgroundColor: '#FF8C42',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  adoptButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cartItemImage: {
    width: 70,
    height: 70,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
  },
  cartItemIcon: {
    fontSize: 40,
    marginRight: 16,
  },
  cartItemDetails: {
    flex: 1,
  },
  cartItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  cartItemType: {
    fontSize: 12,
    color: '#999',
    marginBottom: 6,
  },
  cartItemPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF8C42',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quantityButton: {
    width: 28,
    height: 28,
    backgroundColor: '#f0f0f0',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  quantity: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginHorizontal: 12,
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  totalLabel: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FF8C42',
  },
  checkoutButton: {
    backgroundColor: '#FF8C42',
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  checkoutButtonDisabled: {
    backgroundColor: '#ccc',
  },
  checkoutButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  emptyCart: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
  },
  emptyCartIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyCartText: {
    fontSize: 18,
    color: '#333',
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyCartSubtext: {
    fontSize: 14,
    color: '#999',
  },
  navbar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  navIconActive: {
    transform: [{ scale: 1.2 }],
  },
  navLabel: {
    fontSize: 12,
    color: '#666',
  },
  navLabelActive: {
    color: '#FF8C42',
    fontWeight: '600',
  },
  purchasesSummary: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  purchasesCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  purchasesTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FF8C42',
  },
  purchaseCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 10,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  purchaseImageContainer: {
    width: 100,
    height: 100,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  purchaseImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  purchaseEmojiContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#FF8C42',
    justifyContent: 'center',
    alignItems: 'center',
  },
  purchaseEmoji: {
    fontSize: 48,
  },
  purchaseInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  purchaseName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  purchaseType: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
    fontWeight: '500',
  },
  purchaseDescription: {
    fontSize: 12,
    color: '#999',
    marginBottom: 8,
    lineHeight: 16,
  },
  purchaseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  purchasePrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF8C42',
  },
  purchaseQuantityBadge: {
    backgroundColor: '#F0F0F0',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  purchaseQuantityText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#333',
  },
  emptyPurchases: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
  },
  emptyPurchasesIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyPurchasesText: {
    fontSize: 18,
    color: '#333',
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyPurchasesSubtext: {
    fontSize: 14,
    color: '#999',
  },
  // Booking Modal Styles
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    fontSize: 20,
    color: '#666',
    fontWeight: '600',
  },
  modalFormContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 10,
  },
  textInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  multilineInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  dateInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 10,
  },
  dateInputText: {
    fontSize: 14,
    color: '#333',
  },
  dateInputPlaceholder: {
    color: '#999',
  },
  petSelectionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  petSelectionButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: '48%',
    alignItems: 'center',
  },
  petSelectionButtonActive: {
    backgroundColor: '#FFE8D0',
    borderColor: '#FF8C42',
  },
  petSelectionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  optionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    minWidth: '48%',
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  optionButtonActive: {
    backgroundColor: '#FF8C42',
    borderColor: '#FF8C42',
  },
  optionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  optionTextActive: {
    color: '#fff',
  },
  noDataText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 8,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#666',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#FF8C42',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  confirmButtonDisabled: {
    backgroundColor: '#ccc',
    elevation: 0,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  // Duration & Time Scroller Styles
  durationLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FF8C42',
    marginBottom: 12,
    textAlign: 'center',
  },
  durationScroller: {
    marginBottom: 16,
  },
  durationButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 60,
    alignItems: 'center',
  },
  durationButtonActive: {
    backgroundColor: '#FF8C42',
    borderColor: '#FF8C42',
  },
  durationButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  durationButtonTextActive: {
    color: '#fff',
  },
  timeScroller: {
    marginBottom: 12,
  },
  timeButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 70,
    alignItems: 'center',
  },
  timeButtonActive: {
    backgroundColor: '#FF8C42',
    borderColor: '#FF8C42',
  },
  timeButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  timeButtonTextActive: {
    color: '#fff',
  },
  helperText: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
    fontStyle: 'italic',
  },
  // Appointments Styles
  appointmentsSummary: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  appointmentsCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  appointmentCard: {
    backgroundColor: '#fff',
    marginHorizontal: 10,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderLeftWidth: 4,
    borderLeftColor: '#FF8C42',
  },
  appointmentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  appointmentIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFE8D0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  appointmentIcon: {
    fontSize: 28,
  },
  appointmentHeaderContent: {
    flex: 1,
  },
  appointmentPetName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  appointmentServiceType: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  statusBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    elevation: 1,
  },
  statusBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  appointmentDetailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  appointmentDetailItem: {
    flex: 1,
  },
  appointmentDetailLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
    fontWeight: '600',
  },
  appointmentDetailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  appointmentServiceDetails: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  appointmentNotes: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    marginTop: 6,
  },
  appointmentFooter: {
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingTop: 12,
  },
  appointmentEmail: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  emptyAppointments: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
  },
  emptyAppointmentsIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyAppointmentsText: {
    fontSize: 18,
    color: '#333',
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyAppointmentsSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  // Health Logs Styles
  healthLogsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  addHealthLogButton: {
    backgroundColor: '#FF8C42',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    elevation: 2,
  },
  addHealthLogButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  healthLogFormContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  formSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#FFE8D0',
  },
  submitButton: {
    backgroundColor: '#FF8C42',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
    elevation: 2,
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
    elevation: 0,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  healthLogsListContainer: {
    paddingHorizontal: 10,
    paddingBottom: 20,
  },
  healthLogCard: {
    backgroundColor: '#fff',
    marginHorizontal: 10,
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderLeftWidth: 4,
    borderLeftColor: '#FF8C42',
  },
  healthLogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: '#FFE8D0',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#FFD0B0',
  },
  healthLogTitleSection: {
    flex: 1,
  },
  healthLogPetName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  healthLogDate: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  healthLogOwner: {
    alignItems: 'flex-end',
  },
  healthLogOwnerLabel: {
    fontSize: 11,
    color: '#999',
    marginBottom: 2,
  },
  healthLogOwnerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  healthLogContent: {
    padding: 16,
  },
  healthLogField: {
    marginBottom: 16,
  },
  healthLogFieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#666',
    marginBottom: 6,
  },
  healthLogFieldValue: {
    fontSize: 14,
    color: '#333',
    lineHeight: 18,
  },
  emptyHealthLogs: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
  },
  emptyHealthLogsIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyHealthLogsText: {
    fontSize: 18,
    color: '#333',
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyHealthLogsSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  healthLogActions: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
  },
  editButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 1,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#FF3B30',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 1,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  downloadButton: {
    flex: 1,
    backgroundColor: '#2196F3',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 1,
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
});