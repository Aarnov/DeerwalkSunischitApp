import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Platform, Animated, PanResponder, Alert
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context"; 
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'; 
import { firebase, db } from "../config";
import { useNavigation } from "@react-navigation/native";
import MapView, { PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";
import { ref, update, serverTimestamp } from "firebase/database"; 
import { MaterialIcons } from '@expo/vector-icons';
import { useFonts, JosefinSans_400Regular, JosefinSans_700Bold } from '@expo-google-fonts/josefin-sans';

const DriverDashboard = () => {
  const navigation = useNavigation();
  const [driverData, setDriverData] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const locationSubscription = useRef(null);
  const [mapRegion, setMapRegion] = useState(null);
  const mapRef = useRef(null);

  let [fontsLoaded] = useFonts({ JosefinSans_400Regular, JosefinSans_700Bold });

  // Bottom Sheet Animation
  const slideAnimation = useRef(new Animated.Value(0)).current; 
  const [isExpanded, setIsExpanded] = useState(false);

  const expandSheet = () => {
    Animated.spring(slideAnimation, { toValue: 1, friction: 8, useNativeDriver: false }).start();
    setIsExpanded(true);
  };

  const collapseSheet = () => {
    Animated.spring(slideAnimation, { toValue: 0, friction: 8, useNativeDriver: false }).start();
    setIsExpanded(false);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderRelease: (e, gestureState) => {
        if (gestureState.dy < -30) expandSheet(); 
        else if (gestureState.dy > 30) collapseSheet(); 
        else isExpanded ? collapseSheet() : expandSheet();
      }
    })
  ).current;

  const animatedCardHeight = slideAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [135, 220] 
  });

  const animatedOpacity = slideAnimation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0, 1] 
  });

  // ✅ INSTANT GPS INITIALIZATION
  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setMapRegion({ latitude: 27.7123, longitude: 85.3421, latitudeDelta: 0.01, longitudeDelta: 0.01 });
          return;
        }

        // A: Try to get last known position immediately (cached)
        let lastLoc = await Location.getLastKnownPositionAsync();
        if (lastLoc) {
          setMapRegion({
            latitude: lastLoc.coords.latitude,
            longitude: lastLoc.coords.longitude,
            latitudeDelta: 0.005,
            longitudeDelta: 0.005,
          });
        }

        // B: Then get fresh high-accuracy position
        let currentLoc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setMapRegion({
          latitude: currentLoc.coords.latitude,
          longitude: currentLoc.coords.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        });
      } catch (error) {
        setMapRegion({ latitude: 27.7123, longitude: 85.3421, latitudeDelta: 0.01, longitudeDelta: 0.01 });
      }
    })();
  }, []);

  // ✅ SAFE AUTH & FIRESTORE LISTENER (Fixes Logout Permission Error)
  useEffect(() => {
    let unsubscribeDoc = null;

    const unsubscribeAuth = firebase.auth().onAuthStateChanged((user) => {
      if (user) {
        unsubscribeDoc = firebase.firestore().collection("drivers").doc(user.uid).onSnapshot(
          (doc) => {
            if (doc.exists) setDriverData(doc.data());
          },
          (error) => {
            if (error.code !== 'permission-denied') {
              console.log("Firestore Error:", error);
            }
          }
        );
      } else {
        // Explicitly cleanup listener when user is null (logging out)
        if (unsubscribeDoc) {
          unsubscribeDoc();
          unsubscribeDoc = null;
        }
        setDriverData(null);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, []);

  // ✅ SAFE LOGOUT HANDLER
  const handleLogout = async () => {
    try {
      // 1. Kill GPS subscription immediately
      if (locationSubscription.current) {
        locationSubscription.current.remove();
        locationSubscription.current = null;
      }
      // 2. Clear keep awake
      await deactivateKeepAwake();
      setIsTracking(false);
      // 3. Sign Out
      await firebase.auth().signOut();
    } catch (error) {
      console.log("Logout error:", error);
      Alert.alert("Logout Error", "Something went wrong while signing out.");
    }
  };

  const toggleTracking = async () => {
    if (isTracking) {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
        locationSubscription.current = null;
      }
      deactivateKeepAwake(); 
      setIsTracking(false);
    } else {
      await activateKeepAwakeAsync(); 
      setIsTracking(true);
      
      locationSubscription.current = await Location.watchPositionAsync(
        { 
          accuracy: Location.Accuracy.High, 
          distanceInterval: 20, 
          timeInterval: 15000 
        },
        (location) => {
          const { latitude, longitude } = location.coords;

          if (mapRef.current) {
            mapRef.current.animateCamera({
              center: { latitude, longitude },
              pitch: 45, 
            }, { duration: 1000 });
          }

          if (driverData?.route) {
            update(ref(db, `driver-route/${driverData.route}`), {
              latitude, longitude, lastUpdated: serverTimestamp() 
            }).catch(err => console.log("Update Error:", err));
          }
        }
      );
    }
  };

  if (!fontsLoaded || !mapRegion || !driverData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2D6A4F" />
        <Text style={{marginTop: 10, fontFamily: 'JosefinSans_400Regular'}}>Initialising GPS...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.backgroundFill}>
      <View style={styles.headerBar}>
        <View>
          <Text style={styles.welcomeText}>Driver Panel</Text>
          <Text style={styles.routeText}>Route {driverData.route} • {isTracking ? "LIVE" : "Standby"}</Text>
        </View>
        <TouchableOpacity style={styles.circleIconBtn} onPress={handleLogout}>
          <MaterialIcons name="logout" size={20} color="#FF1717" />
        </TouchableOpacity>
      </View>

      <MapView 
        ref={mapRef}
        style={styles.map} 
        initialRegion={mapRegion}
        provider={PROVIDER_GOOGLE}
        showsUserLocation={true} 
        showsMyLocationButton={true}
        followsUserLocation={isTracking} 
        showsCompass={true}
        loadingEnabled={true}
      />

      <Animated.View style={[styles.bottomSheet, { height: animatedCardHeight }]}>
        <View {...panResponder.panHandlers} style={styles.dragArea}>
          <View style={styles.dragHandle} />
        </View>

        <TouchableOpacity 
          activeOpacity={0.9}
          style={[styles.mainBtn, isTracking ? styles.stopBtn : styles.startBtn]} 
          onPress={toggleTracking}
        >
          <MaterialIcons name={isTracking ? "stop-circle" : "play-circle-filled"} size={32} color="white" />
          <Text style={styles.btnText}>{isTracking ? "End Trip" : "Start Trip"}</Text>
        </TouchableOpacity>
        
        <View style={styles.indicatorRow}>
            <View style={[styles.dot, {backgroundColor: isTracking ? '#4CAF50' : '#FF5252'}]} />
            <Text style={styles.statusText}>{isTracking ? "Broadcasting Location" : "Location Paused"}</Text>
        </View>

        <Animated.View style={[styles.hiddenContent, { opacity: animatedOpacity }]}>
          <View style={styles.row}>
          <TouchableOpacity 
              style={[styles.subBtn, { backgroundColor: '#1E293B' }]} 
              onPress={() => navigation.navigate("CallUsers", { route: driverData.route })}
            >
              <MaterialIcons name="call" size={22} color="white" />
              <Text style={styles.subBtnText}>Contacts</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.subBtn, { backgroundColor: '#003366' }]} 
              onPress={() => navigation.navigate("Attendance", { route: driverData.route })}
            >
              <MaterialIcons name="assignment" size={22} color="white" />
              <Text style={styles.subBtnText}>Attendance</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </SafeAreaView>
  );
};

export default DriverDashboard;

const styles = StyleSheet.create({
  backgroundFill: { flex: 1, backgroundColor: "#FFFFFF" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  map: { flex: 1 },
  headerBar: {
    paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#eee', zIndex: 10, 
  },
  welcomeText: { fontFamily: 'JosefinSans_700Bold', fontSize: 20, color: '#003366' },
  routeText: { fontFamily: 'JosefinSans_400Regular', fontSize: 13, color: '#666' },
  circleIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f0f4f8', justifyContent: 'center', alignItems: 'center' },
  bottomSheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'white', borderTopLeftRadius: 25, borderTopRightRadius: 25,
    paddingHorizontal: 20, elevation: 20, shadowColor: '#000',
    shadowOpacity: 0.15, shadowOffset: { width: 0, height: -5 }, shadowRadius: 10,
    overflow: 'hidden', 
  },
  dragArea: { height: 35, width: '100%', justifyContent: 'center', alignItems: 'center' },
  dragHandle: { width: 50, height: 5, borderRadius: 3, backgroundColor: '#D1D5DB' },
  mainBtn: { height: 60, borderRadius: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  startBtn: { backgroundColor: '#2D6A4F' }, 
  stopBtn: { backgroundColor: '#b21111' }, 
  btnText: { fontFamily: 'JosefinSans_700Bold', color: 'white', fontSize: 22, marginLeft: 10 },
  indicatorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10 }, 
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statusText: { fontFamily: 'JosefinSans_400Regular', fontSize: 12, color: '#888' },
  hiddenContent: { marginTop: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  subBtn: { width: '48%', height: 55, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  subBtnText: { fontFamily: 'JosefinSans_700Bold', color: 'white', fontSize: 16, marginLeft: 8 },
});