import React ,{useState,useEffect} from 'react';
import MapView from 'react-native-maps';
import { StyleSheet, Text, View, Dimensions } from 'react-native';

export default function Maps(){
  const[mapRegion,setMapRegion]=useState({
    latitude:28.3949,
    longitude:84.1240,
    latitudeDelta:10,
    longitudeDelta:10

  });
  return (
    <View style={styles.container}>
      <MapView style={styles.map} 
      region={mapRegion}
      >
        
      
   </MapView>
    </View>

  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  map: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
});