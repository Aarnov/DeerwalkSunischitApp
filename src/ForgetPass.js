import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  Image, 
  ActivityIndicator, 
  Platform,
  Dimensions,
  TouchableOpacity 
} from 'react-native';
import React, { useState } from 'react';
import { firebase } from "../config";
import { useFonts, JosefinSans_400Regular, JosefinSans_700Bold } from '@expo-google-fonts/josefin-sans';
import { MaterialIcons } from '@expo/vector-icons';

const ForgetPass = () => {
  const [email, setEmail] = useState("");
  let [fontsLoaded] = useFonts({
    JosefinSans_400Regular,
    JosefinSans_700Bold,
  });

  const forgetPassword = () => {
    if (!email) {
      alert("Please enter your email address first.");
      return;
    }
    firebase
      .auth()
      .sendPasswordResetEmail(email)
      .then(() => {
        alert("Password reset email sent. Please check your inbox.");
      })
      .catch((error) => {
        alert(error.message);
      });
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.backgroundFill}>
        <ActivityIndicator size="large" color="#2D6A4F" />
      </View>
    );
  }

  return (
    <View style={styles.backgroundFill}>
      <View style={styles.container}>
        {/* logo added for brand consistency */}
        <Image
          source={require("../assets/deerwalk_logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.mainTitle}>Reset Password</Text>
        <Text style={styles.subtitle}>Enter your email to receive a reset link</Text>

        <View style={styles.formContainer}>
          <View style={styles.inputGroup}>
            <TextInput
              style={styles.textInput}
              placeholder="Email Address"
              placeholderTextColor="#E0EFFF"
              onChangeText={(email) => setEmail(email)}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <View style={styles.iconSideBar}>
              <MaterialIcons name="email" size={24} color="white" />
            </View>
          </View>

          <TouchableOpacity 
            style={styles.button} 
            onPress={forgetPassword}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Send Reset Mail</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default ForgetPass;

const styles = StyleSheet.create({
  backgroundFill: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
  },
  logo: {
    height: 140,
    width: 140,
    marginBottom: 20,
  },
  mainTitle: {
    fontFamily: "JosefinSans_700Bold",
    fontSize: 30,
    color: "#003366", // Navy from Logo
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: "JosefinSans_400Regular",
    fontSize: 16,
    color: "#666",
    marginTop: 5,
    marginBottom: 30,
    textAlign: 'center',
  },
  formContainer: {
    width: '100%',
    alignItems: 'center',
  },
  inputGroup: {
    flexDirection: 'row',
    width: '90%',
    height: 60,
    backgroundColor: '#379CDF', // Sky Blue from Logo
    borderRadius: 12,
    marginBottom: 20,
    overflow: 'hidden',
    elevation: 2,
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 20,
    color: '#FFFFFF',
    fontFamily: "JosefinSans_400Regular",
    fontSize: 16,
  },
  iconSideBar: {
    width: 60,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: {
    height: 60,
    width: '90%',
    backgroundColor: "#2D6A4F", // Forest Green from Logo
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  buttonText: {
    color: "#FFFFFF",
    fontFamily: "JosefinSans_700Bold",
    fontSize: 18,
  },
});