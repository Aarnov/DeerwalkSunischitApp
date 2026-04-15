import React from "react";
import { View, Dimensions,Image, Text, StyleSheet, TouchableOpacity } from "react-native";
import { firebase } from "../config";
import { useNavigation } from "@react-navigation/native";

const Header = () => {
  const navigation = useNavigation();
  const signOutUser = () => {
    firebase
      .auth()
      .signOut()
      .then(() => {
        console.log("successfully signed out");
        navigation.replace("Login");
      })
      .catch((error) => {
        console.log(error);
      });
  };

 

  const handleChangePassword = () => {
    navigation.navigate("ChangePasswordScreen");
  };

  return (
    <View style={styles.headerContainer}>
      <View>
     
      <TouchableOpacity
        style={styles.leftButton}
        onPress={handleChangePassword}
      >
         <Image  style={{height:15,width:28}}
        source={require("../assets/key.png")}></Image>
      </TouchableOpacity>
      </View>
      <View>
      <TouchableOpacity onPress={signOutUser}>
        <Image  style={{height:30,width:30,}}
        source={require("../assets/logout.png")}></Image>
      </TouchableOpacity>
      </View>
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  headerContainer: {
    padding:5,
    display:"flex",
    flexDirection: "row",
    alignItems:"center",
    width: Dimensions.get("window").width-30,
    justifyContent:"space-between"
    
   

  },
  leftButton: {
    height: 33,
    width: 60,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
   
    borderRadius: 10,
   
  },
  rightButton: {
    height: 40,

  
  },
  // buttonText: {
  //   fontSize: 15,
  //   fontWeight: "bold",
  //   color:"#000000",
  //   justifyContent: "center",
  //   alignItems: "center",
  // },
});
