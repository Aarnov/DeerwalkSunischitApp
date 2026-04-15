import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { MaterialIcons } from '@expo/vector-icons';
import { useFonts, JosefinSans_400Regular, JosefinSans_700Bold } from "@expo-google-fonts/josefin-sans";
import { useAttendance } from "./AttendanceContext";
import { firebase } from "../config";

const Attendance = ({ route }) => {
  const navigation = useNavigation();
  const { route: driverRoute } = route.params;
  const { attendanceData, updateAttendance } = useAttendance();

  const [users, setUsers] = useState(attendanceData || []);
  const [isSubmitting, setIsSubmitting] = useState(false);

  let [fontsLoaded] = useFonts({
    JosefinSans_400Regular,
    JosefinSans_700Bold,
  });

  // ✅ SAFE NATIVE DATE FORMATTING
  const getFormattedDate = () => {
    const dateObj = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    
    const dayName = days[dateObj.getDay()];
    const monthName = months[dateObj.getMonth()];
    const dateNum = dateObj.getDate();
    const year = dateObj.getFullYear();
    
    return `${dayName}, ${monthName} ${dateNum}, ${year}`;
  };

  const displayDate = getFormattedDate();

  useEffect(() => {
    const unsubscribe = firebase
      .firestore()
      .collection("users")
      .where("route", "==", driverRoute)
      .onSnapshot((querySnapshot) => {
        const updatedUsers = querySnapshot.docs.map((doc) => {
          const { firstName, lastName } = doc.data();
          const userFromContext = users.find((user) => user.id === doc.id);
          return {
            id: doc.id,
            firstName: firstName || "",
            lastName: lastName || "",
            attendanceStatus: userFromContext
              ? userFromContext.attendanceStatus
              : "Present",
          };
        });
        setUsers(updatedUsers);
        updateAttendance(updatedUsers);
      });

    return () => unsubscribe();
  }, [driverRoute]);

  const setStatus = (userId, value) => {
    const updatedUsers = users.map((user) => {
      if (user.id === userId) {
        return { ...user, attendanceStatus: value };
      }
      return user;
    });
    setUsers(updatedUsers);
    updateAttendance(updatedUsers);
  };

  const handleAttendanceSubmit = async () => {
    setIsSubmitting(true);
    const currentDate = new Date().toISOString().split("T")[0];
  
    const routeAttendanceDocRef = firebase
      .firestore()
      .collection("Attendance")
      .doc(String(driverRoute));
  
    const dailyRecord = {};
    users.forEach((user) => {
      dailyRecord[user.id] = user.attendanceStatus;
    });
  
    try {
      await routeAttendanceDocRef.set({
        [currentDate]: dailyRecord
      }, { merge: true });
  
      setIsSubmitting(false);
      Alert.alert("Success", "Attendance recorded for today!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      setIsSubmitting(false);
      console.error("Error submitting attendance:", error);
      Alert.alert("Error", "Could not submit attendance. Please try again.");
    }
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2D6A4F" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.backgroundFill}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back-ios" size={20} color="#003366" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Attendance</Text>
          <Text style={styles.headerSubtitle}>{`Route ${driverRoute}`}</Text>
        </View>
        <View style={styles.spacer} />
      </View>

      <FlatList
        contentContainerStyle={styles.listContainer}
        data={users}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.studentCard}>
            <View style={styles.infoCol}>
              <Text style={styles.studentName} numberOfLines={1}>
                {`${item.firstName} ${item.lastName}`}
              </Text>
            </View>

            <View style={styles.toggleContainer}>
              <TouchableOpacity
                style={[
                  styles.toggleBtn,
                  styles.leftToggle,
                  item.attendanceStatus === "Present" ? styles.presentActive : styles.inactive
                ]}
                onPress={() => setStatus(item.id, "Present")}
              >
                <Text style={[
                  styles.toggleText,
                  item.attendanceStatus === "Present" ? styles.activeText : styles.inactiveText
                ]}>P</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.toggleBtn,
                  styles.rightToggle,
                  item.attendanceStatus === "Absent" ? styles.absentActive : styles.inactive
                ]}
                onPress={() => setStatus(item.id, "Absent")}
              >
                <Text style={[
                  styles.toggleText,
                  item.attendanceStatus === "Absent" ? styles.activeText : styles.inactiveText
                ]}>A</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {/* ✅ UPDATED FOOTER WITH DATE */}
      <View style={styles.footer}>
        <View style={styles.dateContainer}>
          <MaterialIcons name="calendar-today" size={14} color="#666" style={{ marginRight: 6 }} />
          <Text style={styles.dateText}>{displayDate}</Text>
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleAttendanceSubmit}
          disabled={isSubmitting || users.length === 0}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Attendance</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default Attendance;

const styles = StyleSheet.create({
  backgroundFill: { flex: 1, backgroundColor: "#F7F9FC" },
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
    padding: 15,
    paddingBottom: 130, // Increased to account for the taller footer
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  infoCol: {
    flex: 1,
    paddingRight: 10,
  },
  studentName: {
    fontFamily: 'JosefinSans_700Bold',
    fontSize: 18,
    color: '#003366',
  },
  
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    overflow: 'hidden',
  },
  toggleBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftToggle: { borderRightWidth: 1, borderRightColor: '#D1D5DB' },
  rightToggle: {},
  
  presentActive: { backgroundColor: '#2D6A4F' }, 
  absentActive: { backgroundColor: '#b21111' },  
  inactive: { backgroundColor: '#E5E7EB' },
  
  activeText: { fontFamily: 'JosefinSans_700Bold', color: '#FFFFFF', fontSize: 16 },
  inactiveText: { fontFamily: 'JosefinSans_400Regular', color: '#6B7280', fontSize: 16 },

  /* ✅ FOOTER & DATE STYLES */
  footer: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    elevation: 15,
  },
  dateContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  dateText: {
    fontFamily: 'JosefinSans_400Regular',
    fontSize: 14,
    color: '#666',
  },
  submitButton: {
    backgroundColor: "#003366", 
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonText: {
    color: "white",
    fontFamily: "JosefinSans_700Bold",
    fontSize: 18,
  },
});