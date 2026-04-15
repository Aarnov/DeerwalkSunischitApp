import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// Import Firebase (Make sure this points to your hybrid config.js)
import { firebase } from './config';

// Import your Context Provider
import { AttendanceProvider } from './src/AttendanceContext';

// Import your Screens
import Login from './src/Login';
import Dashboard from './src/Dashboard';
import DriverDashboard from './src/DriverDashboard';
import Attendance from './src/Attendance';
import ForgetPass from './src/ForgetPass';
// ✅ ADDED CALLUSERS IMPORT (Adjust path to './screens/CallUsers' if it's not in src)
import CallUsers from './src/CallUsers'; 

const Stack = createStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null); // 'driver' or 'parent'
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // This listener now lives at the very top of your app
    const subscriber = firebase.auth().onAuthStateChanged(async (authUser) => {
      if (authUser) {
        try {
          // 1. Check if they are a driver
          const driverDoc = await firebase.firestore().collection("drivers").doc(authUser.uid).get();
          if (driverDoc.exists) {
            setUserRole("driver");
            setUser(authUser);
          } else {
            // 2. Not a driver, check if they are a parent
            const userDoc = await firebase.firestore().collection("users").doc(authUser.uid).get();
            if (userDoc.exists) {
              setUserRole("parent");
              setUser(authUser);
            } else {
              // Authenticated but no database profile found
              setUserRole(null);
              setUser(null);
            }
          }
        } catch (error) {
          console.log("Global Auth Error: ", error);
          setUser(null);
        }
      } else {
        // No authenticated user
        setUser(null);
        setUserRole(null);
      }
      
      // Stop the global loading spinner once we know who they are
      setIsLoading(false); 
    });

    return subscriber; // Cleanup listener on unmount
  }, []);

  // Show a blank screen with a spinner while Firebase wakes up
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        {/* ✅ Updated spinner to Deerwalk Forest Green */}
        <ActivityIndicator size="large" color="#2D6A4F" />
      </View>
    );
  }

  return (
    <AttendanceProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          
          {/* CONDITIONAL ROUTING: If no user, ONLY show the Auth screens */}
          {!user ? (
            <>
              <Stack.Screen name="Login" component={Login} />
              <Stack.Screen name="ForgetPass" component={ForgetPass} />
            </>
          ) : (
            /* If user exists, show the correct dashboard based on their role */
            userRole === 'driver' ? (
              // ✅ FIXED: Added Fragment wrapper and added Attendance & CallUsers
              <>
                <Stack.Screen name="DriverDashboard" component={DriverDashboard} />
                <Stack.Screen name="Attendance" component={Attendance} />
                <Stack.Screen name="CallUsers" component={CallUsers} />
              </>
            ) : (
              <>
                <Stack.Screen name="Dashboard" component={Dashboard} />
                <Stack.Screen name="Attendance" component={Attendance} />
                <Stack.Screen name="CallUsers" component={CallUsers} />
              </>
            )
          )}

        </Stack.Navigator>
      </NavigationContainer>
    </AttendanceProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  }
});