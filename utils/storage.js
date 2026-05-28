import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://192.168.0.107:8080';

export const StorageService = {
  // Store user session data
  setUserSession: async (userData) => {
    try {
      const jsonValue = JSON.stringify(userData);
      await AsyncStorage.setItem('userSession', jsonValue);
      return true;
    } catch (error) {
      console.error('Error storing user session:', error);
      return false;
    }
  },

  // Get user session data
  getUserSession: async () => {
    try {
      const jsonValue = await AsyncStorage.getItem('userSession');
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      console.error('Error retrieving user session:', error);
      return null;
    }
  },

  // Clear user session
  clearUserSession: async () => {
    try {
      await AsyncStorage.removeItem('userSession');
      return true;
    } catch (error) {
      console.error('Error clearing user session:', error);
      return false;
    }
  }
};

// Cart Service for backend integration
export const CartService = {
  // Add item to cart
  addToCart: async (petId, quantity = 1) => {
    try {
      const response = await fetch(`${API_BASE_URL}/cart/add/${petId}?quantity=${quantity}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Item added to cart:', data);
        return { success: true, data };
      } else {
        console.error('Failed to add to cart:', response.status);
        return { success: false, error: 'Failed to add to cart' };
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      return { success: false, error: error.message };
    }
  },

  // Get all cart items
  getCartItems: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/cart`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Cart items fetched:', data);
        return { success: true, data };
      } else {
        console.error('Failed to fetch cart:', response.status);
        return { success: false, error: 'Failed to fetch cart items' };
      }
    } catch (error) {
      console.error('Error fetching cart:', error);
      return { success: false, error: error.message };
    }
  },

  // Remove item from cart
  removeFromCart: async (petId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/cart/${petId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        console.log('Item removed from cart');
        return { success: true };
      } else {
        console.error('Failed to remove from cart:', response.status);
        return { success: false, error: 'Failed to remove from cart' };
      }
    } catch (error) {
      console.error('Error removing from cart:', error);
      return { success: false, error: error.message };
    }
  },

  // Clear entire cart
  clearCart: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/cart/clear`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        console.log('Cart cleared');
        return { success: true };
      } else {
        console.error('Failed to clear cart:', response.status);
        return { success: false, error: 'Failed to clear cart' };
      }
    } catch (error) {
      console.error('Error clearing cart:', error);
      return { success: false, error: error.message };
    }
  },

  // Checkout
  checkout: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/buy/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Checkout successful:', data);
        return { success: true, data };
      } else {
        console.error('Checkout failed:', response.status);
        return { success: false, error: 'Checkout failed' };
      }
    } catch (error) {
      console.error('Error during checkout:', error);
      return { success: false, error: error.message };
    }
  },

  // Get purchase history
  getPurchaseHistory: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/buy`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Purchase history fetched:', data);
        return { success: true, data };
      } else {
        console.error('Failed to fetch purchase history:', response.status);
        return { success: false, error: 'Failed to fetch purchase history' };
      }
    } catch (error) {
      console.error('Error fetching purchase history:', error);
      return { success: false, error: error.message };
    }
  },
};