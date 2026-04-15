import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, FlatList, 
  Linking, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from "@react-navigation/native";
import { MaterialIcons } from '@expo/vector-icons';
import { useFonts, JosefinSans_400Regular, JosefinSans_700Bold } from '@expo-google-fonts/josefin-sans';
import { firebase } from "../config";

const CallUsers = ({ route }) => {
  const navigation = useNavigation();
  const { route: driverRoute } = route.params;
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  let [fontsLoaded] = useFonts({
    JosefinSans_400Regular,
    JosefinSans_700Bold,
  });

  useEffect(() => {
    const unsubscribe = firebase
      .firestore()
      .collection('users')
      .where('route', '==', driverRoute)
      .onSnapshot((querySnapshot) => {
        const fetchedUsers = [];
        querySnapshot.forEach(doc => {
          const { firstName, lastName, number, route } = doc.data();
          fetchedUsers.push({
            id: doc.id,
            firstName: firstName || "",
            lastName: lastName || "",
            number: number || "No number provided",
            route,
          });
        });
        
        // Sort alphabetically by first name for a cleaner list
        fetchedUsers.sort((a, b) => a.firstName.localeCompare(b.firstName));
        
        setUsers(fetchedUsers);
        setLoading(false);
      }, (error) => {
        console.error("Error fetching users: ", error);
        setLoading(false);
      });

      return () => unsubscribe();
  }, [driverRoute]);

  const makePhonecall = (number) => {
    if (!number || number === "No number provided") {
      Alert.alert("Invalid Number", "No valid phone number exists for this user.");
      return;
    }
    // Clean the number of formatting before dialing
    const cleanNumber = number.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanNumber}`).catch(err => {
      Alert.alert("Error", "Your device does not support this feature.");
    });
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2D6A4F" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.backgroundFill}>
      {/* Sleek Header */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back-ios" size={20} color="#003366" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Contacts</Text>
          <Text style={styles.headerSubtitle}>{`Route ${driverRoute}`}</Text>
        </View>
        <View style={styles.spacer} />
      </View>

      {/* Flat, Clean Contact List */}
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No parents found for this route.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.contactRow}
            activeOpacity={0.6}
            onPress={() => makePhonecall(item.number)}
          >
            {/* Universal Profile Icon (No more letters) */}
            <View style={styles.avatar}>
              <MaterialIcons name="person-outline" size={24} color="#003366" />
            </View>

            {/* Name & Number */}
            <View style={styles.infoCol}>
              <Text style={styles.contactName} numberOfLines={1}>
                {`${item.firstName} ${item.lastName}`}
              </Text>
              <Text style={styles.contactNumber}>{item.number}</Text>
            </View>

            {/* Call Icon (Forest Green) */}
            <View style={styles.callIconContainer}>
              <MaterialIcons name="call" size={24} color="#2D6A4F" />
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
};

export default CallUsers;

const styles = StyleSheet.create({
  backgroundFill: { flex: 1, backgroundColor: "#FFFFFF" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  
  headerBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 15, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#eee',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontFamily: 'JosefinSans_700Bold', fontSize: 22, color: '#003366', textAlign: 'center' },
  headerSubtitle: { fontFamily: 'JosefinSans_400Regular', fontSize: 14, color: '#666', textAlign: 'center' },
  spacer: { width: 40 },

  listContainer: {
    paddingBottom: 40,
  },
  
  /* FLAT ROW DESIGN */
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0', 
    backgroundColor: '#FFFFFF',
  },
  
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EBF3FA', // Very soft Sky Blue background
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  contactName: {
    fontFamily: 'JosefinSans_700Bold',
    fontSize: 18,
    color: '#003366', // Deerwalk Navy Blue
    marginBottom: 2,
  },
  contactNumber: {
    fontFamily: 'JosefinSans_400Regular',
    fontSize: 14,
    color: '#666',
  },
  
  callIconContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },

  emptyContainer: {
    marginTop: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'JosefinSans_400Regular',
    fontSize: 16,
    color: '#999',
  }
});