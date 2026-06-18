// ============================================================
// MBOFUNG SALON APP - WITH AI HAIRSTYLE RECOMMENDER (FIXED)
// ============================================================
// COMPLETE CLEAN CODE - Copy & Paste into VS Code
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// Firebase imports
import { database, auth } from './firebaseConfig';
import {
  ref,
  push,
  onValue,
  update,
  remove,
} from 'firebase/database';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';


import {
  initiateMTNPayment,
  initiateOrangePayment,
  calculateCommission,
} from './paymentService';

/*import {
  requestNotificationPermission,
  getFCMTokenAndSave,
} from './notificationService';
import { sendPaymentNotification } from './notificationService';
import { sendMessageNotification } from './notificationService';*/
import MapView, { Marker } from 'react-native-maps';
// ============================================================
// NAVIGATION SETUP
// ============================================================
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// ============================================================
// MAIN APP COMPONENT
// ============================================================
export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    setCurrentUser(user);
    setLoading(false);

    // Request notification permission when user logs in
    if (user) {
      //requestNotificationPermission();
      getFCMTokenAndSave();
    }
  });

  return unsubscribe;
}, []);
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4a90e2" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // Show login screens if not authenticated
  if (!currentUser) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Landing" component={LandingScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  // Show main app with tabs if authenticated
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: true,
          tabBarActiveTintColor: '#4a90e2',
          tabBarInactiveTintColor: '#a8b8d8',
          tabBarStyle: styles.tabBar,
          headerStyle: styles.header,
          headerTintColor: '#e8eef5',
          headerTitleStyle: styles.headerTitle,
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            title: 'Salons',
            tabBarLabel: 'Salons',
            tabBarIcon: ({ color }) => (
              <Text style={{ fontSize: 20, color }}>🏠</Text>
            ),
          }}
        />
        <Tab.Screen
          name="AI"
          component={AIHairstyleScreen}
          options={{
            title: 'AI Hairstyle',
            tabBarLabel: 'AI',
            tabBarIcon: ({ color }) => (
              <Text style={{ fontSize: 20, color }}>🤖</Text>
            ),
          }}
        />
        <Tab.Screen
          name="Bookings"
          component={BookingsScreen}
          options={{
            title: 'My Bookings',
            tabBarLabel: 'Bookings',
            tabBarIcon: ({ color }) => (
              <Text style={{ fontSize: 20, color }}>📅</Text>
            ),
          }}
        />
        <Tab.Screen
          name="Messages"
          component={MessagesScreen}
          options={{
            title: 'Messages',
            tabBarLabel: 'Messages',
            tabBarIcon: ({ color }) => (
              <Text style={{ fontSize: 20, color }}>💬</Text>
            ),
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            title: 'Profile',
            tabBarLabel: 'Profile',
            tabBarIcon: ({ color }) => (
              <Text style={{ fontSize: 20, color }}>👤</Text>
            ),
          }}
        />
      <Tab.Screen
  name="SalonManager"
  component={SalonManagerScreen}
  options={{
    title: 'Salon Manager',
    tabBarLabel: 'Manager',
    tabBarIcon: ({ color }) => (
      <Text style={{ fontSize: 20, color }}>🏪</Text>
    ),
  }}
/>

        <Tab.Screen
  name="Payment"
  component={PaymentScreen}
  options={{
    title: 'Payment',
    tabBarLabel: 'Payment',
    tabBarIcon: ({ color }) => (
      <Text style={{ fontSize: 20, color }}>💳</Text>
    ),
  }}
  
/>

<Tab.Screen
  name="Reviews"
  component={ReviewsScreen}
  options={{
    title: 'Reviews',
    tabBarLabel: 'Reviews',
    tabBarIcon: ({ color }) => (
      <Text style={{ fontSize: 20, color }}>⭐</Text>
    ),
  }}
/>
<Tab.Screen
  name="Maps"
  component={MapsScreen}
  options={{
    title: 'Maps',
    tabBarLabel: 'Maps',
    tabBarIcon: ({ color }) => (
      <Text style={{ fontSize: 20, color }}>🗺️</Text>
    ),
  }}
/>

      </Tab.Navigator>
    </NavigationContainer>
  );
}

// ============================================================
// AI HAIRSTYLE RECOMMENDER SCREEN
// ============================================================
function AIHairstyleScreen() {
  const [profession, setProfession] = useState('');
  const [hairType, setHairType] = useState('');
  const [faceShape, setFaceShape] = useState('');
  const [stylePreference, setStylePreference] = useState('');
  const [recommendations, setRecommendations] = useState(null);
  const [savedRecommendations, setSavedRecommendations] = useState([]);
  const [step, setStep] = useState(1); // 1 = questions, 2 = results

  // Fetch saved recommendations from Firebase
  useEffect(() => {
    if (!auth.currentUser) return;

    const recsRef = ref(
      database,
      `users/${auth.currentUser.uid}/hairstyleRecommendations`
    );

    const unsubscribe = onValue(
      recsRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const recsList = Object.keys(data).map((key) => ({
            id: key,
            ...data[key],
          }));
          setSavedRecommendations(recsList);
        }
      },
      (error) => {
        console.log('Error:', error);
      }
    );

    return unsubscribe;
  }, []);

  // Generate Recommendations Function
  const generateRecommendations = () => {
    // Validate all fields are filled
    if (!profession || !hairType || !faceShape || !stylePreference) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    // Initialize recommendations array
    let hairstyles = [];

    // Rule 1: Professional Hairstyles
    if (profession === 'lawyer' || profession === 'doctor' || profession === 'executive') {
      hairstyles.push(
        {
          name: 'Classic Bob',
          description: 'Professional, neat, timeless',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Perfect for corporate environments',
        },
        {
          name: 'Sleek Ponytail',
          description: 'Elegant and professional',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Shows confidence and sophistication',
        },
        {
          name: 'Side Swept Bangs',
          description: 'Modern professional look',
          rating: '⭐⭐⭐⭐',
          whyGood: 'Adds personality while staying formal',
        }
      );
    }

    if (profession === 'artist' || profession === 'designer' || profession === 'musician') {
      hairstyles.push(
        {
          name: 'Textured Lob',
          description: 'Trendy, creative, artistic',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Shows creativity and individuality',
        },
        {
          name: 'Messy Bun',
          description: 'Effortlessly creative',
          rating: '⭐⭐⭐⭐',
          whyGood: 'Perfect for artistic personalities',
        }
      );
    }

    if (profession === 'teacher' || profession === 'educator') {
      hairstyles.push(
        {
          name: 'Neat Pixie Cut',
          description: 'Clean, approachable, easy to maintain',
          rating: '⭐⭐⭐⭐',
          whyGood: 'Approachable for students',
        },
        {
          name: 'Half-Up Half-Down',
          description: 'Neat yet approachable',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Shows professionalism and warmth',
        }
      );
    }

    if (profession === 'developer' || profession === 'engineer' || profession === 'startup') {
      hairstyles.push(
        {
          name: 'Undercut',
          description: 'Modern, edgy, tech-forward',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Perfect for tech industry',
        },
        {
          name: 'Textured Crop',
          description: 'Cool and contemporary',
          rating: '⭐⭐⭐⭐',
          whyGood: 'Shows modern thinking',
        }
      );
    }

    // Rule 2: Hair Type Adjustments
    if (hairType === 'curly') {
      hairstyles.push(
        {
          name: 'Natural Curls Enhanced',
          description: 'Embrace your natural texture',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Low maintenance, beautiful results',
        }
      );
    }

    if (hairType === 'straight') {
      hairstyles.push(
        {
          name: 'Sleek and Shiny',
          description: 'Emphasize smoothness',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Perfect for straight hair',
        }
      );
    }

    if (hairType === 'wavy') {
      hairstyles.push(
        {
          name: 'Beach Waves',
          description: 'Natural wavy texture enhanced',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Enhances natural waves',
        }
      );
    }

    // Rule 3: Face Shape Adjustments
    if (faceShape === 'round') {
      hairstyles.push(
        {
          name: 'Styles with Height',
          description: 'Creates face length',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Elongates round faces',
        }
      );
    }

    if (faceShape === 'oval') {
      hairstyles.push(
        {
          name: 'Any Style Works!',
          description: 'Versatile face shape',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Oval faces suit most styles',
        }
      );
    }

    if (faceShape === 'square') {
      hairstyles.push(
        {
          name: 'Soft Layers',
          description: 'Softens angular features',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Balances square jawline',
        }
      );
    }

    // Rule 4: Style Preference
    if (stylePreference === 'bold') {
      hairstyles.push(
        {
          name: 'Bold Color with Cut',
          description: 'Make a statement',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Express your personality',
        }
      );
    }

    if (stylePreference === 'trendy') {
      hairstyles.push(
        {
          name: 'Current Season Trend',
          description: 'What celebrities are wearing',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Always on-trend',
        }
      );
    }

    if (stylePreference === 'conservative') {
      hairstyles.push(
        {
          name: 'Timeless Classic',
          description: 'Never goes out of style',
          rating: '⭐⭐⭐⭐⭐',
          whyGood: 'Professional and lasting',
        }
      );
    }

    // Remove duplicates and limit to top 6
    const uniqueStyles = Array.from(
      new Map(hairstyles.map((item) => [item.name, item])).values()
    ).slice(0, 6);

    // Create recommendation result
    const result = {
      timestamp: new Date().toISOString(),
      profession,
      hairType,
      faceShape,
      stylePreference,
      hairstyles: uniqueStyles,
      summary: `Based on your profile (${profession} professional with ${hairType} hair and ${faceShape} face shape), these styles would suit you best!`,
    };

    setRecommendations(result);
    setStep(2); // Show results
  };

  // Save recommendations to Firebase
  const saveRecommendations = async () => {
    if (!recommendations || !auth.currentUser) return;

    try {
      const userId = auth.currentUser.uid;
      const recsRef = ref(
        database,
        `users/${userId}/hairstyleRecommendations`
      );

      await push(recsRef, {
        ...recommendations,
        savedAt: new Date().toISOString(),
      });

      Alert.alert('Success', 'Recommendations saved!');
    } catch (err) {
      Alert.alert('Error', 'Failed to save recommendations');
      console.log(err);
    }
  };

  // Render Question Form
  if (step === 1) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.content}>
          <View style={styles.aiHeader}>
            <Text style={styles.aiTitle}>🤖 AI Hairstyle Recommender</Text>
            <Text style={styles.aiSubtitle}>
              Answer questions to get personalized recommendations!
            </Text>
          </View>

          {/* Profession Question */}
          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>What's your profession?</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={profession}
                onValueChange={(itemValue) => setProfession(itemValue)}
                style={styles.picker}
              >
                <Picker.Item label="Select profession" value="" />
                <Picker.Item label="Lawyer" value="lawyer" />
                <Picker.Item label="Doctor" value="doctor" />
                <Picker.Item label="Executive" value="executive" />
                <Picker.Item label="Teacher" value="teacher" />
                <Picker.Item label="Developer" value="developer" />
                <Picker.Item label="Artist" value="artist" />
              </Picker>
            </View>
          </View>

          {/* Hair Type Question */}
          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Hair type?</Text>
            <View style={styles.optionsRow}>
              {['Straight', 'Wavy', 'Curly'].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.optionButton,
                    hairType === type.toLowerCase() && styles.optionButtonActive,
                  ]}
                  onPress={() => setHairType(type.toLowerCase())}
                >
                  <Text
                    style={[
                      styles.optionButtonText,
                      hairType === type.toLowerCase() &&
                        styles.optionButtonTextActive,
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Face Shape Question */}
          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Face shape?</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={faceShape}
                onValueChange={(itemValue) => setFaceShape(itemValue)}
                style={styles.picker}
              >
                <Picker.Item label="Select face shape" value="" />
                <Picker.Item label="Round" value="round" />
                <Picker.Item label="Oval" value="oval" />
                <Picker.Item label="Square" value="square" />
              </Picker>
            </View>
          </View>

          {/* Style Preference Question */}
          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Style preference?</Text>
            <View style={styles.optionsRow}>
              {['Conservative', 'Trendy', 'Bold'].map((pref) => (
                <TouchableOpacity
                  key={pref}
                  style={[
                    styles.optionButton,
                    stylePreference === pref.toLowerCase() &&
                      styles.optionButtonActive,
                  ]}
                  onPress={() => setStylePreference(pref.toLowerCase())}
                >
                  <Text
                    style={[
                      styles.optionButtonText,
                      stylePreference === pref.toLowerCase() &&
                        styles.optionButtonTextActive,
                    ]}
                  >
                    {pref}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Get Recommendations Button */}
          <TouchableOpacity
            style={styles.generateButton}
            onPress={generateRecommendations}
          >
            <Text style={styles.generateButtonText}>✨ Get Recommendations</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // Render Results Screen
  if (step === 2 && recommendations) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.content}>
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>Your Recommendations!</Text>
            <Text style={styles.resultsSummary}>{recommendations.summary}</Text>
          </View>

          {/* Hairstyle Recommendations */}
          <Text style={styles.recommendationsTitle}>Top Hairstyles</Text>

          {recommendations.hairstyles.map((style, idx) => (
            <View key={idx} style={styles.hairstyleCard}>
              <View style={styles.hairstyleHeader}>
                <Text style={styles.hairstyleName}>{style.name}</Text>
                <Text style={styles.hairstyleRating}>{style.rating}</Text>
              </View>
              <Text style={styles.hairstyleDesc}>{style.description}</Text>
              <View style={styles.hairstyleReasonBox}>
                <Text style={styles.reasonLabel}>Why this suits you:</Text>
                <Text style={styles.reasonText}>{style.whyGood}</Text>
              </View>
            </View>
          ))}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.saveButton]}
              onPress={saveRecommendations}
            >
              <Text style={styles.saveButtonText}>💾 Save</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.backButton]}
              onPress={() => {
                setStep(1);
                setProfession('');
                setHairType('');
                setFaceShape('');
                setStylePreference('');
                setRecommendations(null);
              }}
            >
              <Text style={styles.backButtonText}>← New</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  return null;
}

// ============================================================
// LANDING SCREEN
// ============================================================
function LandingScreen({ navigation }) {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.heroSection}>
        <Text style={styles.heroTitle}>One stop shop</Text>
        <Text style={styles.heroSubtitle}>...for your salon</Text>
      </View>
      <View style={styles.featuresSection}>
      <View style={styles.heroImagePlaceholder}>
</View>

<Text style={styles.whyTitle}>Why Snapcuts?</Text>

        <View style={styles.featureCard}>
          <Text style={styles.featureIcon}>🤖</Text>
          <Text style={styles.featureTitle}>AI Hairstyle Recommender</Text>
          <Text style={styles.featureDesc}>
            Smart AI suggests hairstyles based on your profession
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureIcon}>📅</Text>
          <Text style={styles.featureTitle}>Appointment Booking</Text>
          <Text style={styles.featureDesc}>
            Easy online booking with instant confirmation
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureIcon}>👥</Text>
          <Text style={styles.featureTitle}>Chat with Salons</Text>
          <Text style={styles.featureDesc}>
            Direct communication with salon staff
          </Text>
        </View>
      </View>

      <View style={styles.ctaSection}>
        <TouchableOpacity
          style={styles.buttonPrimary}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.buttonText}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.buttonSecondary}
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={styles.buttonTextSecondary}>Create Account</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ============================================================
// LOGIN SCREEN
// ============================================================
function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError(err.message);
    }

    setLoading(false);
  };

  return (
    <View style={styles.authContainer}>
      <Text style={styles.authTitle}>Login</Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#a8b8d8"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#a8b8d8"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={true}
      />

      <TouchableOpacity
        style={[styles.buttonPrimary, loading && styles.buttonDisabled]}
        onPress={handleLogin}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Logging in...' : 'Login'}
        </Text>
      </TouchableOpacity>

      <View style={styles.authFooter}>
        <Text style={styles.authText}>Don't have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
          <Text style={styles.authLink}>Sign Up</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============================================================
// SIGNUP SCREEN
// ============================================================
function SignupScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignup = async () => {
    if (!email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const userId = userCredential.user.uid;
      const userRef = ref(database, `users/${userId}`);
      await update(userRef, {
        email: email,
        createdAt: new Date().toISOString(),
        name: email.split('@')[0],
      });
    } catch (err) {
      setError(err.message);
    }

    setLoading(false);
  };

  return (
    <View style={styles.authContainer}>
      <Text style={styles.authTitle}>Create Account</Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#a8b8d8"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Password (min 6 characters)"
        placeholderTextColor="#a8b8d8"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={true}
      />

      <TextInput
        style={styles.input}
        placeholder="Confirm Password"
        placeholderTextColor="#a8b8d8"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry={true}
      />

      <TouchableOpacity
        style={[styles.buttonPrimary, loading && styles.buttonDisabled]}
        onPress={handleSignup}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Creating Account...' : 'Sign Up'}
        </Text>
      </TouchableOpacity>

      <View style={styles.authFooter}>
        <Text style={styles.authText}>Already have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.authLink}>Login</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============================================================
// HOME SCREEN (Salons)
// ============================================================
function HomeScreen({ navigation }) {
  const [salons, setSalons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSalons(SAMPLE_SALONS);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4a90e2" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.pageTitle}>Available Salons</Text>

        {salons.map((salon) => (
          <TouchableOpacity
            key={salon.id}
            style={styles.salonCard}
            onPress={() =>
              navigation.navigate('Bookings', { selectedSalon: salon })
            }
          >
            <Image
              source={{ uri: salon.image }}
              style={styles.salonImage}
              resizeMode="cover"
            />
            <View style={styles.salonCardContent}>
              <Text style={styles.salonName}>{salon.name}</Text>
              <Text style={styles.salonLocation}>📍 {salon.location}</Text>
              <Text style={styles.salonRating}>⭐ {salon.rating}</Text>

              <View style={styles.servicesRow}>
                {salon.services &&
                  salon.services.slice(0, 2).map((service, idx) => (
                    <Text key={idx} style={styles.serviceBadge}>
                      {service}
                    </Text>
                  ))}
              </View>

              <TouchableOpacity
                style={styles.viewButton}
                onPress={() =>
                  navigation.navigate('Bookings', { selectedSalon: salon })
                }
              >
                <Text style={styles.viewButtonText}>View & Book</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}
// ============================================================
// BOOKINGS SCREEN
// ============================================================
import { sendBookingNotification } from './notificationService';
function BookingsScreen({ route, navigation }) {
  const selectedSalon = route?.params?.selectedSalon;

  const [userBookings, setUserBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState('Monday');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    const bookingsRef = ref(database, `users/${auth.currentUser.uid}/bookings`);

    const unsubscribe = onValue(
      bookingsRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const bookingsList = Object.keys(data).map((key) => ({
            id: key,
            ...data[key],
          }));
          setUserBookings(bookingsList);
        }
        setLoading(false);
      },
      (error) => {
        console.log('Error:', error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

 const handleBookAppointment = async (time) => {
  if (!selectedSalon) return;

  try {
    const userId = auth.currentUser.uid;
    const bookingsRef = ref(database, `users/${userId}/bookings`);

    await push(bookingsRef, {
      salonId: selectedSalon.id,
      salonName: selectedSalon.name,
      date: selectedDate,
      time: time,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
    });

    // 🔔 SEND BOOKING NOTIFICATION
   // await sendBookingNotification(selectedSalon.name, selectedDate, time);

    Alert.alert('Success', 'Appointment booked successfully!');
  } catch (err) {
    Alert.alert('Error', 'Failed to book appointment');
    console.log(err);
  }
};
  if (selectedSalon) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.content}>
          <Image
            source={{
              uri: selectedSalon.image ||
                'https://via.placeholder.com/300x200',
            }}
            style={styles.largeImage}
          />

          <View style={styles.detailCard}>
            <Text style={styles.detailTitle}>{selectedSalon.name}</Text>
            <Text style={styles.detailText}>
              📍 {selectedSalon.location}
            </Text>
            <Text style={styles.detailText}>⭐ {selectedSalon.rating}</Text>
            <Text style={styles.detailText}>
              {selectedSalon.description}
            </Text>

            <Text style={styles.subTitle}>Services</Text>
            {selectedSalon.services?.map((service, idx) => (
              <Text key={idx} style={styles.serviceItem}>
                • {service}
              </Text>
            ))}

            <Text style={styles.subTitle}>Select Date</Text>
            <View style={styles.dateSelector}>
              {Object.keys(selectedSalon.availability || {}).map((day) => (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.dateButton,
                    selectedDate === day && styles.dateButtonActive,
                  ]}
                  onPress={() => setSelectedDate(day)}
                >
                  <Text
                    style={[
                      styles.dateButtonText,
                      selectedDate === day &&
                        styles.dateButtonTextActive,
                    ]}
                  >
                    {day}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.subTitle}>Select Time</Text>
            <View style={styles.timeSlotsGrid}>
              {selectedSalon.availability?.[selectedDate]?.map(
                (time, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.timeSlot}
                    onPress={() => handleBookAppointment(time)}
                  >
                    <Text style={styles.timeSlotText}>{time}</Text>
                  </TouchableOpacity>
                )
              )}
            </View>

            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.backButtonText}>← Back to Salons</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.pageTitle}>My Bookings</Text>

        {loading ? (
          <ActivityIndicator size="large" color="#4a90e2" />
        ) : userBookings.length > 0 ? (
          userBookings.map((booking) => (
            <View key={booking.id} style={styles.bookingCard}>
              <Text style={styles.bookingTitle}>{booking.salonName}</Text>
              <Text style={styles.bookingText}>
                📅 {booking.date} at {booking.time}
              </Text>
              <Text style={styles.bookingStatus}>{booking.status}</Text>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              No bookings yet. Go to Salons tab to book!
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

// ============================================================
// MESSAGES SCREEN
// ============================================================
function MessagesScreen() {
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    const messagesRef = ref(database, `users/${auth.currentUser.uid}/messages`);

    const unsubscribe = onValue(
      messagesRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const messagesList = Object.keys(data).map((key) => ({
            id: key,
            ...data[key],
          }));
          setMessages(messagesList.sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
          ));
        }
        setLoading(false);
      },
      (error) => {
        console.log('Error:', error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

const handleSendMessage = async () => {
  if (!messageText.trim()) return;

  try {
    const userId = auth.currentUser.uid;
    const messagesRef = ref(database, `users/${userId}/messages`);

    await push(messagesRef, {
      text: messageText,
      timestamp: new Date().toISOString(),
      from: 'user',
    });

    // 🔔 SEND MESSAGE NOTIFICATION
    //await sendMessageNotification('Your Salon', messageText);

    setMessageText('');
  } catch (err) {
    Alert.alert('Error', 'Failed to send message');
    console.log(err);
  }
};

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#4a90e2" />
      ) : messages.length > 0 ? (
        <>
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.messageItem}>
                <Text style={styles.messageSender}>From Salon</Text>
                <Text style={styles.messageText}>{item.text}</Text>
                <Text style={styles.messageTime}>
                  {new Date(item.timestamp).toLocaleString()}
                </Text>
              </View>
            )}
            inverted
          />

          <View style={styles.messageInput}>
            <TextInput
              style={styles.messageTextInput}
              placeholder="Type a message..."
              placeholderTextColor="#a8b8d8"
              value={messageText}
              onChangeText={setMessageText}
            />
            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSendMessage}
            >
              <Text style={styles.sendButtonText}>Send</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>
            No messages yet. Book an appointment and chat with your salon!
          </Text>
        </View>
      )}
    </View>
  );
}

// ============================================================
// PROFILE SCREEN
// ============================================================
function ProfileScreen() {
  const [userInfo, setUserInfo] = useState(null);

  useEffect(() => {
    if (!auth.currentUser) return;

    const userRef = ref(database, `users/${auth.currentUser.uid}`);

    const unsubscribe = onValue(userRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setUserInfo({
          email: auth.currentUser.email,
          ...data,
        });
      }
    });

    return unsubscribe;
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      Alert.alert('Error', 'Failed to logout');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.profileCard}>
          <Text style={styles.profileIcon}>👤</Text>
          <Text style={styles.profileEmail}>
            {userInfo?.email || 'User'}
          </Text>
          <Text style={styles.profileName}>
            Welcome, {userInfo?.name || 'Guest'}!
          </Text>

          <Text style={styles.profileName}>
  Welcome, {userInfo?.name || 'Guest'}!
</Text>
<Text style={{ color: '#a8b8d8', fontSize: 12, marginTop: 10 }}>
  User ID: {auth.currentUser?.uid}
</Text>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>About Mbofung Salon</Text>
          <Text style={styles.infoText}>
            Version 2.0 - With AI Hairstyle Recommender
          </Text>
          <Text style={styles.infoText}>
            Your smart salon booking app with AI-powered recommendations
          </Text>
        </View>
      </View>
    </View>
  );
}

// ============================================================
// SALON MANAGER SCREEN (for Salon Owners)
// ============================================================
function SalonManagerScreen({ navigation }) {
  const [mySalons, setMySalons] = useState([]);
  const [selectedSalon, setSelectedSalon] = useState(null);
  const [availability, setAvailability] = useState({});
  const [loading, setLoading] = useState(true);
  const [newTimeSlot, setNewTimeSlot] = useState('');

  // Fetch salons owned by current user
  useEffect(() => {
    if (!auth.currentUser) return;

    const salonsRef = ref(database, 'salons');
    const unsubscribe = onValue(salonsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const ownerSalons = Object.keys(data)
          .filter(key => data[key].ownerId === auth.currentUser.uid)
          .map((key) => ({
            id: key,
            ...data[key],
          }));
        
        setMySalons(ownerSalons);
        
        if (ownerSalons.length > 0) {
          setSelectedSalon(ownerSalons[0]);
          setAvailability(ownerSalons[0].availability || {});
        }
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleAddTimeSlot = (day) => {
    if (!newTimeSlot.trim()) {
      Alert.alert('Error', 'Please enter a time (e.g., 09:00)');
      return;
    }

    setAvailability(prev => {
      const daySlots = prev[day] || [];
      const updated = [...daySlots, newTimeSlot].sort();
      return { ...prev, [day]: updated };
    });

    setNewTimeSlot('');
  };

  const handleRemoveTimeSlot = (day, index) => {
    setAvailability(prev => ({
      ...prev,
      [day]: prev[day].filter((_, i) => i !== index),
    }));
  };

  const handleSaveAvailability = async () => {
    if (!selectedSalon) return;

    try {
      const salonRef = ref(database, `salons/${selectedSalon.id}`);
      await update(salonRef, { 
        availability,
        lastUpdated: new Date().toISOString(),
      });
      Alert.alert('✅ Success', 'Availability updated!');
    } catch (error) {
      Alert.alert('❌ Error', error.message);
    }
  };

  const handleClearDay = (day) => {
    setAvailability(prev => ({
      ...prev,
      [day]: [],
    }));
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4a90e2" />
      </View>
    );
  }

  if (mySalons.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>🏪</Text>
            <Text style={styles.emptyStateTitle}>No Salons Found</Text>
            <Text style={styles.emptyStateText}>
              You don't have any salons yet.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.managerHeader}>
          <Text style={styles.managerTitle}>🏪 Salon Manager</Text>
          <Text style={styles.managerSubtitle}>Manage your availability</Text>
        </View>

        <View style={styles.salonInfoCard}>
          <Text style={styles.salonInfoLabel}>Your Salon:</Text>
          <Text style={styles.salonInfoName}>{selectedSalon?.name}</Text>
          <Text style={styles.salonInfoLocation}>📍 {selectedSalon?.location}</Text>
        </View>

        <Text style={styles.availabilityTitle}>⏰ Set Weekly Hours</Text>

        {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
          <View key={day} style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <Text style={styles.dayLabel}>{day}</Text>
              {(availability[day] || []).length > 0 && (
                <TouchableOpacity
                  style={styles.clearDayBtn}
                  onPress={() => handleClearDay(day)}
                >
                  <Text style={styles.clearDayText}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>

            {(availability[day] || []).length > 0 && (
              <View style={styles.timeSlots}>
                {availability[day].map((time, idx) => (
                  <View key={idx} style={styles.timeSlotBadge}>
                    <Text style={styles.timeSlotText}>{time}</Text>
                    <TouchableOpacity
                      onPress={() => handleRemoveTimeSlot(day, idx)}
                      style={styles.removeBtnTouch}
                    >
                      <Text style={styles.removeBtn}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.addTimeContainer}>
              <TextInput
                style={styles.timeInput}
                placeholder="09:00"
                placeholderTextColor="#a8b8d8"
                value={newTimeSlot}
                onChangeText={setNewTimeSlot}
              />
              <TouchableOpacity
                style={styles.addTimeBtn}
                onPress={() => handleAddTimeSlot(day)}
              >
                <Text style={styles.addTimeBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.slotCount}>
              {(availability[day] || []).length} slots
            </Text>
          </View>
        ))}

        <TouchableOpacity
          style={styles.saveAvailabilityBtn}
          onPress={handleSaveAvailability}
        >
          <Text style={styles.saveAvailabilityBtnText}>💾 Save All Changes</Text>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>💡 Tip:</Text>
          <Text style={styles.infoText}>
            Changes appear instantly for customers!
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

// ============================================================
// PAYMENT SCREEN
// ============================================================
function PaymentScreen({ route, navigation }) {
  const { booking } = route?.params || {};
  
  const [amount, setAmount] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('MTN');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const commission = amount ? calculateCommission(parseInt(amount)) : null;

  const handleInitiatePayment = async () => {
    if (!amount || !phoneNumber) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);

    try {
      let result;

      if (paymentMethod === 'MTN') {
        result = await initiateMTNPayment({
          phoneNumber,
          amount: parseInt(amount),
          bookingId: booking?.id || 'booking_123',
          customerId: auth.currentUser.uid,
          salonId: booking?.salonId || 'salon_123',
        });
      } else {
        result = await initiateOrangePayment({
          phoneNumber,
          amount: parseInt(amount),
          bookingId: booking?.id || 'booking_123',
          customerId: auth.currentUser.uid,
          salonId: booking?.salonId || 'salon_123',
        });
      }

      if (result.success) {
  // 🔔 SEND PAYMENT NOTIFICATION
  //await sendPaymentNotification(amount, 'Snapcuts Salon');
  
  setStep(3);
  Alert.alert('Payment Initiated', result.message);
}
       else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    }

    setLoading(false);
  };

  if (step === 1) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.content}>
          <View style={styles.paymentHeader}>
            <Text style={styles.paymentTitle}>💰 Make Payment</Text>
            <Text style={styles.paymentSubtitle}>
              Pay securely with MTN MoMo or Orange Money
            </Text>
          </View>

          <View style={styles.paymentCard}>
            <Text style={styles.paymentLabel}>Amount (XAF)</Text>
            <TextInput
              style={styles.paymentInput}
              placeholder="e.g., 10000"
              placeholderTextColor="#a8b8d8"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
          </View>

          {commission && (
            <View style={styles.commissionCard}>
              <Text style={styles.commissionTitle}>Payment Breakdown</Text>
              <View style={styles.commissionRow}>
                <Text style={styles.commissionLabel}>You pay:</Text>
                <Text style={styles.commissionValue}>{commission.totalAmount} XAF</Text>
              </View>
              <View style={styles.commissionRow}>
                <Text style={styles.commissionLabel}>Snapcuts fee (8%):</Text>
                <Text style={styles.commissionValue}>{commission.snaptcutsCommission} XAF</Text>
              </View>
              <View style={[styles.commissionRow, styles.commissionRowHighlight]}>
                <Text style={styles.commissionLabelBold}>Salon receives (92%):</Text>
                <Text style={styles.commissionValueBold}>{commission.salonAmount} XAF</Text>
              </View>
            </View>
          )}

          <View style={styles.paymentCard}>
            <Text style={styles.paymentLabel}>Payment Method</Text>
            <View style={styles.methodRow}>
              <TouchableOpacity
                style={[
                  styles.methodButton,
                  paymentMethod === 'MTN' && styles.methodButtonActive,
                ]}
                onPress={() => setPaymentMethod('MTN')}
              >
                <Text style={styles.methodIcon}>📱</Text>
                <Text
                  style={[
                    styles.methodText,
                    paymentMethod === 'MTN' && styles.methodTextActive,
                  ]}
                >
                  MTN MoMo
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.methodButton,
                  paymentMethod === 'Orange' && styles.methodButtonActive,
                ]}
                onPress={() => setPaymentMethod('Orange')}
              >
                <Text style={styles.methodIcon}>📲</Text>
                <Text
                  style={[
                    styles.methodText,
                    paymentMethod === 'Orange' && styles.methodTextActive,
                  ]}
                >
                  Orange Money
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.paymentCard}>
            <Text style={styles.paymentLabel}>Phone Number</Text>
            <View style={styles.phoneInputContainer}>
              <Text style={styles.phonePrefix}>+237</Text>
              <TextInput
                style={styles.phoneInput}
                placeholder="6XXXXXXXX"
                placeholderTextColor="#a8b8d8"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
              />
            </View>
            <Text style={styles.phoneHint}>Enter your 9-digit number</Text>
          </View>

          <TouchableOpacity
            style={[styles.paymentButton, loading && styles.buttonDisabled]}
            onPress={handleInitiatePayment}
            disabled={loading}
          >
            <Text style={styles.paymentButtonText}>
              {loading ? 'Processing...' : `Continue with ${paymentMethod}`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (step === 3) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.processingCard}>
            <Text style={styles.processingIcon}>⏳</Text>
            <Text style={styles.processingTitle}>Payment Processing</Text>
            <Text style={styles.processingText}>
              Check your phone for a {paymentMethod} prompt
            </Text>
            <Text style={styles.processingText}>
              Enter your PIN to complete the payment
            </Text>

            <View style={styles.paymentDetailsBox}>
              <Text style={styles.detailsTitle}>Payment Details</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Amount:</Text>
                <Text style={styles.detailValue}>{amount} XAF</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Method:</Text>
                <Text style={styles.detailValue}>{paymentMethod}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Phone:</Text>
                <Text style={styles.detailValue}>+237{phoneNumber}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.confirmButton}
              onPress={() => {
                Alert.alert('Success', 'Payment completed! Your appointment is confirmed.');
                navigation.goBack();
              }}
            >
              <Text style={styles.confirmButtonText}>✓ Payment Confirmed</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => setStep(1)}
            >
              <Text style={styles.retryButtonText}>Cancel & Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

// ============================================================
// REVIEWS SCREEN
// ============================================================
function ReviewsScreen() {
  const [reviews, setReviews] = useState([]);
  const [salons, setSalons] = useState(SAMPLE_SALONS);
  const [selectedSalonId, setSelectedSalonId] = useState(null);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [loading, setLoading] = useState(false);

  // Fetch reviews for selected salon
  useEffect(() => {
    if (!selectedSalonId) return;

    const reviewsRef = ref(database, `salons/${selectedSalonId}/reviews`);
    const unsubscribe = onValue(
      reviewsRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const reviewsList = Object.keys(data).map((key) => ({
            id: key,
            ...data[key],
          }));
          setReviews(reviewsList.sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
          ));
        } else {
          setReviews([]);
        }
      },
      (error) => {
        console.log('Error fetching reviews:', error);
      }
    );

    return unsubscribe;
  }, [selectedSalonId]);

  // Calculate average rating
  const calculateAverageRating = () => {
    if (reviews.length === 0) return 0;
    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    return (total / reviews.length).toFixed(1);
  };

const handleSubmitReview = async () => {
  if (!selectedSalonId || !reviewText.trim() || rating === 0) {
    Alert.alert('Error', 'Please select a rating and write a review');
    return;
  }

  try {
    const userId = auth.currentUser.uid;
    const userEmail = auth.currentUser.email;
    
    const reviewsRef = ref(database, `salons/${selectedSalonId}/reviews`);

    await push(reviewsRef, {
      userId,
      userEmail: userEmail.split('@')[0],
      rating,
      text: reviewText,
      timestamp: new Date().toISOString(),
    });

    // 🔔 SEND REVIEW NOTIFICATION
    const selectedSalon = salons.find(s => s.id === selectedSalonId);
    //await sendReviewNotification(selectedSalon?.name || 'Salon');

    Alert.alert('Success', 'Review posted successfully!');
    setReviewText('');
    setRating(0);
  } catch (err) {
    Alert.alert('Error', 'Failed to post review');
    console.log(err);
  }
};

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.reviewsHeader}>
          <Text style={styles.reviewsTitle}>⭐ Reviews & Ratings</Text>
          <Text style={styles.reviewsSubtitle}>Share your salon experience</Text>
        </View>

        {/* Select Salon */}
        <View style={styles.reviewCard}>
          <Text style={styles.reviewLabel}>Select a Salon</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedSalonId}
              onValueChange={(itemValue) => {
                setSelectedSalonId(itemValue);
                setReviews([]);
              }}
              style={styles.picker}
            >
              <Picker.Item label="Choose a salon..." value={null} />
              {salons.map((salon) => (
                <Picker.Item
                  key={salon.id}
                  label={salon.name}
                  value={salon.id}
                />
              ))}
            </Picker>
          </View>
        </View>

        {selectedSalonId && (
          <>
            {/* Average Rating Display */}
            {reviews.length > 0 && (
              <View style={styles.averageRatingCard}>
                <Text style={styles.averageRatingTitle}>Average Rating</Text>
                <View style={styles.averageRatingDisplay}>
                  <Text style={styles.averageRatingNumber}>
                    {calculateAverageRating()}
                  </Text>
                  <Text style={styles.averageRatingStars}>
                    {'⭐'.repeat(Math.round(calculateAverageRating()))}
                  </Text>
                  <Text style={styles.reviewCountText}>
                    ({reviews.length} reviews)
                  </Text>
                </View>
              </View>
            )}

            {/* Write Review Section */}
            <View style={styles.writeReviewCard}>
              <Text style={styles.reviewLabel}>Your Rating</Text>
              <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    onPress={() => setRating(star)}
                    style={styles.starButton}
                  >
                    <Text
                      style={[
                        styles.starIcon,
                        rating >= star && styles.starIconActive,
                      ]}
                    >
                      ★
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.ratingDisplay}>
                {rating > 0 ? `${rating} Star${rating > 1 ? 's' : ''}` : 'No rating selected'}
              </Text>

              <Text style={[styles.reviewLabel, { marginTop: 15 }]}>
                Your Review
              </Text>
              <TextInput
                style={styles.reviewInput}
                placeholder="Share your experience with this salon..."
                placeholderTextColor="#a8b8d8"
                value={reviewText}
                onChangeText={setReviewText}
                multiline
                numberOfLines={4}
              />

              <TouchableOpacity
                style={styles.submitReviewButton}
                onPress={handleSubmitReview}
              >
                <Text style={styles.submitReviewButtonText}>
                  📤 Post Review
                </Text>
              </TouchableOpacity>
            </View>

            {/* Display Reviews */}
            <Text style={styles.allReviewsTitle}>
              All Reviews ({reviews.length})
            </Text>

            {reviews.length > 0 ? (
              reviews.map((review) => (
                <View key={review.id} style={styles.reviewItem}>
                  <View style={styles.reviewHeader}>
                    <View>
                      <Text style={styles.reviewerName}>
                        {review.userEmail}
                      </Text>
                      <Text style={styles.reviewDate}>
                        {new Date(review.timestamp).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={styles.reviewStars}>
                      {'⭐'.repeat(review.rating)}
                    </Text>
                  </View>
                  <Text style={styles.reviewTextContent}>{review.text}</Text>
                </View>
              ))
            ) : (
              <View style={styles.noReviewsContainer}>
                <Text style={styles.noReviewsText}>
                  No reviews yet. Be the first to review!
                </Text>
              </View>
            )}
          </>
        )}

        {!selectedSalonId && (
          <View style={styles.selectSalonPrompt}>
            <Text style={styles.selectSalonText}>
              👆 Select a salon to view and write reviews
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

// ============================================================
// SAMPLE SALONS DATA
// ============================================================

/*const SAMPLE_SALONS = [
  {
    id: '1',
    name: 'T-Cuts',
    location: 'Bonduma',
    rating: 4.8,
    ownerId: 'd0Gy7zBWwPdnll8zPljHMM6U1v2',
    image: require('./assets/images/Beauty-hub.jpeg'),
    services: ['Haircut', 'Shave', 'Hair Coloring'],
    availability: {
      Monday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Tuesday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Wednesday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Thursday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Friday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Saturday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Sunday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
    },
  },
  {
    id: '2',
    name: 'Beauty & Wellness Hub',
    location: 'Buea Town',
    rating: 4.6,
    ownerId: 'demo_user_2',
    image: require('./assets/images/Classic.jpeg'),
    services: ['Hair Spa', 'Keratin', 'Hair Treatment'],
    availability: {
      Monday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Tuesday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Wednesday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Thursday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Friday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Saturday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Sunday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
    },
  },
  {
    id: '3',
    name: 'Classic Barbershop',
    location: 'Molyko',
    rating: 4.9,
    ownerId: 'demo_user_3',
    image: require('./assets/images/Beauty-hub.jpeg'),
    services: ['Fade', 'Beard Trim', 'Hot Shave'],
    availability: {
      Monday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Tuesday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Wednesday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Thursday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Friday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Saturday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
      Sunday: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
    },
  },
];
*/ 
// ============================================================
// MAPS SCREEN (Mapbox)
// ============================================================
function MapsScreen() {
  const [salons, setSalons] = useState(SAMPLE_SALONS);
  const [selectedSalon, setSelectedSalon] = useState(null);

  const MAPBOX_TOKEN = 'pk.eyJ1Ijoic25hcGN1dHMiLCJhIjoiY21xZ2UwMmNmMDZvbzJxcjB3czBjeHpmcSJ9.fXR8IRQBG3YMlKz56ynFzA';

  return (
    <View style={styles.container}>
      <View style={styles.mapsHeader}>
        <Text style={styles.mapsTitle}>🗺️ Salon Locations</Text>
        <Text style={styles.mapsSubtitle}>Find salons near you</Text>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
      initialRegion={{
            latitude: 3.8667, // Buea, Cameroon
            longitude: 9.2412,
            latitudeDelta: 0.5,
            longitudeDelta: 0.5,
          }}
        >
          {salons.map((salon) => (
            <Marker
              key={salon.id}
              coordinate={{
                latitude: salon.latitude || 3.8667,
                longitude: salon.longitude || 9.2412,
              }}
              onPress={() => setSelectedSalon(salon)}
            >
              <View style={styles.markerContainer}>
                <Text style={styles.markerIcon}>📍</Text>
              </View>
            </Marker>
          ))}
        </MapView>
      </View>

      {selectedSalon && (
        <View style={styles.salonInfoCard}>
          <View style={styles.salonInfoHeader}>
            <Text style={styles.salonInfoName}>{selectedSalon.name}</Text>
            <TouchableOpacity onPress={() => setSelectedSalon(null)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.salonInfoLocation}>
            📍 {selectedSalon.location}
          </Text>
          <Text style={styles.salonInfoRating}>⭐ {selectedSalon.rating}</Text>
          <TouchableOpacity style={styles.viewSalonButton}>
            <Text style={styles.viewSalonButtonText}>View Details</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
/*
const SAMPLE_SALONS = [
  {
    id: '1',
    name: 'Urban Cuts Salon',
    location: 'Downtown',
    rating: 4.8,
    ownerId: 'd0Gy7zBWwPdnll8zPljHMM6U1v2',
    image: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=400&h=250&fit=crop',
    services: ['Haircut', 'Shave', 'Hair Coloring'],
    availability: {
      Monday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Tuesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Wednesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Thursday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Friday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Saturday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Sunday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
    },
  },
  {
    id: '2',
    name: 'Beauty & Wellness Hub',
    location: 'Uptown',
    rating: 4.6,
    ownerId: 'demo_user_2',
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=400&h=250&fit=crop',
    services: ['Hair Spa', 'Keratin', 'Hair Treatment'],
    availability: {
      Monday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Tuesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Wednesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Thursday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Friday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Saturday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Sunday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
    },
  },
  {
    id: '3',
    name: 'Classic Barbershop',
    location: 'Midtown',
    rating: 4.9,
    ownerId: 'demo_user_3',
    image: 'https://images.unsplash.com/photo-1605497788044-5a32c7078486?w=400&h=250&fit=crop',
    services: ['Fade', 'Beard Trim', 'Hot Shave'],
    availability: {
      Monday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Tuesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Wednesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Thursday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Friday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Saturday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Sunday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
    },
  },
];
*/
const SAMPLE_SALONS = [
  {
    id: '1',
    name: 'Urban Cuts',
    location: 'Mile 17',
    latitude: 3.8650,
    longitude: 9.2415,
    rating: 4.8,
    ownerId: 'd0Gy7zBWwPdnll8zPljHMM6U1v2',
    image: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=400&h=250&fit=crop',
    services: ['Haircut', 'Shave', 'Hair Coloring'],
    availability: {
      Monday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Tuesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Wednesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Thursday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Friday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Saturday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Sunday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
    },
  },
  {
    id: '2',
    name: 'Elmaradebarber',
    location: 'Bunduma',
    latitude: 3.8680,
    longitude: 9.2450,
    rating: 4.6,
    ownerId: 'demo_user_2',
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=400&h=250&fit=crop',
    services: ['Hair Spa', 'Keratin', 'Hair Treatment'],
    availability: {
      Monday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Tuesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Wednesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Thursday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Friday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Saturday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Sunday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
    },
  },
  {
    id: '3',
    name: 'K-Cuts',
    location: 'Molyko',
    latitude: 3.8620,
    longitude: 9.2380,
    rating: 4.9,
    ownerId: 'demo_user_3',
    image: 'https://images.unsplash.com/photo-1605497788044-5a32c7078486?w=400&h=250&fit=crop',
    services: ['Fade', 'Beard Trim', 'Hot Shave'],
    availability: {
      Monday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Tuesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Wednesday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Thursday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Friday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Saturday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
      Sunday: ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
    },
  },
];

// ============================================================
// STYLES
// ============================================================
const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f1419',
  },
  loadingText: {
    color: '#e8eef5',
    marginTop: 10,
    fontSize: 16,
  },
  container: {
    flex: 1,
    backgroundColor: '#0f1419',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f1419',
  },
  content: {
    padding: 20,
  },
  header: {
    backgroundColor: '#1a2332',
    borderBottomColor: '#2a3a52',
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontWeight: '700',
    fontSize: 18,
    color: '#e8eef5',
  },
  tabBar: {
    backgroundColor: '#1a2332',
    borderTopColor: '#2a3a52',
    borderTopWidth: 1,
  },
  heroSection: {
    padding: 30,
    paddingTop: 60,
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 36,
    fontWeight: '700',
    color: '#e8eef5',
    marginBottom: 10,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#a8b8d8',
    marginBottom: 30,
    textAlign: 'center',
  },
 
  sectionTitle:{
    fontSize: 24,
    fontWeight: '700',
    color: '#e8eef5',
    marginBottom: 20,
    textAlign: 'center',
  },
  featureCard: {
    backgroundColor: '#0f1419',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  featureIcon: {
    fontSize: 32,
    marginBottom: 10,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 8,
  },
  featureDesc: {
    fontSize: 13,
    color: '#a8b8d8',
  },
  aiHeader: {
    backgroundColor: '#1a2332',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#4a90e2',
  },
  aiTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#4a90e2',
    marginBottom: 10,
  },
  aiSubtitle: {
    fontSize: 14,
    color: '#a8b8d8',
  },
  questionCard: {
    backgroundColor: '#1a2332',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  questionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 12,
  },
  pickerContainer: {
    backgroundColor: '#0f1419',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2a3a52',
    overflow: 'hidden',
  },
  picker: {
    color: '#e8eef5',
    height: 50,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  optionButton: {
    backgroundColor: '#0f1419',
    borderWidth: 1,
    borderColor: '#2a3a52',
    padding: 10,
    borderRadius: 8,
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
  },
  optionButtonActive: {
    backgroundColor: '#4a90e2',
    borderColor: '#4a90e2',
  },
  optionButtonText: {
    color: '#e8eef5',
    fontWeight: '600',
    fontSize: 13,
  },
  optionButtonTextActive: {
    color: '#ffffff',
  },
  generateButton: {
    backgroundColor: '#4a90e2',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  generateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  resultsHeader: {
    backgroundColor: '#1a2332',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#7fe57f',
  },
  resultsTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#7fe57f',
    marginBottom: 10,
  },
  resultsSummary: {
    fontSize: 14,
    color: '#a8b8d8',
    lineHeight: 20,
  },
  recommendationsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 15,
  },
  hairstyleCard: {
    backgroundColor: '#1a2332',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  hairstyleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  hairstyleName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#e8eef5',
  },
  hairstyleRating: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffd700',
  },
  hairstyleDesc: {
    fontSize: 13,
    color: '#a8b8d8',
    marginBottom: 10,
    fontStyle: 'italic',
  },
  hairstyleReasonBox: {
    backgroundColor: '#0f1419',
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4a90e2',
  },
  reasonLabel: {
    fontSize: 12,
    color: '#7fb3e5',
    fontWeight: '600',
    marginBottom: 5,
  },
  reasonText: {
    fontSize: 12,
    color: '#e8eef5',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  actionButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#4a90e2',
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  backButton: {
    backgroundColor: '#2a3a52',
    borderWidth: 1,
    borderColor: '#3a4a62',
  },
  backButtonText: {
    color: '#7fb3e5',
    fontWeight: '600',
    fontSize: 14,
  },
  ctaSection: {
    padding: 20,
    gap: 10,
  },
  buttonPrimary: {
    backgroundColor: '#4a90e2',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#4a90e2',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonTextSecondary: {
    color: '#4a90e2',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  authContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#0f1419',
  },
  authTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#e8eef5',
    marginBottom: 30,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#1a2332',
    borderWidth: 1,
    borderColor: '#2a3a52',
    color: '#e8eef5',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    fontSize: 14,
  },
  errorText: {
    color: '#ff6b6b',
    marginBottom: 15,
    textAlign: 'center',
  },
  authFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  authText: {
    color: '#a8b8d8',
  },
  authLink: {
    color: '#4a90e2',
    fontWeight: '600',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#e8eef5',
    marginBottom: 20,
  },
  salonCard: {
    backgroundColor: '#1a2332',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  salonImage: {
    width: '100%',
    height: 200,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: '#2a3a52',
  },
  salonCardContent: {
    padding: 15,
  },
  salonName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 8,
  },
  salonLocation: {
    fontSize: 13,
    color: '#a8b8d8',
    marginBottom: 5,
  },
  salonRating: {
    fontSize: 13,
    color: '#a8b8d8',
    marginBottom: 10,
  },
  servicesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  serviceBadge: {
    backgroundColor: '#2a3a52',
    color: '#7fb3e5',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    fontSize: 11,
  },
  viewButton: {
    backgroundColor: '#4a90e2',
    padding: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  viewButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 13,
  },
  largeImage: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    marginBottom: 15,
  },
  detailCard: {
    backgroundColor: '#1a2332',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#e8eef5',
    marginBottom: 15,
  },
  detailText: {
    fontSize: 14,
    color: '#a8b8d8',
    marginBottom: 10,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8eef5',
    marginTop: 20,
    marginBottom: 10,
  },
  serviceItem: {
    fontSize: 13,
    color: '#a8b8d8',
    marginBottom: 5,
    marginLeft: 10,
  },
  dateSelector: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
    flexWrap: 'wrap',
  },
  dateButton: {
    backgroundColor: '#0f1419',
    borderWidth: 1,
    borderColor: '#2a3a52',
    padding: 10,
    borderRadius: 6,
  },
  dateButtonActive: {
    backgroundColor: '#4a90e2',
    borderColor: '#4a90e2',
  },
  dateButtonText: {
    color: '#e8eef5',
    fontWeight: '600',
    fontSize: 13,
  },
  dateButtonTextActive: {
    color: '#ffffff',
  },
  timeSlotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  timeSlot: {
    backgroundColor: '#2a3a52',
    padding: 12,
    borderRadius: 6,
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
  },
  timeSlotText: {
    color: '#7fb3e5',
    fontWeight: '600',
    fontSize: 13,
  },
  bookingCard: {
    backgroundColor: '#1a2332',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  bookingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 8,
  },
  bookingText: {
    fontSize: 13,
    color: '#a8b8d8',
    marginBottom: 8,
  },
  bookingStatus: {
    fontSize: 12,
    color: '#7fe57f',
    fontWeight: '600',
    backgroundColor: '#2a5f2a',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  messageItem: {
    backgroundColor: '#1a2332',
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 10,
    marginVertical: 5,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  messageSender: {
    fontSize: 11,
    color: '#7fb3e5',
    fontWeight: '600',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: '#e8eef5',
    marginBottom: 4,
  },
  messageTime: {
    fontSize: 11,
    color: '#a8b8d8',
  },
  messageInput: {
    flexDirection: 'row',
    padding: 10,
    gap: 10,
    backgroundColor: '#1a2332',
    borderTopWidth: 1,
    borderTopColor: '#2a3a52',
  },
  messageTextInput: {
    flex: 1,
    backgroundColor: '#0f1419',
    color: '#e8eef5',
    borderWidth: 1,
    borderColor: '#2a3a52',
    padding: 10,
    borderRadius: 6,
    fontSize: 13,
  },
  sendButton: {
    backgroundColor: '#4a90e2',
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderRadius: 6,
  },
  sendButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  profileCard: {
    backgroundColor: '#1a2332',
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a3a52',
    marginBottom: 20,
  },
  profileIcon: {
    fontSize: 60,
    marginBottom: 15,
  },
  profileEmail: {
    fontSize: 14,
    color: '#a8b8d8',
    marginBottom: 5,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 20,
  },
  logoutButton: {
    backgroundColor: '#8f4a4a',
    padding: 12,
    borderRadius: 6,
    width: '100%',
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: '#1a2332',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 13,
    color: '#a8b8d8',
    marginBottom: 8,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#a8b8d8',
    textAlign: 'center',
  },
  heroImage: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    marginBottom: 30,
    backgroundColor: '#1a2332',
  },
  // ============================================================
// MAPS STYLES
// ============================================================
mapsHeader: {
  backgroundColor: '#1a2332',
  padding: 20,
  borderBottomWidth: 2,
  borderBottomColor: '#4a90e2',
},
mapsTitle: {
  fontSize: 24,
  fontWeight: '700',
  color: '#4a90e2',
  marginBottom: 5,
},
mapsSubtitle: {
  fontSize: 13,
  color: '#a8b8d8',
},
mapContainer: {
  flex: 1,
  width: '100%',
},
map: {
  flex: 1,
  width: '100%',
},
markerContainer: {
  alignItems: 'center',
  justifyContent: 'center',
  width: 50,
  height: 50,
  backgroundColor: '#4a90e2',
  borderRadius: 25,
  borderWidth: 3,
  borderColor: '#ffd700',
},
markerIcon: {
  fontSize: 24,
},
salonInfoCard: {
  backgroundColor: '#1a2332',
  borderTopLeftRadius: 20,
  borderTopRightRadius: 20,
  padding: 20,
  borderTopWidth: 2,
  borderTopColor: '#4a90e2',
},
salonInfoHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 10,
},
salonInfoName: {
  fontSize: 18,
  fontWeight: '700',
  color: '#e8eef5',
},
closeButton: {
  fontSize: 24,
  color: '#a8b8d8',
},
salonInfoLocation: {
  fontSize: 13,
  color: '#7fb3e5',
  marginBottom: 8,
},
salonInfoRating: {
  fontSize: 13,
  color: '#ffd700',
  marginBottom: 12,
  fontWeight: '600',
},
viewSalonButton: {
  backgroundColor: '#4a90e2',
  padding: 12,
  borderRadius: 8,
  alignItems: 'center',
},
viewSalonButtonText: {
  color: '#fff',
  fontWeight: '700',
  fontSize: 14,
},
  // ============================================================
  // PAYMENT STYLES
  // ============================================================
  paymentHeader: {
    backgroundColor: '#1a2332',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#4a90e2',
  },
  paymentTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#4a90e2',
    marginBottom: 8,
  },
  paymentSubtitle: {
    fontSize: 13,
    color: '#a8b8d8',
  },
  paymentCard: {
    backgroundColor: '#1a2332',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  paymentLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 10,
  },
  paymentInput: {
    backgroundColor: '#0f1419',
    borderWidth: 1,
    borderColor: '#2a3a52',
    color: '#e8eef5',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    fontWeight: '600',
  },
  commissionCard: {
    backgroundColor: '#1a2332',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#7fe57f',
  },
  commissionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7fe57f',
    marginBottom: 12,
  },
  commissionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2a3a52',
  },
  commissionRowHighlight: {
    backgroundColor: '#0f1419',
    padding: 10,
    borderRadius: 6,
    borderBottomWidth: 0,
    marginBottom: 0,
  },
  commissionLabel: {
    fontSize: 13,
    color: '#a8b8d8',
  },
  commissionLabelBold: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7fe57f',
  },
  commissionValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#e8eef5',
  },
  commissionValueBold: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7fe57f',
  },
  methodRow: {
    flexDirection: 'row',
    gap: 10,
  },
  methodButton: {
    flex: 1,
    backgroundColor: '#0f1419',
    borderWidth: 1,
    borderColor: '#2a3a52',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  methodButtonActive: {
    backgroundColor: '#4a90e2',
    borderColor: '#4a90e2',
  },
  methodIcon: {
    fontSize: 24,
    marginBottom: 5,
  },
  methodText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#e8eef5',
  },
  methodTextActive: {
    color: '#ffffff',
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f1419',
    borderWidth: 1,
    borderColor: '#2a3a52',
    borderRadius: 8,
    overflow: 'hidden',
  },
  phonePrefix: {
    paddingLeft: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#a8b8d8',
  },
  phoneInput: {
    flex: 1,
    color: '#e8eef5',
    padding: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  phoneHint: {
    fontSize: 11,
    color: '#7fb3e5',
    marginTop: 6,
    marginLeft: 3,
  },
  paymentButton: {
    backgroundColor: '#4a90e2',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  paymentButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    backgroundColor: '#2a3a52',
    borderWidth: 1,
    borderColor: '#3a4a62',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#7fb3e5',
    fontSize: 14,
    fontWeight: '600',
  },
  processingCard: {
    backgroundColor: '#1a2332',
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#7fe57f',
  },
  processingIcon: {
    fontSize: 60,
    marginBottom: 20,
  },
  processingTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#7fe57f',
    marginBottom: 15,
    textAlign: 'center',
  },
  processingText: {
    fontSize: 14,
    color: '#a8b8d8',
    marginBottom: 10,
    textAlign: 'center',
  },
  paymentDetailsBox: {
    backgroundColor: '#0f1419',
    borderWidth: 1,
    borderColor: '#2a3a52',
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
    marginBottom: 20,
    width: '100%',
  },
  detailsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7fb3e5',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: '#a8b8d8',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#e8eef5',
  },
  confirmButton: {
    backgroundColor: '#7fe57f',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    width: '100%',
    marginBottom: 10,
  },
  confirmButtonText: {
    color: '#0f1419',
    fontSize: 16,
    fontWeight: '700',
  },
  retryButton: {
    backgroundColor: '#2a3a52',
    borderWidth: 1,
    borderColor: '#3a4a62',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    width: '100%',
  },
  retryButtonText: {
    color: '#7fb3e5',
    fontSize: 14,
    fontWeight: '600',
  },

// ============================================================
  // SALON MANAGER STYLES
  // ============================================================
  managerHeader: {
    backgroundColor: '#1a2332',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#7fe57f',
  },
  managerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#7fe57f',
    marginBottom: 8,
  },
  managerSubtitle: {
    fontSize: 13,
    color: '#a8b8d8',
  },
  salonInfoCard: {
    backgroundColor: '#1a2332',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#7fe57f',
  },
  salonInfoLabel: {
    fontSize: 12,
    color: '#a8b8d8',
    marginBottom: 5,
  },
  salonInfoName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#7fe57f',
    marginBottom: 5,
  },
  salonInfoLocation: {
    fontSize: 13,
    color: '#a8b8d8',
    marginBottom: 5,
  },
  availabilityTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e8eef5',
    marginBottom: 15,
  },
  dayCard: {
    backgroundColor: '#1a2332',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a3a52',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dayLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4a90e2',
  },
  clearDayBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#5f2a2a',
    borderRadius: 4,
  },
  clearDayText: {
    fontSize: 11,
    color: '#ff6b6b',
    fontWeight: '600',
  },
  timeSlots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  timeSlotBadge: {
    backgroundColor: '#4a90e2',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeSlotText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 12,
  },
  removeBtn: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  removeBtnTouch: {
    padding: 2,
  },
  addTimeContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  timeInput: {
    flex: 1,
    backgroundColor: '#0f1419',
    borderWidth: 1,
    borderColor: '#2a3a52',
    color: '#e8eef5',
    padding: 8,
    borderRadius: 6,
    fontSize: 12,
  },
  addTimeBtn: {
    backgroundColor: '#7fe57f',
    paddingHorizontal: 12,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addTimeBtnText: {
    color: '#0f1419',
    fontWeight: '700',
    fontSize: 12,
  },
  slotCount: {
    fontSize: 11,
    color: '#a8b8d8',
    marginTop: 8,
    fontStyle: 'italic',
  },
  saveAvailabilityBtn: {
    backgroundColor: '#7fe57f',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  saveAvailabilityBtnText: {
    color: '#0f1419',
    fontSize: 16,
    fontWeight: '700',
  },
  infoBox: {
    backgroundColor: '#1a2332',
    padding: 15,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#4a90e2',
    marginBottom: 40,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7fb3e5',
    marginBottom: 5,
  },
  infoText: {
    fontSize: 12,
    color: '#a8b8d8',
    lineHeight: 18,
  },
  emptyStateIcon: {
    fontSize: 60,
    marginBottom: 15,
    textAlign: 'center',
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#e8eef5',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: '#a8b8d8',
    textAlign: 'center',
    marginBottom: 8,
  },
  whyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#e8eef5',
    marginBottom: 20,
    textAlign: 'center',
  },
  salonImage: {
    width: '100%',
    height: 200,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: '#2a3a52',
  },

  // ============================================================
// REVIEWS STYLES
// ============================================================
reviewsHeader: {
  backgroundColor: '#1a2332',
  padding: 20,
  borderRadius: 12,
  marginBottom: 20,
  borderWidth: 2,
  borderColor: '#ffd700',
},
reviewsTitle: {
  fontSize: 24,
  fontWeight: '700',
  color: '#ffd700',
  marginBottom: 8,
},
reviewsSubtitle: {
  fontSize: 13,
  color: '#a8b8d8',
},
reviewCard: {
  backgroundColor: '#1a2332',
  padding: 15,
  borderRadius: 12,
  marginBottom: 15,
  borderWidth: 1,
  borderColor: '#2a3a52',
},
reviewLabel: {
  fontSize: 14,
  fontWeight: '600',
  color: '#e8eef5',
  marginBottom: 10,
},
averageRatingCard: {
  backgroundColor: '#1a2332',
  padding: 20,
  borderRadius: 12,
  marginBottom: 15,
  borderWidth: 2,
  borderColor: '#ffd700',
  alignItems: 'center',
},
averageRatingTitle: {
  fontSize: 14,
  color: '#a8b8d8',
  marginBottom: 10,
},
averageRatingDisplay: {
  alignItems: 'center',
},
averageRatingNumber: {
  fontSize: 36,
  fontWeight: '700',
  color: '#ffd700',
},
averageRatingStars: {
  fontSize: 24,
  marginVertical: 5,
},
reviewCountText: {
  fontSize: 12,
  color: '#a8b8d8',
},
writeReviewCard: {
  backgroundColor: '#1a2332',
  padding: 15,
  borderRadius: 12,
  marginBottom: 15,
  borderWidth: 1,
  borderColor: '#2a3a52',
},
starsContainer: {
  flexDirection: 'row',
  gap: 10,
  marginBottom: 10,
},
starButton: {
  padding: 5,
},
starIcon: {
  fontSize: 32,
  color: '#2a3a52',
},
starIconActive: {
  color: '#ffd700',
},
ratingDisplay: {
  fontSize: 13,
  color: '#7fb3e5',
  fontWeight: '600',
},
reviewInput: {
  backgroundColor: '#0f1419',
  borderWidth: 1,
  borderColor: '#2a3a52',
  color: '#e8eef5',
  padding: 12,
  borderRadius: 8,
  fontSize: 13,
  textAlignVertical: 'top',
  marginBottom: 12,
},
submitReviewButton: {
  backgroundColor: '#ffd700',
  padding: 12,
  borderRadius: 8,
  alignItems: 'center',
},
submitReviewButtonText: {
  color: '#0f1419',
  fontWeight: '700',
  fontSize: 14,
},
allReviewsTitle: {
  fontSize: 16,
  fontWeight: '600',
  color: '#e8eef5',
  marginBottom: 12,
  marginTop: 10,
},
reviewItem: {
  backgroundColor: '#1a2332',
  padding: 12,
  borderRadius: 8,
  marginBottom: 10,
  borderWidth: 1,
  borderColor: '#2a3a52',
},
reviewHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: 8,
},
reviewerName: {
  fontSize: 13,
  fontWeight: '600',
  color: '#e8eef5',
},
reviewDate: {
  fontSize: 11,
  color: '#a8b8d8',
  marginTop: 2,
},
reviewStars: {
  fontSize: 16,
},
reviewTextContent: {
  fontSize: 12,
  color: '#a8b8d8',
  lineHeight: 18,
},
noReviewsContainer: {
  padding: 20,
  alignItems: 'center',
},
noReviewsText: {
  fontSize: 13,
  color: '#a8b8d8',
  textAlign: 'center',
},
selectSalonPrompt: {
  backgroundColor: '#1a2332',
  padding: 20,
  borderRadius: 12,
  alignItems: 'center',
  borderWidth: 2,
  borderColor: '#4a90e2',
},
selectSalonText: {
  fontSize: 14,
  color: '#a8b8d8',
  textAlign: 'center',
},
});

