import { router } from "expo-router";
import { useEffect, useRef } from "react";
import {
    Animated,
    Dimensions,
    StyleSheet,
    View,
} from "react-native";

import HoyehLogo from "../images/hoyeh-logo.svg";
import TwoUnclesTitle from "../images/two-uncles-title.svg";

const { height } = Dimensions.get("window");

export default function SplashScreen() {
  const logoTranslateY = useRef(new Animated.Value(0)).current;

  // Starts off-screen at bottom
  const unclesTranslateY = useRef(
    new Animated.Value(height)
  ).current;

  useEffect(() => {
    const sequence = Animated.sequence([
      // Wait 2 seconds
      Animated.delay(2000),

      // Move logo upward
      Animated.timing(logoTranslateY, {
        toValue: -122,
        duration: 700,
        useNativeDriver: true,
      }),

      // Bring up uncles illustration
      Animated.timing(unclesTranslateY, {
        toValue: 0,
        duration: 900,
        useNativeDriver: true,
      }),

      // Sit for 1 second
      Animated.delay(1000),
    ]);

    sequence.start(() => {
      router.replace("/role-selection");
    });
  }, []);

  return (
    <View style={styles.container}>
      {/* Logo */}
      <Animated.View
        style={[
          styles.logoWrapper,
          {
            transform: [{ translateY: logoTranslateY }],
          },
        ]}
      >
        <HoyehLogo width={144} height={227} />
      </Animated.View>

      {/* Two Uncles Illustration */}
      <Animated.View
        style={[
          styles.unclesWrapper,
          {
            transform: [{ translateY: unclesTranslateY }],
          },
        ]}
      >
        <TwoUnclesTitle width={556.91} height={681} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },

  logoWrapper: {
    position: "absolute",
    left: 129,
    top: 307,
    width: 144,
    height: 227,
  },

  unclesWrapper: {
    position: "absolute",
    left: -63,
    top: 384,
    width: 556.91,
    height: 681,
  },
});