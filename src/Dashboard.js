import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Image,
  Linking,
  Platform,
  ActivityIndicator
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MapView, { Marker, PROVIDER_GOOGLE, AnimatedRegion } from "react-native-maps";
import { MaterialIcons } from '@expo/vector-icons'; 

import { firebase, db } from "../config";
import { ref, onValue, get, off } from "firebase/database";

const Dashboard = () => {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const busIcon = require('../assets/bus.png');
  
  const [userData, setUserData] = useState(null);
  const [initialRegion, setInitialRegion] = useState(null);
  const [driverInfo, setDriverInfo] = useState({ name: "Loading...", busNo: "...", number: "", route: "" });
  const [trackMarker, setTrackMarker] = useState(true);

  // ✅ New States for Real-Time Clock logic
  const [lastUpdatedUnix, setLastUpdatedUnix] = useState(null);
  const [lastSeen, setLastSeen] = useState("Connecting...");

  const driverLocationAnimation = useRef(
    new AnimatedRegion({
      latitude: 0,
      longitude: 0,
    })
  ).current;

  // ✅ HELPER: Recalculates minutes ago locally
  const getTimeAgo = (timestamp) => {
    if (!timestamp) return "Searching...";
    const now = Date.now();
    const diff = Math.floor((now - timestamp) / 1000);

    if (diff < 30) return "Just now";
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return "Offline";
  };

  // ✅ AUTH & USER DATA
  useEffect(() => {
    const currentUser = firebase.auth().currentUser;
    if (!currentUser) return;

    firebase.firestore().collection("users").doc(currentUser.uid).get()
      .then((doc) => {
        if (doc.exists) setUserData(doc.data());
      })
      .catch(err => console.error("User fetch error:", err));
  }, []);

  // ✅ REALTIME LOCATION & TIMER (Battery Efficient)
  useEffect(() => {
    const currentUser = firebase.auth().currentUser;
    if (!currentUser || !userData?.route) return;

    let isMounted = true;
    const busRef = ref(db, `driver-route/${userData.route}`);

    const unsubscribeLocation = onValue(busRef, (snapshot) => {
      const data = snapshot.val();
      if (data?.latitude && data?.longitude && isMounted) {
        const newCoord = { latitude: data.latitude, longitude: data.longitude };
        
        // Marker Animation
        if (Platform.OS === 'android' && markerRef.current) {
          markerRef.current.animateMarkerToCoordinate(newCoord, 2000);
        }
        driverLocationAnimation.timing({ ...newCoord, duration: 2000, useNativeDriver: false }).start();
        
        // ✅ Sync the raw timestamp and update text immediately
        if (data.lastUpdated) {
          setLastUpdatedUnix(data.lastUpdated);
          setLastSeen(getTimeAgo(data.lastUpdated));
        }

        // Snap map on first load
        if (!initialRegion) {
          setInitialRegion({ ...newCoord, latitudeDelta: 0.01, longitudeDelta: 0.01 });
        }
        setTrackMarker(true);
      }
    }, (error) => {
      // ✅ LOGOUT ERROR FIX (RTDB)
      if (error.code === 'PERMISSION_DENIED') console.log("RTDB Detached");
    });

    // ✅ LOCAL TICKER: Updates "minutes ago" every 10s without calling Database
    const ticker = setInterval(() => {
      if (isMounted && lastUpdatedUnix) {
        setLastSeen(getTimeAgo(lastUpdatedUnix));
      }
    }, 10000);

    return () => {
      isMounted = false;
      off(busRef);
      clearInterval(ticker);
    };
  }, [userData, lastUpdatedUnix]);

  // ✅ DRIVER INFO LISTENER
  useEffect(() => {
    if (!userData?.route) return;

    const unsubscribeDriver = firebase.firestore()
      .collection("drivers")
      .where("route", "==", userData.route)
      .onSnapshot((snap) => {
        snap.forEach((doc) => {
          const d = doc.data();
          setDriverInfo({ 
            name: `${d.firstName} ${d.lastName}`, 
            busNo: d.busNo || "N/A", 
            number: d.number || "",
            route: d.route || "" 
          });
        });
      }, (error) => {
        // ✅ LOGOUT ERROR FIX (Firestore)
        if (error.code !== 'permission-denied') console.error(error);
      });

    return () => unsubscribeDriver();
  }, [userData]);

  useEffect(() => {
    if (trackMarker) {
      const timer = setTimeout(() => setTrackMarker(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [trackMarker]);

  const centerMapOnBus = () => {
    const lat = driverLocationAnimation.latitude.__getValue();
    const lng = driverLocationAnimation.longitude.__getValue();
    mapRef.current?.animateToRegion({
      latitude: lat, longitude: lng,
      latitudeDelta: 0.005, longitudeDelta: 0.005,
    }, 1000);
  };

  if (!initialRegion) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ed1c24" />
        <Text style={styles.loadingText}>Finding Bus Location...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>Live Bus Tracking</Text>
        <TouchableOpacity onPress={() => firebase.auth().signOut()}>
          <MaterialIcons name="logout" size={24} color="#FF3B30" />
        </TouchableOpacity>
      </View>

      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={initialRegion}
      >
        <Marker.Animated 
          ref={markerRef}
          coordinate={driverLocationAnimation}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={trackMarker}
          image={busIcon}
        />
      </MapView>

      <View style={styles.floatingCard}>
        <View style={styles.cardRow}>
          <View style={styles.iconTextGroup}>
            <Image source={require("../assets/driver.png")} style={styles.iconSmall} />
            <View>
                <View style={styles.statusRow}>
                    <Text style={styles.label}>Driver</Text>
                    <View style={[styles.statusDot, { backgroundColor: lastSeen.includes('m') || lastSeen === 'Offline' ? '#FF3B30' : '#31a94f' }]} />
                    <Text style={styles.lastSeenText}>{lastSeen}</Text>
                </View>
                <Text style={styles.driverText}>{driverInfo.name}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.callButton} onPress={() => Linking.openURL(`tel:${driverInfo.number}`)}>
            <MaterialIcons name="call" size={22} color="white" />
          </TouchableOpacity>
        </View>

        <View style={styles.separator} />

        <View style={styles.cardRow}>
          <View style={styles.iconTextGroup}>
            <MaterialIcons name="directions-bus" size={30} color="#fea900" style={{ marginRight: 10 }} />
            <View style={{ marginLeft: 5 }}>
                <Text style={styles.busText}>Bus: {driverInfo.busNo}</Text>
                <Text style={styles.routeText}>Route: {driverInfo.route}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.centerIconButton} onPress={centerMapOnBus}>
            <MaterialIcons name="my-location" size={24} color="#4384F4" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default Dashboard;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  map: { ...StyleSheet.absoluteFillObject },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  loadingText: { marginTop: 10, color: '#666', fontFamily: Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif' },
  headerBar: {
    position: 'absolute', top: Platform.OS === 'ios' ? 50 : 20, left: 15, right: 15,
    height: 60, backgroundColor: 'white', borderRadius: 15, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20,
    zIndex: 10, elevation: 5, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 5,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
  floatingCard: {
    position: "absolute", bottom: 30, left: 15, right: 15, backgroundColor: "#fff",
    borderRadius: 20, padding: 15, elevation: 10, shadowColor: "#000",
    shadowOpacity: 0.1, shadowOffset: { width: 0, height: -2 }, shadowRadius: 10,
  },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  separator: { height: 1, backgroundColor: "#eee", marginVertical: 12 },
  iconTextGroup: { flexDirection: "row", alignItems: "center" },
  label: { fontSize: 10, color: "#999", textTransform: 'uppercase' },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginHorizontal: 6 },
  lastSeenText: { fontSize: 10, color: '#666', fontWeight: '600' },
  driverText: { fontSize: 16, fontWeight: "700", color: "#333" },
  busText: { fontSize: 15, fontWeight: "600", color: "#444" },
  routeText: { fontSize: 13, color: "#666" },
  iconSmall: { height: 35, width: 35, resizeMode: 'contain', marginRight: 10 },
  callButton: { backgroundColor: "#31a94f", height: 44, width: 44, borderRadius: 15, justifyContent: "center", alignItems: "center" },
  centerIconButton: { backgroundColor: "#F0F7FF", width: 44, height: 44, borderRadius: 15, justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "#D1E3FF" },
});