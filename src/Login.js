import {
  Text,
  View,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Image,
  Dimensions,
  ActivityIndicator,
  Platform,
  ScrollView
} from "react-native";
import React, { useState } from "react"; 
import { useNavigation } from "@react-navigation/native";
import { firebase } from "../config";
import { useFonts, JosefinSans_400Regular, JosefinSans_700Bold } from '@expo-google-fonts/josefin-sans';
import { MaterialIcons } from '@expo/vector-icons'; 

const Login = () => {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false); 

  let [fontsLoaded] = useFonts({
    JosefinSans_400Regular,
    JosefinSans_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2D6A4F" />
      </View>
    ); 
  }

  const LoginUser = async (email, password) => {
    if(!email || !password) {
      alert("Please enter both email and password");
      return;
    }
    try {
      setIsLoggingIn(true);
      await firebase.auth().signInWithEmailAndPassword(email, password);
    } catch (error) {
      setIsLoggingIn(false); 
      alert(error.message);
    }
  };

  return (
    <View style={styles.backgroundFill}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"} 
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* logo section - perfectly centralized */}
          <Image
            source={require("../assets/deerwalk_logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.mainTitle}>Login</Text>    
          
          <Text style={styles.subtitle}>
            Deerwalk <Text style={{ color: "#ef9460", fontWeight: '700' }}>Sunischit</Text> App   
          </Text>

          <View style={styles.formContainer}>
            {/* email input */}
            <View style={styles.inputGroup}>
              <TextInput
                style={styles.textInput}
                placeholder="Email Address"
                placeholderTextColor="#E0EFFF"
                onChangeText={(text) => setEmail(text)}
                autoCapitalize="none"
              />
              <View style={styles.iconSideBar}>
                <MaterialIcons name="alternate-email" size={24} color="white" />
              </View>
            </View>
          
            {/* password input */}
            <View style={styles.inputGroup}>
              <TextInput
                style={styles.textInput}
                placeholder="Password"
                onChangeText={text => setPassword(text)}
                placeholderTextColor="#E0EFFF"
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity 
                style={styles.iconSideBar} 
                onPress={() => setShowPassword(!showPassword)}
              >
                <MaterialIcons 
                  name={showPassword ? 'visibility' : 'visibility-off'} 
                  size={24} 
                  color="white" 
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              onPress={() => navigation.navigate("ForgetPass")} 
              style={styles.forgotBtn}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text> 
            </TouchableOpacity>
          </View>

          {/* sign in button */}
          <TouchableOpacity
            onPress={() => LoginUser(email, password)}
            style={styles.loginButton}
            disabled={isLoggingIn}
          >
            {isLoggingIn ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>
          
          <Text style={styles.footerText}>Assuring your child's safety.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default Login;

const styles = StyleSheet.create({
  backgroundFill: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF'
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center", // This centers everything vertically
    paddingHorizontal: 25,
    paddingVertical: 40,
  },
  logo: {
    height: 150, // Slightly adjusted for better central balance
    width: 150,
    marginBottom: 15,
  },
  mainTitle: {
    fontFamily: "JosefinSans_700Bold",
    fontSize: 34,
    color: "#003366",
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: "JosefinSans_400Regular",
    fontSize: 18,
    color: "#444",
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
    backgroundColor: '#379CDF',
    borderRadius: 12,
    marginBottom: 15,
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
  forgotBtn: {
    alignSelf: 'flex-end',
    marginRight: '5%',
    marginBottom: 20,
  },
  forgotText: {
    fontFamily: "JosefinSans_400Regular",
    color: "#003366",
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  loginButton: {
    height: 60,
    width: '90%',
    backgroundColor: "#2D6A4F", 
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  buttonText: {
    fontFamily: "JosefinSans_700Bold",
    color: "#FFFFFF",
    fontSize: 20,
  },
  footerText: {
    marginTop: 40,
    fontFamily: "JosefinSans_400Regular",
    fontSize: 14,
    color: "#999",
    textAlign: 'center',
  },
});