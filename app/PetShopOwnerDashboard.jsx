import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    Image,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { CartService, StorageService } from '../utils/storage';

const { width } = Dimensions.get('window');

export default function PetShopOwnerDashboard() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [userName, setUserName] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
    const [pets, setPets] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [orders, setOrders] = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [ordersError, setOrdersError] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [appointmentsLoading, setAppointmentsLoading] = useState(false);
    const [appointmentsError, setAppointmentsError] = useState(null);



    const carouselImages = [
        { id: 1, image: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=400', title: 'Premium Pet Care' },
        { id: 2, image: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400', title: 'Happy Pets' },
        { id: 3, image: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=400', title: 'Pet Accessories' },
    ];

    const statsData = [
        { id: 1, title: 'Total Pets', value: pets.length.toString(), icon: '🐾', color: '#FFE5E5', change: `${pets.length} pets` },
        { id: 2, title: 'Available', value: pets.filter(p => p.status === 'Available').length.toString(), icon: '✅', color: '#E5F5FF', change: 'In stock' },
        { id: 3, title: 'Out of Stock', value: pets.filter(p => p.status === 'Out of Stock').length.toString(), icon: '⚠️', color: '#FFF5E5', change: 'Need restock' },
        { id: 4, title: 'Total Value', value: `$${pets.reduce((sum, pet) => sum + (parseFloat(pet.price.replace('$', '')) * pet.quantity), 0).toFixed(2)}`, icon: '📈', color: '#E5FFE5', change: 'Inventory value' },
    ];

    useEffect(() => {
        getUserData();
        fetchPets();
        const interval = setInterval(() => {
            setCurrentCarouselIndex((prevIndex) =>
                (prevIndex + 1) % carouselImages.length
            );
        }, 3000);
        return () => clearInterval(interval);
    }, []);

    // Focus effect to refresh pets when tab becomes active
    useEffect(() => {
        if (activeTab === 'products') {
            fetchPets();
        } else if (activeTab === 'orders') {
            fetchOrders();
        } else if (activeTab === 'appointments') {
            fetchAppointments();
        }
    }, [activeTab]);

    const handleLogout = async () => {
        try {
            await AsyncStorage.removeItem('userEmail');
            await AsyncStorage.removeItem('userName');
            router.replace('/');
        } catch (e) {
            console.error('Logout error:', e);
        }
    };

    const getUserData = async () => {
        try {
            const userData = await StorageService.getUserSession();
            if (userData) {
                const name = userData.name || userData.email?.split('@')[0] || 'Shop Owner';
                setUserName(name);
            } else {
                setUserName('Shop Owner');
            }
        } catch (error) {
            console.log('Error fetching user data:', error);
            setUserName('Shop Owner');
        }
    };

    const fetchPets = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await fetch('http://10.252.223.207:8080/pets');
            if (response.ok) {
                const petsData = await response.json();
                console.log('Fetched pets:', petsData);

                // Transform API data to match our UI format
                const transformedPets = petsData.map(pet => ({
                    id: pet.id,
                    name: pet.breed || 'Unknown Breed',
                    petType: pet.petType,
                    breed: pet.breed,
                    price: `$${pet.price?.toFixed(2) || '0.00'}`,
                    age: `${pet.age || 0} ${pet.age === 1 ? 'year' : 'years'} old`,
                    image: pet.petImage || getDefaultPetEmoji(pet.petType),
                    category: pet.petType || 'Pet',
                    status: pet.quantity > 0 ? 'Available' : 'Out of Stock',
                    quantity: pet.quantity || 0,
                    description: pet.description || 'No description available'
                }));

                setPets(transformedPets);
            } else {
                console.error('Failed to fetch pets:', response.status);
                setError(`Server error: ${response.status}`);
            }
        } catch (error) {
            console.error('Error fetching pets:', error);
            setError('Network error. Please check your connection and try again.');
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

    const fetchOrders = async () => {
        try {
            setOrdersLoading(true);
            setOrdersError(null);
            const result = await CartService.getPurchaseHistory();
            if (result.success) {
                console.log('Orders fetched:', result.data);
                setOrders(result.data || []);
            } else {
                setOrdersError(result.error || 'Failed to fetch orders');
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
            setOrdersError('Network error. Please check your connection and try again.');
        } finally {
            setOrdersLoading(false);
        }
    };

    const fetchAppointments = async () => {
        try {
            setAppointmentsLoading(true);
            setAppointmentsError(null);
            console.log('Fetching appointments from http://10.252.223.207:8080/api/appointments');
            const response = await fetch('http://10.252.223.207:8080/api/appointments');
            if (response.ok) {
                const appointmentsData = await response.json();
                console.log('Fetched appointments:', appointmentsData);
                setAppointments(Array.isArray(appointmentsData) ? appointmentsData : []);
            } else {
                console.error('Failed to fetch appointments:', response.status);
                setAppointmentsError(`Server error: ${response.status}`);
            }
        } catch (error) {
            console.error('Error fetching appointments:', error);
            setAppointmentsError('Network error. Please check your connection and try again.');
        } finally {
            setAppointmentsLoading(false);
        }
    };





    const deletePet = async (petId, petName) => {
        Alert.alert(
            'Delete Pet',
            `Are you sure you want to delete ${petName}? This action cannot be undone.`,
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const response = await fetch(`http://10.252.223.207:8080/pets/${petId}`, {
                                method: 'DELETE',
                            });

                            if (response.ok) {
                                // Refresh the pets list after successful deletion
                                fetchPets();
                                console.log('Pet deleted successfully');
                                Alert.alert('Success', `${petName} has been deleted successfully.`);
                            } else {
                                console.error('Failed to delete pet:', response.status);
                                Alert.alert('Error', 'Failed to delete pet. Please try again.');
                            }
                        } catch (error) {
                            console.error('Error deleting pet:', error);
                            Alert.alert('Error', 'Network error. Please check your connection and try again.');
                        }
                    },
                },
            ]
        );
    };

    const editPet = (pet) => {
        // Navigate to edit screen with pet data
        router.push({
            pathname: '/AddPet',
            params: {
                editMode: 'true',
                petId: pet.id,
                petType: pet.petType,
                breed: pet.breed,
                quantity: pet.quantity,
                petImage: pet.image,
                age: pet.age,
                price: pet.price.replace('$', ''),
                description: pet.description
            }
        });
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await getUserData();
        await fetchPets();
        setRefreshing(false);
    };

    const renderDashboard = () => (
        <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
            {/* Welcome Header with Gradient Background */}
            <View style={styles.welcomeSection}>
                <View style={styles.welcomeContent}>
                    <View style={styles.welcomeTextContainer}>
                        <Text style={styles.welcomeText}>Welcome back! 👋</Text>
                        <Text style={styles.userNameText}>{userName}</Text>
                    </View>
                    <View style={styles.headerRight}>
                        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                            <Text style={styles.logoutButtonText}>Logout</Text>
                        </TouchableOpacity>
                    </View>
                </View>
                

            </View>


            {/* Carousel Section */}
            <View style={styles.carouselSection}>
                <ScrollView
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={(event) => {
                        const screenWidth = Dimensions.get('window').width;
                        const index = Math.round(event.nativeEvent.contentOffset.x / (screenWidth - 40));
                        setCurrentCarouselIndex(index);
                    }}
                >
                    {carouselImages.map((item) => (
                        <View key={item.id} style={styles.carouselItem}>
                            <Image source={{ uri: item.image }} style={styles.carouselImage} />
                            <View style={styles.carouselOverlay}>
                                <Text style={styles.carouselTitle}>{item.title}</Text>
                            </View>
                        </View>
                    ))}
                </ScrollView>
                <View style={styles.carouselIndicators}>
                    {carouselImages.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.indicator,
                                index === currentCarouselIndex && styles.activeIndicator
                            ]}
                        />
                    ))}
                </View>
            </View>

            {/* Stats Overview */}
            <View style={styles.statsSection}>
                <Text style={styles.sectionTitle}>Overview</Text>
                <View style={styles.statsGrid}>
                    {statsData.map((stat) => (
                        <View key={stat.id} style={[styles.statCard, { backgroundColor: stat.color }]}>
                            <Text style={styles.statIcon}>{stat.icon}</Text>
                            <Text style={styles.statValue}>{stat.value}</Text>
                            <Text style={styles.statTitle}>{stat.title}</Text>
                            <Text style={styles.statChange}>{stat.change}</Text>
                        </View>
                    ))}
                </View>
            </View>

            {/* Quick Actions */}
            <View style={styles.quickActionsSection}>
                <Text style={styles.sectionTitle}>Quick Actions</Text>
                <View style={styles.quickActionsGrid}>
                    <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/AddPet')}>
                        <Text style={styles.actionIcon}>➕</Text>
                        <Text style={styles.actionText}>Add New Pet</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton}>
                        <Text style={styles.actionIcon}>📊</Text>
                        <Text style={styles.actionText}>View Reports</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton}>
                        <Text style={styles.actionIcon}>👥</Text>
                        <Text style={styles.actionText}>Customers</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton}>
                        <Text style={styles.actionIcon}>⚙️</Text>
                        <Text style={styles.actionText}>Settings</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Recent Activity */}
            <View style={styles.activitySection}>
                <Text style={styles.sectionTitle}>Recent Activity</Text>
                <View style={styles.activityCard}>
                    <Text style={styles.activityItem}>🐕 Golden Retriever added to inventory</Text>
                    <Text style={styles.activityTime}>2 hours ago</Text>
                </View>
                <View style={styles.activityCard}>
                    <Text style={styles.activityItem}>💰 Persian Cat sold for $600</Text>
                    <Text style={styles.activityTime}>5 hours ago</Text>
                </View>
            </View>
        </ScrollView >
    );

    const renderProducts = () => (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Products Header */}
            <View style={styles.productsHeader}>
                <Text style={styles.pageTitle}>My Pets</Text>
                <TouchableOpacity style={styles.addButton} onPress={() => router.push('/AddPet')}>
                    <Text style={styles.addButtonText}>+ Add New Pet</Text>
                </TouchableOpacity>
            </View>

            {/* Filter Tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                <TouchableOpacity style={[styles.filterButton, styles.filterButtonActive]}>
                    <Text style={[styles.filterButtonText, styles.filterButtonTextActive]}>All</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.filterButton}>
                    <Text style={styles.filterButtonText}>Dogs</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.filterButton}>
                    <Text style={styles.filterButtonText}>Cats</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.filterButton}>
                    <Text style={styles.filterButtonText}>Birds</Text>
                </TouchableOpacity>
            </ScrollView>

            {/* Pets Grid */}
            <View style={styles.petsGrid}>
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <Text style={styles.loadingText}>Loading pets...</Text>
                    </View>
                ) : error ? (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorIcon}>⚠️</Text>
                        <Text style={styles.errorText}>Connection Error</Text>
                        <Text style={styles.errorSubtext}>{error}</Text>
                        <TouchableOpacity style={styles.retryButton} onPress={fetchPets}>
                            <Text style={styles.retryButtonText}>Retry</Text>
                        </TouchableOpacity>
                    </View>
                ) : pets.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyIcon}>🐾</Text>
                        <Text style={styles.emptyText}>No pets added yet</Text>
                        <Text style={styles.emptySubtext}>Add your first pet to get started!</Text>
                    </View>
                ) : (
                    pets.map((pet) => (
                        <View key={pet.id} style={styles.petCard}>
                            {/* Enhanced Image Container */}
                            <View style={styles.petImageContainer}>
                                {pet.image.startsWith('http') ? (
                                    <Image
                                        source={{ uri: pet.image }}
                                        style={styles.petRealImage}
                                        resizeMode="contain"
                                    />
                                ) : (
                                    <View style={styles.emojiContainer}>
                                        <Text style={styles.petEmoji}>{pet.image}</Text>
                                    </View>
                                )}

                                {/* Gradient Overlay for better text visibility */}
                                <View style={styles.imageOverlay} />

                                {/* Status Badge */}
                                <View style={[styles.statusBadge, {
                                    backgroundColor: pet.status === 'Available' ? '#4CAF50' : '#FF9800'
                                }]}>
                                    <Text style={styles.statusText}>{pet.status}</Text>
                                </View>

                                {/* Quantity Badge */}
                                <View style={styles.quantityBadge}>
                                    <Text style={styles.quantityText}>Qty: {pet.quantity}</Text>
                                </View>

                                {/* Price Badge on Image */}
                                <View style={styles.priceBadge}>
                                    <Text style={styles.priceBadgeText}>{pet.price}</Text>
                                </View>
                            </View>

                            {/* Enhanced Pet Info */}
                            <View style={styles.petInfo}>
                                <View style={styles.petHeader}>
                                    <Text style={styles.petName} numberOfLines={1}>{pet.breed}</Text>
                                    <View style={styles.petTypeTag}>
                                        <Text style={styles.petTypeText}>{pet.petType}</Text>
                                    </View>
                                </View>

                                <Text style={styles.petAge}>{pet.age}</Text>

                                {pet.description && (
                                    <Text style={styles.petDescription} numberOfLines={2}>
                                        {pet.description}
                                    </Text>
                                )}

                                <View style={styles.petFooter}>
                                    <View style={styles.petActions}>
                                        <TouchableOpacity
                                            style={styles.editButton}
                                            onPress={() => editPet(pet)}
                                        >
                                            <Text style={styles.editButtonText}>✏️ Edit</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={styles.deleteButton}
                                            onPress={() => deletePet(pet.id, pet.breed)}
                                        >
                                            <Text style={styles.deleteButtonText}>🗑️ Delete</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>
                        </View>
                    ))
                )}
            </View>
        </ScrollView>
    );

    const renderOrders = () => (
        <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={ordersLoading} onRefresh={fetchOrders} />}
        >
            <View style={styles.ordersHeader}>
                <Text style={styles.pageTitle}>Orders & Sales</Text>
            </View>

            {ordersLoading ? (
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Loading orders...</Text>
                </View>
            ) : ordersError ? (
                <View style={styles.errorContainer}>
                    <Text style={styles.errorIcon}>⚠️</Text>
                    <Text style={styles.errorText}>Connection Error</Text>
                    <Text style={styles.errorSubtext}>{ordersError}</Text>
                    <TouchableOpacity style={styles.retryButton} onPress={fetchOrders}>
                        <Text style={styles.retryButtonText}>Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : orders.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyIcon}>📋</Text>
                    <Text style={styles.emptyText}>No orders yet</Text>
                    <Text style={styles.emptySubtext}>Orders will appear here once customers make purchases</Text>
                </View>
            ) : (
                <View>
                    <View style={styles.ordersStatsSection}>
                        <View style={[styles.ordersStatCard, { backgroundColor: '#E5FFE5' }]}>
                            <Text style={styles.ordersStatIcon}>📦</Text>
                            <Text style={styles.ordersStatValue}>{orders.length}</Text>
                            <Text style={styles.ordersStatLabel}>Total Orders</Text>
                        </View>
                        <View style={[styles.ordersStatCard, { backgroundColor: '#FFE5E5' }]}>
                            <Text style={styles.ordersStatIcon}>💰</Text>
                            <Text style={styles.ordersStatValue}>
                                ${orders.reduce((sum, order) => sum + (order.totalPrice || order.price), 0).toFixed(2)}
                            </Text>
                            <Text style={styles.ordersStatLabel}>Total Revenue</Text>
                        </View>
                    </View>

                    <View style={styles.ordersList}>
                        {orders.map((order) => (
                            <View key={order.id} style={styles.orderCard}>
                                <View style={styles.orderImageContainer}>
                                    {order.petImage && order.petImage.startsWith('http') ? (
                                        <Image
                                            source={{ uri: order.petImage }}
                                            style={styles.orderImage}
                                            resizeMode="cover"
                                        />
                                    ) : (
                                        <View style={styles.orderEmojiContainer}>
                                            <Text style={styles.orderEmoji}>
                                                {getDefaultPetEmoji(order.petType)}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                <View style={styles.orderInfo}>
                                    <Text style={styles.orderBreed}>{order.breed}</Text>
                                    <View style={styles.orderDetailsRow}>
                                        <Text style={styles.orderType}>{order.petType}</Text>
                                        <Text style={styles.orderAge}>Age: {order.age} years</Text>
                                    </View>
                                    <Text style={styles.orderDescription} numberOfLines={1}>
                                        {order.description}
                                    </Text>
                                    <View style={styles.orderPriceContainer}>
                                        <Text style={styles.orderPrice}>
                                            ${(order.totalPrice || order.price).toFixed(2)}
                                        </Text>
                                        <View style={styles.orderQuantityBadge}>
                                            <Text style={styles.orderQuantityText}>
                                                Qty: {order.quantity || 1}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>
            )}
        </ScrollView>
    );

    const renderAppointments = () => (
        <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={appointmentsLoading} onRefresh={fetchAppointments} />}
        >
            <View style={styles.appointmentsHeader}>
                <Text style={styles.pageTitle}>Service Appointments</Text>
            </View>

            {appointmentsLoading ? (
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Loading appointments...</Text>
                </View>
            ) : appointmentsError ? (
                <View style={styles.errorContainer}>
                    <Text style={styles.errorIcon}>⚠️</Text>
                    <Text style={styles.errorText}>Connection Error</Text>
                    <Text style={styles.errorSubtext}>{appointmentsError}</Text>
                    <TouchableOpacity style={styles.retryButton} onPress={fetchAppointments}>
                        <Text style={styles.retryButtonText}>Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : appointments.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyIcon}>📅</Text>
                    <Text style={styles.emptyText}>No appointments booked</Text>
                    <Text style={styles.emptySubtext}>Service appointments will appear here once customers book them</Text>
                </View>
            ) : (
                <View>
                    <View style={styles.appointmentsStatsSection}>
                        <View style={[styles.appointmentsStatCard, { backgroundColor: '#E5FFE5' }]}>
                            <Text style={styles.appointmentsStatIcon}>📅</Text>
                            <Text style={styles.appointmentsStatValue}>{appointments.length}</Text>
                            <Text style={styles.appointmentsStatLabel}>Total Bookings</Text>
                        </View>
                        <View style={[styles.appointmentsStatCard, { backgroundColor: '#E5F5FF' }]}>
                            <Text style={styles.appointmentsStatIcon}>✂️</Text>
                            <Text style={styles.appointmentsStatValue}>
                                {appointments.filter(apt => apt.serviceType === 'GROOMING').length}
                            </Text>
                            <Text style={styles.appointmentsStatLabel}>Grooming</Text>
                        </View>
                    </View>

                    <View style={styles.appointmentsList}>
                        {appointments.map((appointment) => (
                            <View key={appointment.id} style={styles.appointmentCard}>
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
                    </View>
                </View>
            )}
        </ScrollView>
    );



    return (
        <View style={styles.container}>
            {/* Content Area */}
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'products' && renderProducts()}
            {activeTab === 'orders' && renderOrders()}
            {activeTab === 'appointments' && renderAppointments()}


            {/* Bottom Navigation */}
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
                    onPress={() => setActiveTab('products')}
                    activeOpacity={0.7}
                >
                    <Text style={[styles.navIcon, activeTab === 'products' && styles.navIconActive]}>🐾</Text>
                    <Text style={[styles.navLabel, activeTab === 'products' && styles.navLabelActive]}>
                        Pets
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.navItem}
                    onPress={() => setActiveTab('orders')}
                    activeOpacity={0.7}
                >
                    <Text style={[styles.navIcon, activeTab === 'orders' && styles.navIconActive]}>📋</Text>
                    <Text style={[styles.navLabel, activeTab === 'orders' && styles.navLabelActive]}>
                        Orders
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
    // Welcome Section Styles
    welcomeSection: {
        background: 'linear-gradient(135deg, #FF8C42 0%, #FF6B35 100%)',
        backgroundColor: '#FF8C42',
        paddingTop: 20,
        paddingBottom: 30,
        paddingHorizontal: 20,
    },
    welcomeContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    welcomeTextContainer: {
        flex: 1,
    },
    welcomeText: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: 4,
    },
    userNameText: {
        fontSize: 24,
        fontWeight: '700',
        color: '#fff',
        textTransform: 'capitalize',
        marginBottom: 4,
    },
    welcomeSubtext: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
    },
    notificationButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    notificationIcon: {
        fontSize: 20,
        color: '#fff',
    },
    notificationBadge: {
        position: 'absolute',
        top: -2,
        right: -2,
        backgroundColor: '#FF3B30',
        width: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
    },
    // Carousel Styles
    carouselSection: {
        marginTop: 20,
        marginHorizontal: 20,
    },
    carouselItem: {
        width: Dimensions.get('window').width - 40,
        height: 180,
        borderRadius: 16,
        overflow: 'hidden',
        position: 'relative',
    },
    carouselImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    carouselOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0,0,0,0.4)',
        padding: 16,
    },
    carouselTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    carouselIndicators: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 12,
    },
    indicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#ddd',
        marginHorizontal: 4,
    },
    activeIndicator: {
        backgroundColor: '#FF8C42',
        width: 24,
    },
    // Stats Section
    statsSection: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#333',
        marginBottom: 16,
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    statCard: {
        width: (Dimensions.get('window').width - 60) / 2,
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
    },
    statIcon: {
        fontSize: 28,
        marginBottom: 8,
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    statTitle: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
        textAlign: 'center',
    },
    statChange: {
        fontSize: 11,
        fontWeight: '600',
        color: '#4CAF50',
    },
    // Quick Actions
    quickActionsSection: {
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    quickActionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    actionButton: {
        width: (Dimensions.get('window').width - 60) / 2,
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 16,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    actionIcon: {
        fontSize: 24,
        marginBottom: 8,
    },
    actionText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#333',
        textAlign: 'center',
    },
    // Activity Section
    activitySection: {
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    activityCard: {
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        marginBottom: 8,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    activityItem: {
        fontSize: 14,
        color: '#333',
        marginBottom: 4,
    },
    activityTime: {
        fontSize: 12,
        color: '#999',
    },
    // Products Section
    productsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        marginBottom: 20,
        backgroundColor: '#f8f9fa',
    },
    pageTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#333',
    },
    addButton: {
        backgroundColor: '#FF8C42',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 8,
    },
    addButtonText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
    },
    filterScroll: {
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    filterButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: '#f5f5f5',
        marginRight: 10,
    },
    filterButtonActive: {
        backgroundColor: '#FF8C42',
    },
    filterButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#666',
    },
    filterButtonTextActive: {
        color: '#fff',
    },
    petsGrid: {
        paddingHorizontal: 10,
    },
    petCard: {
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
    petImageContainer: {
        height: 220,
        backgroundColor: '#f8f9fa',
        position: 'relative',
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
    },
    petRealImage: {
        width: '100%',
        height: '100%',
        backgroundColor: '#f0f0f0',
    },
    emojiContainer: {
        width: '100%',
        height: '100%',
        backgroundColor: 'linear-gradient(135deg, #FF8C42 0%, #FF6B35 100%)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    petEmoji: {
        fontSize: 64,
    },
    imageOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 60,
        background: 'linear-gradient(transparent, rgba(0,0,0,0.3))',
    },
    statusBadge: {
        position: 'absolute',
        top: 12,
        right: 12,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    statusText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '700',
    },
    quantityBadge: {
        position: 'absolute',
        bottom: 12,
        left: 12,
        backgroundColor: 'rgba(0,0,0,0.8)',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
        elevation: 2,
    },
    quantityText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '600',
    },
    priceBadge: {
        position: 'absolute',
        bottom: 12,
        right: 12,
        backgroundColor: '#FF8C42',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 16,
        elevation: 3,
        shadowColor: '#FF8C42',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    priceBadgeText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
    },
    petInfo: {
        padding: 20,
    },
    petHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    petName: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        flex: 1,
        marginRight: 8,
    },
    petTypeTag: {
        backgroundColor: '#F0F0F0',
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 12,
    },
    petTypeText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#666',
        textTransform: 'uppercase',
    },
    petAge: {
        fontSize: 14,
        color: '#666',
        marginBottom: 8,
        fontWeight: '500',
    },
    petDescription: {
        fontSize: 13,
        color: '#666',
        marginBottom: 16,
        lineHeight: 18,
    },
    petFooter: {
        marginTop: 8,
    },
    petActions: {
        flexDirection: 'row',
        gap: 12,
    },
    editButton: {
        flex: 1,
        backgroundColor: '#FF8C42',
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#FF8C42',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    editButtonText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
    },
    deleteButton: {
        flex: 1,
        backgroundColor: '#FF3B30',
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#FF3B30',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    deleteButtonText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
    },
    // Loading and Empty States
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
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    errorIcon: {
        fontSize: 64,
        marginBottom: 16,
    },
    errorText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FF3B30',
        marginBottom: 8,
    },
    errorSubtext: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        marginBottom: 20,
    },
    retryButton: {
        backgroundColor: '#FF8C42',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
    },
    retryButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    // Orders Section
    orderCard: {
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
    orderImageContainer: {
        width: 100,
        height: 100,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    orderImage: {
        width: '100%',
        height: '100%',
    },
    orderEmojiContainer: {
        width: '100%',
        height: '100%',
        backgroundColor: '#FF8C42',
        justifyContent: 'center',
        alignItems: 'center',
    },
    orderEmoji: {
        fontSize: 40,
    },
    orderInfo: {
        flex: 1,
        padding: 12,
        justifyContent: 'space-between',
    },
    orderBreed: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    orderDetailsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    orderType: {
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
    },
    orderAge: {
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
    },
    orderDescription: {
        fontSize: 11,
        color: '#999',
        marginBottom: 8,
    },
    orderPriceContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    orderPrice: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FF8C42',
    },
    orderQuantityBadge: {
        backgroundColor: '#F0F0F0',
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 6,
    },
    orderQuantityText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#333',
    },
    ordersStatsSection: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingTop: 20,
        gap: 12,
    },
    ordersStatCard: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    ordersStatIcon: {
        fontSize: 24,
        marginBottom: 8,
    },
    ordersStatValue: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    ordersStatLabel: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
    },
    ordersList: {
        paddingHorizontal: 10,
        paddingTop: 20,
    },
    ordersHeader: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 10,
        backgroundColor: '#f8f9fa',
    },
    // Navigation
    navbar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        backgroundColor: '#fff',
        paddingVertical: 10,
        paddingBottom: 10,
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
    // Appointments Styles
    appointmentsHeader: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 10,
        backgroundColor: '#f8f9fa',
    },
    appointmentsStatsSection: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingTop: 20,
        gap: 12,
    },
    appointmentsStatCard: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    appointmentsStatIcon: {
        fontSize: 24,
        marginBottom: 8,
    },
    appointmentsStatValue: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    appointmentsStatLabel: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
    },
    appointmentsList: {
        paddingHorizontal: 10,
        paddingTop: 20,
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

    formSectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginBottom: 16,
    },
    formGroup: {
        marginBottom: 16,
    },
    formLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    formInput: {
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
        minHeight: 80,
        textAlignVertical: 'top',
    },
    submitButton: {
        backgroundColor: '#FF8C42',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 8,
        elevation: 3,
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

});