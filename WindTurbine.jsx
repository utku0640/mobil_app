import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

const html = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
    }
    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .blades {
      transform-origin: 100px 100px;
      animation: spin 3s linear infinite;
    }
  </style>
</head>
<body>
  <svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
    <!-- Kule -->
    <rect x="97" y="100" width="6" height="80" rx="2" fill="#b0bec5"/>
    <rect x="93" y="174" width="14" height="6" rx="2" fill="#90a4ae"/>
    <rect x="82" y="178" width="36" height="5" rx="2" fill="#78909c"/>

    <!-- Dönen kanatlar -->
    <g class="blades">
      <!-- Kanat 1 -->
      <path d="M100,100 C98,85 93,73 95,58 C97,55 103,55 105,58 C107,73 102,85 100,100 Z" fill="#eceff1"/>
      <path d="M100,100 C98,85 93,73 95,58 C96,57 100,56 101,58 C102,73 101,87 100,100 Z" fill="#cfd8dc"/>
      <!-- Kanat 2 -->
      <path d="M100,100 C113,92 122,83 133,72 C135,75 133,82 130,85 C119,94 110,96 100,100 Z" fill="#eceff1"/>
      <path d="M100,100 C113,92 122,83 133,72 C134,73 134,78 132,81 C121,90 110,95 100,100 Z" fill="#cfd8dc"/>
      <!-- Kanat 3 -->
      <path d="M100,100 C113,108 122,117 133,128 C130,131 124,129 121,126 C110,115 108,104 100,100 Z" fill="#eceff1"/>
      <path d="M100,100 C113,108 122,117 133,128 C132,129 127,130 124,128 C113,117 108,105 100,100 Z" fill="#cfd8dc"/>
      <!-- Kanat 4 -->
      <path d="M100,100 C98,115 93,127 95,142 C97,145 103,145 105,142 C107,127 102,115 100,100 Z" fill="#eceff1"/>
      <path d="M100,100 C98,115 93,127 95,142 C96,143 100,144 101,142 C102,127 101,113 100,100 Z" fill="#cfd8dc"/>
      <!-- Kanat 5 -->
      <path d="M100,100 C87,108 78,117 67,128 C70,131 76,129 79,126 C90,115 92,104 100,100 Z" fill="#eceff1"/>
      <path d="M100,100 C87,108 78,117 67,128 C68,129 73,130 76,128 C87,117 92,105 100,100 Z" fill="#cfd8dc"/>
      <!-- Kanat 6 -->
      <path d="M100,100 C87,92 78,83 67,72 C65,75 67,82 70,85 C81,94 90,96 100,100 Z" fill="#eceff1"/>
      <path d="M100,100 C87,92 78,83 67,72 C66,73 66,78 68,81 C79,90 90,95 100,100 Z" fill="#cfd8dc"/>
      <!-- Merkez -->
      <circle cx="100" cy="100" r="6" fill="#546e7a"/>
      <circle cx="100" cy="100" r="3.5" fill="#78909c"/>
    </g>
  </svg>
</body>
</html>
`;

export default function WindTurbine() {
  return (
    <View style={styles.container}>
      <WebView
        source={{ html }}
        style={styles.webview}
        scrollEnabled={false}
        backgroundColor="transparent"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 200,
    height: 200,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});