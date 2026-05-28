import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';

export default function AddPet() {
  const router = useRouter();
  const [form, setForm] = useState({
    petType: '',
    breed: '',
    quantity: '',
    petImage: '',
    age: '',
    price: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    // Basic validation
    if (!form.petType || !form.breed || !form.quantity || !form.age || !form.price) {
      Alert.alert('Missing fields', 'Please fill pet type, breed, quantity, age and price.');
      return;
    }

    const payload = {
      petType: form.petType.trim(),
      breed: form.breed.trim(),
      quantity: Number(form.quantity),
      petImage: form.petImage.trim(),
      age: Number(form.age),
      price: Number(form.price),
      description: form.description.trim(),
    };

    if (Number.isNaN(payload.quantity) || Number.isNaN(payload.age) || Number.isNaN(payload.price)) {
      Alert.alert('Invalid numbers', 'Quantity, age and price must be numbers.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('http://10.252.223.207:8080/pets/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || 'Failed to add pet');
      }

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : await res.text();

      Alert.alert('Pet saved', typeof data === 'string' ? data : `Added ${data.breed || ''} ${data.petType || 'pet'}`);
      router.back();
    } catch (err) {
      Alert.alert('Error', err.message || String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Add Pet</Text>

        <Text style={styles.label}>Pet Type</Text>
        <TextInput
          style={styles.input}
          placeholder="Dog"
          value={form.petType}
          onChangeText={(v) => setField('petType', v)}
        />

        <Text style={styles.label}>Breed</Text>
        <TextInput
          style={styles.input}
          placeholder="Labrador"
          value={form.breed}
          onChangeText={(v) => setField('breed', v)}
        />

        <Text style={styles.label}>Quantity</Text>
        <TextInput
          style={styles.input}
          placeholder="5"
          keyboardType="number-pad"
          value={form.quantity}
          onChangeText={(v) => setField('quantity', v)}
        />

        <Text style={styles.label}>Image URL</Text>
        <TextInput
          style={styles.input}
          placeholder="https://..."
          autoCapitalize="none"
          value={form.petImage}
          onChangeText={(v) => setField('petImage', v)}
        />

        <Text style={styles.label}>Age (years)</Text>
        <TextInput
          style={styles.input}
          placeholder="2"
          keyboardType="number-pad"
          value={form.age}
          onChangeText={(v) => setField('age', v)}
        />

        <Text style={styles.label}>Price</Text>
        <TextInput
          style={styles.input}
          placeholder="12000"
          keyboardType="number-pad"
          value={form.price}
          onChangeText={(v) => setField('price', v)}
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
          placeholder="Friendly Labrador puppy"
          multiline
          value={form.description}
          onChangeText={(v) => setField('description', v)}
        />

        <TouchableOpacity style={[styles.button, submitting && { opacity: 0.6 }]} onPress={handleSubmit} disabled={submitting}>
          <Text style={styles.buttonText}>{submitting ? 'Saving...' : 'Save Pet'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    color: '#555',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fafafa',
  },
  button: {
    marginTop: 20,
    backgroundColor: '#FF8C42',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
  },
  secondaryButton: {
    marginTop: 10,
    backgroundColor: '#f0f0f0',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#333',
    fontWeight: '600',
  },
});
